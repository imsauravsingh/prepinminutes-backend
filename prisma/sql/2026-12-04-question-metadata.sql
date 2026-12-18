-- Applied to local and Neon on 2026-12-04.
-- Adds a nullable JSONB metadata column to curriculum_questions.
-- Safe for existing rows: nullable, no default rewrite, no data change.
--
-- Prisma model change (prisma/schema.prisma, model CurriculumQuestion):
--   metadata    Json?           @db.JsonB
--
-- Rollback:
--   DROP INDEX IF EXISTS "uq_curriculum_questions_question_key";
--   DROP INDEX IF EXISTS "idx_curriculum_questions_metadata";
--   ALTER TABLE "curriculum_questions" DROP COLUMN IF EXISTS "metadata";

ALTER TABLE "curriculum_questions" ADD COLUMN IF NOT EXISTS "metadata" JSONB;

-- One stable key per question, so later rewrites update in place and keep progress.
CREATE UNIQUE INDEX IF NOT EXISTS "uq_curriculum_questions_question_key"
  ON "curriculum_questions" (("metadata"->>'questionKey'))
  WHERE "metadata" ? 'questionKey';

-- General index for filtering by type, difficulty and importance later.
CREATE INDEX IF NOT EXISTS "idx_curriculum_questions_metadata"
  ON "curriculum_questions" USING GIN ("metadata" jsonb_path_ops);
