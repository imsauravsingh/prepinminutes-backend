/**
 * Additive migration for CurriculumTopic live market signal columns:
 *   - frequency        DOUBLE PRECISION  (0.0 - 1.0, optional seed signal)
 *   - weight           DOUBLE PRECISION  (0.0 - 1.0, optional seed signal)
 *   - trend            TEXT              ("SURGING" | "RISING" | "STABLE" | "FALLING")
 *   - trend_expires_at TIMESTAMPTZ(6)    (optional expiry for temporary market spikes)
 *
 * Safety: HARD-ABORTS if target host is not localhost / 127.0.0.1 unless --allow-remote is passed.
 * Usage:
 *   LOCAL_DATABASE_URL="postgresql://postgres:admin@localhost:5432/prepinminutes" npx tsx scripts/apply-topic-signals-columns.ts --apply
 */
import "dotenv/config";
import { Pool } from "pg";

const SQL = `
ALTER TABLE curriculum_topics
  ADD COLUMN IF NOT EXISTS frequency DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS weight DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS trend TEXT,
  ADD COLUMN IF NOT EXISTS trend_expires_at TIMESTAMPTZ(6);
`;

async function main() {
  const url = process.env.LOCAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("LOCAL_DATABASE_URL (or DATABASE_URL) is not set");
  const host = new URL(url).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (!isLocal && !process.argv.includes("--allow-remote")) {
    throw new Error(`SAFETY ABORT: Target host "${host}" is NOT local Postgres! Pass LOCAL_DATABASE_URL pointing to localhost:5432.`);
  }
  console.log(`Target host: ${host}`);
  console.log(SQL.trim());
  if (!process.argv.includes("--apply")) {
    return console.log("\nDry run. Add --apply to execute.");
  }
  const pool = new Pool({ connectionString: url });
  try {
    await pool.query("BEGIN");
    await pool.query(SQL);
    await pool.query("COMMIT");
    const { rows } = await pool.query(
      "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'curriculum_topics' ORDER BY ordinal_position",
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
