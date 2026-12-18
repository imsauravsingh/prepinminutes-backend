-- 2026-11-30: curriculum sections (Fundamentals / Intermediate / Advanced / Practice). Additive only.
-- AlterTable
ALTER TABLE "curriculum_categories" ADD COLUMN     "section_id" TEXT,
ADD COLUMN     "show_label" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "curriculum_topics" ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "curriculum_sections" (
    "id" TEXT NOT NULL,
    "domain_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "curriculum_sections_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "uq_curriculum_sections_domain_id_slug" ON "curriculum_sections"("domain_id", "slug");

-- AddForeignKey
ALTER TABLE "curriculum_sections" ADD CONSTRAINT "fk_curriculum_sections_domain_id" FOREIGN KEY ("domain_id") REFERENCES "curriculum_domains"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "curriculum_categories" ADD CONSTRAINT "fk_curriculum_categories_section_id" FOREIGN KEY ("section_id") REFERENCES "curriculum_sections"("id") ON DELETE SET NULL ON UPDATE CASCADE;

