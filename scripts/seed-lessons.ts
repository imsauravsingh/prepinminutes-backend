/**
 * Loads Learn-tab lessons from scripts/seed-data/lessons/<domain>/<topic-slug>.json into topic_lessons.
 *
 *   npx tsx scripts/seed-lessons.ts [--domain system-design] [--only <slug>]           # dry run
 *   npx tsx scripts/seed-lessons.ts [--domain system-design] [--only <slug>] --apply   # writes
 *
 * Every file is shape-checked first; one bad file stops the whole run. The file name must be the
 * curriculum topic slug. A lesson whose content changed gets version + 1; unchanged lessons are skipped.
 * Nothing is deleted.
 */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { checkLesson } from "../src/server/lessons/schema";

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const domain = arg("--domain") ?? "system-design";
const only = arg("--only");
const apply = process.argv.includes("--apply");
/** JSON with sorted keys, so a jsonb round trip (which reorders keys) compares equal. */
const canon = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(canon).join(",")}]`
    : v && typeof v === "object"
      ? `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}`
      : JSON.stringify(v);
const dir = join(__dirname, "seed-data", "lessons", domain);

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  console.log(`Target host: ${new URL(url).hostname} · domain: ${domain}${apply ? "" : " · DRY RUN"}`);

  const files = readdirSync(dir).filter((f) => f.endsWith(".json") && (!only || f === `${only}.json`));
  if (!files.length) throw new Error(`No lesson files in ${dir}`);

  const lessons = files.map((f) => {
    const slug = f.replace(/\.json$/, "");
    const content = JSON.parse(readFileSync(join(dir, f), "utf8"));
    const problems = checkLesson(content);
    if (content.slug !== slug) problems.push(`slug "${content.slug}" does not match file name "${slug}"`);
    return { slug, content, problems };
  });
  const broken = lessons.filter((l) => l.problems.length);
  if (broken.length) {
    for (const b of broken) console.error(`✗ ${b.slug}\n  ${b.problems.slice(0, 20).join("\n  ")}`);
    throw new Error(`${broken.length} lesson file(s) failed the shape check. Nothing written.`);
  }

  const pool = new Pool({ connectionString: url });
  try {
    const { rows: topics } = await pool.query<{ id: string; slug: string }>(
      "SELECT t.id, t.slug FROM curriculum_topics t JOIN curriculum_domains d ON d.id = t.domain_id WHERE d.slug = $1 AND t.slug = ANY($2)",
      [domain, lessons.map((l) => l.slug)],
    );
    const topicId = new Map(topics.map((t) => [t.slug, t.id]));
    const missing = lessons.filter((l) => !topicId.has(l.slug)).map((l) => l.slug);
    if (missing.length) throw new Error(`No ${domain} topic for: ${missing.join(", ")}. Nothing written.`);

    const { rows: existing } = await pool.query<{ topic_id: string; version: number; content: unknown }>(
      "SELECT topic_id, version, content FROM topic_lessons WHERE topic_id = ANY($1)",
      [[...topicId.values()]],
    );
    const have = new Map(existing.map((e) => [e.topic_id, e]));

    if (apply) await pool.query("BEGIN");
    let created = 0, updated = 0, same = 0;
    for (const l of lessons) {
      const id = topicId.get(l.slug)!;
      const cur = have.get(id);
      const json = JSON.stringify(l.content);
      if (cur && canon(cur.content) === canon(l.content)) {
        same++;
        console.log(`= ${l.slug} (v${cur.version}, unchanged)`);
        continue;
      }
      if (cur) {
        updated++;
        console.log(`~ ${l.slug} v${cur.version} → v${cur.version + 1} (${l.content.steps.length} steps)`);
        if (apply)
          await pool.query("UPDATE topic_lessons SET content = $2::jsonb, version = version + 1, updated_at = now() WHERE topic_id = $1", [id, json]);
      } else {
        created++;
        console.log(`+ ${l.slug} v1 (${l.content.steps.length} steps)`);
        if (apply)
          await pool.query("INSERT INTO topic_lessons (id, topic_id, content) VALUES ($1, $2, $3::jsonb)", [randomUUID(), id, json]);
      }
    }
    if (apply) await pool.query("COMMIT");
    console.log(`\n${created} new · ${updated} updated · ${same} unchanged${apply ? "" : " (dry run; add --apply to write)"}`);
  } catch (e) {
    if (apply) await pool.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
