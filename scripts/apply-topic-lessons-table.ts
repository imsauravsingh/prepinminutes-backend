/**
 * Creates the topic_lessons table (Learn-tab lesson content). Additive only: nothing is altered or dropped.
 *
 *   npx tsx scripts/apply-topic-lessons-table.ts           # dry run: prints the target host and the SQL
 *   npx tsx scripts/apply-topic-lessons-table.ts --apply   # runs it (safe to run more than once)
 */
import "dotenv/config";
import { Pool } from "pg";

const SQL = `
CREATE TABLE IF NOT EXISTS topic_lessons (
  id             TEXT PRIMARY KEY,
  topic_id       TEXT NOT NULL,
  format_version INTEGER NOT NULL DEFAULT 1,
  version        INTEGER NOT NULL DEFAULT 1,
  status         TEXT NOT NULL DEFAULT 'published',
  content        JSONB NOT NULL,
  created_at     TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  CONSTRAINT fk_topic_lessons_topic_id FOREIGN KEY (topic_id) REFERENCES curriculum_topics(id) ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_topic_lessons_topic_id ON topic_lessons(topic_id);
`;

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  console.log(`Target host: ${new URL(url).hostname}`);
  console.log(SQL.trim());
  if (!process.argv.includes("--apply")) return console.log("\nDry run. Add --apply to run it.");
  const pool = new Pool({ connectionString: url });
  try {
    await pool.query("BEGIN");
    await pool.query(SQL);
    await pool.query("COMMIT");
    const { rows } = await pool.query(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'topic_lessons' ORDER BY ordinal_position",
    );
    console.log("\nApplied. Columns:", rows.map((r) => `${r.column_name}:${r.data_type}`).join(", "));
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
