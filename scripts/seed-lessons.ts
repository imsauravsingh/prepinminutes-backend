/**
 * Loads Learn-tab lessons from scripts/seed-data/lessons/<domain>/<topic-slug>.json into topic_lessons.
 *
 *   LOCAL_DATABASE_URL="postgresql://postgres:admin@localhost:5432/prepinminutes" \
 *     npx tsx scripts/seed-lessons.ts --domain system-design --only dns-domain-resolution --apply
 *
 * Safety:
 * - Hard-aborts if target host is not localhost / 127.0.0.1 unless --allow-remote is passed.
 * - Every file is Zod-validated AND HTML-sanitized before writing; one bad file aborts the whole run.
 * - Unchanged lessons are skipped. Changed lessons snapshot old `content` -> `previous_content`
 *   and bump `version + 1` (plus invalidate Redis key `lesson:live:{slug}` if Redis env is set).
 */
import "dotenv/config";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import { randomUUID } from "node:crypto";
import { validateAndSanitizeLesson } from "../src/server/lessons/schema";

const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const domain = arg("--domain") ?? "system-design";
const onlyRaw = arg("--only");
const onlySet = onlyRaw ? new Set(onlyRaw.split(",").map((s) => s.trim()).filter(Boolean)) : null;
const apply = process.argv.includes("--apply");

/** JSON with sorted keys, so a jsonb round trip (which reorders keys) compares equal. */
const canon = (v: unknown): string =>
  Array.isArray(v)
    ? `[${v.map(canon).join(",")}]`
    : v && typeof v === "object"
      ? `{${Object.keys(v)
          .sort()
          .map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`)
          .join(",")}}`
      : JSON.stringify(v);

const dir = join(__dirname, "seed-data", "lessons", domain);

async function invalidateRedisLiveKey(slug: string) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return;
  try {
    const { Redis } = await import("@upstash/redis");
    const redis = new Redis({ url, token });
    await redis.del(`lesson:live:${slug}`);
  } catch (err) {
    console.warn(`Redis del warning for lesson:live:${slug}:`, (err as Error).message);
  }
}

async function main() {
  const url = process.env.LOCAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("LOCAL_DATABASE_URL (or DATABASE_URL) is not set");
  const host = new URL(url).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (!isLocal && !process.argv.includes("--allow-remote")) {
    throw new Error(`SAFETY ABORT: Target host "${host}" is NOT local Postgres! Pass LOCAL_DATABASE_URL pointing to localhost:5432.`);
  }
  console.log(`Target host: ${host} · domain: ${domain}${onlySet ? ` · only: ${[...onlySet].join(",")}` : ""}${apply ? "" : " · DRY RUN"}`);

  const files = readdirSync(dir)
    .filter((f) => f.endsWith(".json") && (!onlySet || onlySet.has(f.replace(/\.json$/, ""))))
    .sort();
  if (!files.length) throw new Error(`No matching lesson JSON files in ${dir}`);

  const lessons = files.map((f) => {
    const slug = f.replace(/\.json$/, "");
    const raw = JSON.parse(readFileSync(join(dir, f), "utf8"));
    const res = validateAndSanitizeLesson(raw);
    if (!res.ok) {
      throw new Error(`Invalid lesson "${slug}":\n  - ${res.errors.join("\n  - ")}`);
    }
    return { slug, content: res.data };
  });

  console.log(`Validated & sanitized ${lessons.length} lesson(s).`);
  if (!apply) {
    for (const l of lessons) {
      console.log(`  ok - ${l.slug} (${l.content.steps.length} steps, ${JSON.stringify(l.content).length} B raw)`);
    }
    return console.log("\nDry run complete. Add --apply to write.");
  }

  const pool = new Pool({ connectionString: url });
  try {
    await pool.query("BEGIN");
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    const touchedSlugs: string[] = [];

    for (const { slug, content } of lessons) {
      const { rows: topicRows } = await pool.query(
        "SELECT id FROM curriculum_topics WHERE slug = $1 LIMIT 1",
        [slug],
      );
      if (!topicRows.length) {
        throw new Error(`curriculum_topics row missing for slug "${slug}"`);
      }
      const topicId = topicRows[0].id as string;

      const { rows: existing } = await pool.query(
        "SELECT id, version, content FROM topic_lessons WHERE topic_id = $1 LIMIT 1",
        [topicId],
      );
      if (!existing.length) {
        await pool.query(
          `INSERT INTO topic_lessons (id, topic_id, format_version, version, status, content, draft_content, previous_content, updated_by, published_at, created_at, updated_at)
           VALUES ($1, $2, 2, 1, 'published', $3::jsonb, NULL, NULL, 'seed-script', now(), now(), now())`,
          [randomUUID(), topicId, JSON.stringify(content)],
        );
        inserted++;
        touchedSlugs.push(slug);
        console.log(`  + inserted ${slug} (v1)`);
      } else if (canon(existing[0].content) === canon(content)) {
        skipped++;
        console.log(`  = unchanged ${slug} (v${existing[0].version})`);
      } else {
        const nextVer = Number(existing[0].version) + 1;
        await pool.query(
          `UPDATE topic_lessons
              SET previous_content = content,
                  content = $2::jsonb,
                  draft_content = NULL,
                  format_version = 2,
                  version = $3,
                  status = 'published',
                  updated_by = 'seed-script',
                  published_at = now(),
                  updated_at = now()
            WHERE topic_id = $1`,
          [topicId, JSON.stringify(content), nextVer],
        );
        updated++;
        touchedSlugs.push(slug);
        console.log(`  ~ updated ${slug} (v${existing[0].version} -> v${nextVer})`);
      }
    }

    await pool.query("COMMIT");
    for (const slug of touchedSlugs) await invalidateRedisLiveKey(slug);
    console.log(`\nDone. inserted=${inserted} updated=${updated} skipped=${skipped}`);
  } catch (e) {
    await pool.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
