/**
 * Adds the feedback table and users.last_seen_at. Additive only: nothing is altered or dropped.
 *
 *   npx tsx scripts/apply-feedback-admin.ts           # dry run: prints the target host and the SQL
 *   npx tsx scripts/apply-feedback-admin.ts --apply   # runs it (safe to run more than once)
 */
import "dotenv/config";
import { Pool } from "pg";

const SQL = `
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_seen_at TIMESTAMPTZ(6);
CREATE INDEX IF NOT EXISTS idx_users_last_seen_at ON users(last_seen_at);
CREATE TABLE IF NOT EXISTS feedback (
  id         TEXT PRIMARY KEY,
  user_id    TEXT,
  rating     INTEGER NOT NULL,
  message    TEXT NOT NULL,
  page_url   TEXT,
  ip_hash    TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_feedback_created_at ON feedback(created_at);
CREATE INDEX IF NOT EXISTS idx_feedback_ip_created ON feedback(ip_hash, created_at);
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
    console.log("\nApplied.");
  } catch (e) {
    await pool.query("ROLLBACK");
    throw e;
  } finally {
    await pool.end();
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
