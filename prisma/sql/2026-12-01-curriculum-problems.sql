-- CreateTable
CREATE TABLE "curriculum_problems" (
    "id" TEXT NOT NULL,
    "topic_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "must_solve" BOOLEAN NOT NULL DEFAULT false,
    "companies" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "curriculum_problems_pkey" PRIMARY KEY ("id")
);
-- CreateIndex
CREATE INDEX "idx_curriculum_problems_topic_id_sort_order" ON "curriculum_problems"("topic_id", "sort_order");
-- CreateIndex
CREATE UNIQUE INDEX "uq_curriculum_problems_topic_id_slug" ON "curriculum_problems"("topic_id", "slug");
-- AddForeignKey
ALTER TABLE "curriculum_problems" ADD CONSTRAINT "fk_curriculum_problems_topic_id" FOREIGN KEY ("topic_id") REFERENCES "curriculum_topics"("id") ON DELETE CASCADE ON UPDATE CASCADE;
