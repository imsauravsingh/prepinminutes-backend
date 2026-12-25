/**
 * Public + Admin Learn-tab lesson API handlers.
 *
 * Performance & caching (per owner spec):
 * - Redis key is `lesson:live:{slug}` (1-hop cache read; ZERO Postgres lookup to learn {version}).
 * - Publish and Rollback immediately `DEL lesson:live:{slug}` so the next read warms the fresh version.
 * - ETag `W/"v{version}-{hash}"` + `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400`.
 * - Every `html: true` string is strictly sanitized with the allowlist sanitizer on save, publish, and serve.
 */

import { AdminRole } from "@prisma/client";
import { ApiRequest, ApiResponse } from "../lib/http";
import { db } from "../server/db/client";
import { redis } from "../server/redis/client";
import { requireAdminRole } from "../server/auth/admin-auth";
import { validateAndSanitizeLesson } from "../server/lessons/schema";
import { sanitizeLessonContent } from "../server/lessons/sanitize";
import { generateETag } from "./curriculum";

const LESSON_CACHE_KEY = (slug: string) => `lesson:live:${slug}`;
const LESSON_CACHE_TTL_SEC = 60 * 60 * 24; // 24h; explicitly deleted on Publish / Rollback
const LESSON_CACHE_CONTROL =
  "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400, stale-if-error=86400";

const ALL_STAFF_ROLES: AdminRole[] = [
  "SUPER_ADMIN",
  "HOD",
  "CURRICULUM_MANAGER",
  "STAFF_ENGINEER",
  "CONTENT_REVIEWER",
];

const LESSON_EDIT_ROLES: AdminRole[] = [
  "SUPER_ADMIN",
  "HOD",
  "CURRICULUM_MANAGER",
  "STAFF_ENGINEER",
];

interface CachedLessonPayload {
  slug: string;
  title: string;
  version: number;
  formatVersion: number;
  publishedAt: string | null;
  lesson: Record<string, unknown>;
  etag: string;
}

async function invalidateLiveLessonCache(slug: string): Promise<void> {
  try {
    await redis.del(LESSON_CACHE_KEY(slug));
  } catch (err) {
    console.warn(`[lessons] Redis del failed for ${slug}:`, (err as Error).message);
  }
}

async function writeLessonAudit(params: {
  adminUserId: string;
  action: string;
  slug: string;
  diff: Record<string, unknown>;
}) {
  try {
    await db.adminAuditLog.create({
      data: {
        userId: params.adminUserId,
        action: params.action,
        targetType: "TopicLesson",
        targetId: params.slug,
        changeDiff: params.diff as any,
      },
    });
  } catch (err) {
    console.warn("[lessons] audit log warning:", (err as Error).message);
  }
}

/**
 * GET /api/curriculum/topic/:slug/lesson
 * Public fast path: Redis `lesson:live:{slug}` -> Postgres `topic_lessons` (published only).
 */
export async function handleGetTopicLesson(req: ApiRequest, rawSlug: string): Promise<Response> {
  const slug = decodeURIComponent(rawSlug).trim();
  if (!slug) {
    return ApiResponse.json({ error: "Missing topic slug" }, { status: 400 });
  }

  const ifNoneMatch = req.headers.get("if-none-match");

  // 1) 1-hop Redis live lookup (no Postgres query to learn version!)
  try {
    const cached = await redis.get<CachedLessonPayload>(LESSON_CACHE_KEY(slug));
    if (cached && cached.etag && cached.lesson) {
      if (ifNoneMatch && ifNoneMatch === cached.etag) {
        return new Response(null, {
          status: 304,
          headers: {
            ETag: cached.etag,
            "Cache-Control": LESSON_CACHE_CONTROL,
            "X-Lesson-Cache": "HIT",
          },
        });
      }
      return ApiResponse.json(
        {
          slug: cached.slug,
          version: cached.version,
          formatVersion: cached.formatVersion,
          publishedAt: cached.publishedAt,
          lesson: cached.lesson,
        },
        {
          headers: {
            ETag: cached.etag,
            "Cache-Control": LESSON_CACHE_CONTROL,
            "X-Lesson-Cache": "HIT",
          },
        }
      );
    }
  } catch (err) {
    console.warn(`[lessons] Redis read warning for ${slug}:`, (err as Error).message);
  }

  // 2) Fallback: Postgres `topic_lessons` joined via unique `curriculum_topics.slug`
  const topic = await db.curriculumTopic.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      lesson: {
        select: {
          version: true,
          formatVersion: true,
          status: true,
          content: true,
          publishedAt: true,
        },
      },
    },
  });

  if (!topic || !topic.lesson || topic.lesson.status !== "published") {
    return ApiResponse.json(
      { error: "LESSON_NOT_FOUND", message: `No published lesson for "${slug}".` },
      { status: 404 }
    );
  }

  const sanitized = sanitizeLessonContent(topic.lesson.content as Record<string, unknown>);
  const etag = generateETag(`v${topic.lesson.version}`, sanitized);
  const payload: CachedLessonPayload = {
    slug: topic.slug,
    title: topic.title,
    version: topic.lesson.version,
    formatVersion: topic.lesson.formatVersion,
    publishedAt: topic.lesson.publishedAt ? topic.lesson.publishedAt.toISOString() : null,
    lesson: sanitized,
    etag,
  };

  // Warm Redis `lesson:live:{slug}` asynchronously (best effort)
  redis.set(LESSON_CACHE_KEY(slug), payload, { ex: LESSON_CACHE_TTL_SEC }).catch((err) => {
    console.warn(`[lessons] Redis set warning for ${slug}:`, (err as Error).message);
  });

  if (ifNoneMatch && ifNoneMatch === etag) {
    return new Response(null, {
      status: 304,
      headers: {
        ETag: etag,
        "Cache-Control": LESSON_CACHE_CONTROL,
        "X-Lesson-Cache": "MISS",
      },
    });
  }

  return ApiResponse.json(
    {
      slug: payload.slug,
      version: payload.version,
      formatVersion: payload.formatVersion,
      publishedAt: payload.publishedAt,
      lesson: payload.lesson,
    },
    {
      headers: {
        ETag: etag,
        "Cache-Control": LESSON_CACHE_CONTROL,
        "X-Lesson-Cache": "MISS",
      },
    }
  );
}

/**
 * GET /api/admin/lessons?domain=<slug>&search=<q>
 * Lists topics in a domain along with live/draft/previous lesson status for Admin Panel editing.
 */
export async function handleAdminListLessons(req: ApiRequest): Promise<Response> {
  const auth = await requireAdminRole(req, ALL_STAFF_ROLES);
  if (!auth.allowed) return auth.response;

  const url = new URL(req.url);
  const domainSlug = url.searchParams.get("domain")?.trim() || "";
  const search = url.searchParams.get("search")?.trim().toLowerCase() || "";

  const domains = await db.curriculumDomain.findMany({
    select: { id: true, slug: true, name: true },
    orderBy: { name: "asc" },
  });

  const activeDomain =
    domains.find((d) => d.slug === domainSlug) ||
    domains.find((d) => d.slug === "system-design") ||
    domains[0];

  if (!activeDomain) {
    return ApiResponse.json({ domains: [], activeDomain: null, topics: [] });
  }

  const topics = await db.curriculumTopic.findMany({
    where: {
      domainId: activeDomain.id,
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: "insensitive" } },
              { slug: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      slug: true,
      title: true,
      difficulty: true,
      priority: true,
      durationMin: true,
      sortOrder: true,
      category: { select: { slug: true, name: true } },
      lesson: {
        select: {
          version: true,
          formatVersion: true,
          status: true,
          updatedBy: true,
          publishedAt: true,
          updatedAt: true,
          draftContent: true,
          previousContent: true,
        },
      },
    },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });

  return ApiResponse.json({
    domains,
    activeDomain,
    topics: topics.map((t) => ({
      id: t.id,
      slug: t.slug,
      title: t.title,
      difficulty: t.difficulty,
      priority: t.priority,
      durationMin: t.durationMin,
      category: t.category,
      hasLesson: !!t.lesson,
      hasDraft: !!t.lesson?.draftContent,
      hasPrevious: !!t.lesson?.previousContent,
      version: t.lesson?.version ?? 0,
      formatVersion: t.lesson?.formatVersion ?? 2,
      status: t.lesson?.status ?? "missing",
      updatedBy: t.lesson?.updatedBy ?? null,
      publishedAt: t.lesson?.publishedAt ?? null,
      updatedAt: t.lesson?.updatedAt ?? null,
    })),
  });
}

/**
 * GET /api/admin/lessons/:slug
 * Returns full lesson document (live, draft, previous) for the Admin Editor.
 */
export async function handleAdminGetLesson(req: ApiRequest, rawSlug: string): Promise<Response> {
  const auth = await requireAdminRole(req, ALL_STAFF_ROLES);
  if (!auth.allowed) return auth.response;

  const slug = decodeURIComponent(rawSlug).trim();
  const topic = await db.curriculumTopic.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      title: true,
      difficulty: true,
      priority: true,
      domain: { select: { slug: true, name: true } },
      category: { select: { slug: true, name: true } },
      lesson: true,
    },
  });

  if (!topic) {
    return ApiResponse.json({ error: "TOPIC_NOT_FOUND", message: `Unknown topic "${slug}".` }, { status: 404 });
  }

  return ApiResponse.json({
    topic: {
      id: topic.id,
      slug: topic.slug,
      title: topic.title,
      difficulty: topic.difficulty,
      priority: topic.priority,
      domain: topic.domain,
      category: topic.category,
    },
    lesson: topic.lesson
      ? {
          version: topic.lesson.version,
          formatVersion: topic.lesson.formatVersion,
          status: topic.lesson.status,
          updatedBy: topic.lesson.updatedBy,
          publishedAt: topic.lesson.publishedAt,
          updatedAt: topic.lesson.updatedAt,
          content: topic.lesson.content,
          draftContent: topic.lesson.draftContent,
          hasPrevious: !!topic.lesson.previousContent,
        }
      : null,
  });
}

/**
 * PUT /api/admin/lessons/:slug/draft
 * Validates + sanitizes HTML and saves into `draft_content` without affecting live learners.
 */
export async function handleAdminSaveLessonDraft(req: ApiRequest, rawSlug: string): Promise<Response> {
  const auth = await requireAdminRole(req, LESSON_EDIT_ROLES);
  if (!auth.allowed) return auth.response;

  const slug = decodeURIComponent(rawSlug).trim();
  const body = (await req.json().catch(() => null)) as { content?: unknown } | null;
  if (!body || !body.content) {
    return ApiResponse.json({ error: "INVALID_BODY", message: "Missing content JSON." }, { status: 400 });
  }

  const check = validateAndSanitizeLesson(body.content);
  if (!check.ok) {
    return ApiResponse.json({ error: "VALIDATION_FAILED", errors: check.errors }, { status: 422 });
  }

  const topic = await db.curriculumTopic.findUnique({
    where: { slug },
    select: { id: true, slug: true, lesson: { select: { id: true } } },
  });
  if (!topic) {
    return ApiResponse.json({ error: "TOPIC_NOT_FOUND", message: `Unknown topic "${slug}".` }, { status: 404 });
  }

  const editor = auth.context.user.email || auth.context.user.id || "admin";
  if (topic.lesson) {
    await db.topicLesson.update({
      where: { topicId: topic.id },
      data: {
        draftContent: check.data as any,
        updatedBy: editor,
      },
    });
  } else {
    await db.topicLesson.create({
      data: {
        topicId: topic.id,
        formatVersion: 2,
        version: 0,
        status: "draft",
        content: check.data as any,
        draftContent: check.data as any,
        updatedBy: editor,
      },
    });
  }

  await writeLessonAudit({
    adminUserId: auth.context.user.id,
    action: "LESSON_DRAFT_SAVED",
    slug,
    diff: { hasDraft: true, steps: check.data.steps.length },
  });

  return ApiResponse.json({
    ok: true,
    slug,
    updatedBy: editor,
    draftContent: check.data,
  });
}

/**
 * POST /api/admin/lessons/:slug/publish
 * Snapshots live `content` -> `previous_content`, promotes sanitized content to live,
 * increments `version + 1`, and deletes Redis key `lesson:live:{slug}` immediately.
 */
export async function handleAdminPublishLesson(req: ApiRequest, rawSlug: string): Promise<Response> {
  const auth = await requireAdminRole(req, LESSON_EDIT_ROLES);
  if (!auth.allowed) return auth.response;

  const slug = decodeURIComponent(rawSlug).trim();
  const body = (await req.json().catch(() => null)) as { content?: unknown } | null;

  const topic = await db.curriculumTopic.findUnique({
    where: { slug },
    select: { id: true, slug: true, lesson: true },
  });
  if (!topic) {
    return ApiResponse.json({ error: "TOPIC_NOT_FOUND", message: `Unknown topic "${slug}".` }, { status: 404 });
  }

  const candidateContent = body?.content ?? topic.lesson?.draftContent ?? topic.lesson?.content;
  if (!candidateContent) {
    return ApiResponse.json({ error: "NO_CONTENT", message: "No draft or live content to publish." }, { status: 400 });
  }

  const check = validateAndSanitizeLesson(candidateContent);
  if (!check.ok) {
    return ApiResponse.json({ error: "VALIDATION_FAILED", errors: check.errors }, { status: 422 });
  }

  const editor = auth.context.user.email || auth.context.user.id || "admin";
  const prevVersion = topic.lesson?.version ?? 0;
  const nextVersion = prevVersion + 1;

  const saved = topic.lesson
    ? await db.topicLesson.update({
        where: { topicId: topic.id },
        data: {
          previousContent: topic.lesson.status === "published" ? (topic.lesson.content as any) : (topic.lesson.previousContent as any),
          content: check.data as any,
          draftContent: null as any,
          formatVersion: 2,
          version: nextVersion,
          status: "published",
          updatedBy: editor,
          publishedAt: new Date(),
        },
        select: { version: true, publishedAt: true, updatedBy: true, status: true },
      })
    : await db.topicLesson.create({
        data: {
          topicId: topic.id,
          formatVersion: 2,
          version: 1,
          status: "published",
          content: check.data as any,
          draftContent: null as any,
          previousContent: null as any,
          updatedBy: editor,
          publishedAt: new Date(),
        },
        select: { version: true, publishedAt: true, updatedBy: true, status: true },
      });

  // 1-hop Redis live invalidation
  await invalidateLiveLessonCache(slug);

  await writeLessonAudit({
    adminUserId: auth.context.user.id,
    action: "LESSON_PUBLISHED",
    slug,
    diff: { prevVersion, nextVersion: saved.version, steps: check.data.steps.length },
  });

  return ApiResponse.json({
    ok: true,
    slug,
    version: saved.version,
    status: saved.status,
    publishedAt: saved.publishedAt,
    updatedBy: saved.updatedBy,
  });
}

/**
 * POST /api/admin/lessons/:slug/rollback
 * One-click rollback: restores `previous_content` -> `content`, swaps previous snapshot,
 * bumps `version + 1`, and deletes Redis key `lesson:live:{slug}`.
 */
export async function handleAdminRollbackLesson(req: ApiRequest, rawSlug: string): Promise<Response> {
  const auth = await requireAdminRole(req, LESSON_EDIT_ROLES);
  if (!auth.allowed) return auth.response;

  const slug = decodeURIComponent(rawSlug).trim();
  const topic = await db.curriculumTopic.findUnique({
    where: { slug },
    select: { id: true, lesson: true },
  });
  if (!topic?.lesson || !topic.lesson.previousContent) {
    return ApiResponse.json(
      { error: "NO_PREVIOUS_VERSION", message: "No previous published snapshot exists to roll back to." },
      { status: 400 }
    );
  }

  const editor = auth.context.user.email || auth.context.user.id || "admin";
  const prevVersion = topic.lesson.version;
  const nextVersion = prevVersion + 1;
  const restored = sanitizeLessonContent(topic.lesson.previousContent as Record<string, unknown>);

  await db.topicLesson.update({
    where: { topicId: topic.id },
    data: {
      previousContent: topic.lesson.content as any,
      content: restored as any,
      draftContent: null as any,
      version: nextVersion,
      status: "published",
      updatedBy: editor,
      publishedAt: new Date(),
    },
  });

  await invalidateLiveLessonCache(slug);

  await writeLessonAudit({
    adminUserId: auth.context.user.id,
    action: "LESSON_ROLLED_BACK",
    slug,
    diff: { prevVersion, nextVersion },
  });

  return ApiResponse.json({ ok: true, slug, version: nextVersion, updatedBy: editor });
}
