/**
 * Export the curriculum tables (domains, categories, topics) from Postgres to a JSON file.
 * Run before any curriculum restructuring:  npx tsx scripts/backup-curriculum-postgres.ts <out-dir>
 * Prints only row counts and the file path, never connection details.
 */
import "dotenv/config";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { getDb } from "../src/server/db/client";

async function main() {
  const outDir = process.argv[2] || "backups";
  mkdirSync(outDir, { recursive: true });
  const db = getDb();
  const [domains, categories, topics] = await Promise.all([
    db.curriculumDomain.findMany(),
    db.curriculumCategory.findMany(),
    db.curriculumTopic.findMany(),
  ]);
  const file = join(outDir, `curriculum-backup-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, JSON.stringify({ takenAt: new Date().toISOString(), domains, categories, topics }, null, 2));
  console.log(`domains=${domains.length} categories=${categories.length} topics=${topics.length}`);
  console.log(`saved ${file}`);
  await db.$disconnect();
}

main().catch((err) => {
  console.error("Backup failed:", err?.message || err);
  process.exit(1);
});
