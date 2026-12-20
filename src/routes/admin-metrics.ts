import { ApiRequest, ApiResponse } from "../lib/http";
import { db } from "../server/db/client";
import { requireAdminRole } from "../server/auth/admin-auth";

/**
 * GET /api/admin/metrics  (SUPER_ADMIN / HOD only). Plain one-shot read, no polling or sockets.
 * Active users come from users.last_seen_at (touched by /api/auth/me at most every 10 minutes).
 * Query: ?days=14 (sign-up chart length, 7 to 90).
 */
export async function handleGetAdminMetrics(req: ApiRequest): Promise<Response> {
  const auth = await requireAdminRole(req, ["SUPER_ADMIN", "HOD"]);
  if (!auth.allowed) return auth.response;
  try {
    const days = Math.min(90, Math.max(7, parseInt(req.nextUrl.searchParams.get("days") || "14", 10) || 14));
    const now = Date.now();
    const startOfDay = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z");
    const since = new Date(startOfDay.getTime() - (days - 1) * 86_400_000);
    const candidates = { role: "CANDIDATE" as const };

    const [totalUsers, activeNow, activeToday, active7d, lessonsCompleted, lessonsStarted, signupRows, popular, feedbackCount, avgRating, feedback] =
      await Promise.all([
        db.user.count({ where: candidates }),
        db.user.count({ where: { ...candidates, lastSeenAt: { gte: new Date(now - 15 * 60_000) } } }),
        db.user.count({ where: { ...candidates, lastSeenAt: { gte: startOfDay } } }),
        db.user.count({ where: { ...candidates, lastSeenAt: { gte: new Date(now - 7 * 86_400_000) } } }),
        db.candidateTopicMastery.count({ where: { status: { in: ["PRACTICED", "MASTERED"] } } }),
        db.candidateTopicMastery.count({ where: { status: "IN_PROGRESS" } }),
        db.user.findMany({ where: { ...candidates, createdAt: { gte: since } }, select: { createdAt: true } }),
        db.candidateTopicMastery.groupBy({
          by: ["topicId"],
          where: { status: { not: "NOT_STARTED" } },
          _count: { _all: true },
          orderBy: { _count: { topicId: "desc" } },
          take: 10,
        }),
        db.feedback.count(),
        db.feedback.aggregate({ _avg: { rating: true } }),
        db.feedback.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      ]);

    const perDay = new Map<string, number>();
    for (let i = 0; i < days; i++) perDay.set(new Date(since.getTime() + i * 86_400_000).toISOString().slice(0, 10), 0);
    for (const u of signupRows) {
      const k = u.createdAt.toISOString().slice(0, 10);
      if (perDay.has(k)) perDay.set(k, (perDay.get(k) || 0) + 1);
    }

    const topics = await db.curriculumTopic.findMany({
      where: { id: { in: popular.map((p) => p.topicId) } },
      select: { id: true, slug: true, title: true },
    });
    const byId = new Map(topics.map((t) => [t.id, t]));

    const userIds = [...new Set(feedback.map((f) => f.userId).filter((x): x is string => !!x))];
    const users = userIds.length
      ? await db.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true, fullName: true } })
      : [];
    const userById = new Map(users.map((u) => [u.id, u]));

    return ApiResponse.json({
      success: true,
      generatedAt: new Date().toISOString(),
      users: { total: totalUsers, activeLast15Min: activeNow, activeToday, activeLast7Days: active7d },
      lessons: { completed: lessonsCompleted, inProgress: lessonsStarted },
      signupsPerDay: [...perDay].map(([date, count]) => ({ date, count })),
      popularTopics: popular.map((p) => ({
        slug: byId.get(p.topicId)?.slug ?? p.topicId,
        title: byId.get(p.topicId)?.title ?? "(unknown)",
        learners: p._count._all,
      })),
      feedback: {
        total: feedbackCount,
        averageRating: avgRating._avg.rating ? Math.round(avgRating._avg.rating * 10) / 10 : null,
        items: feedback.map((f) => ({
          id: f.id,
          rating: f.rating,
          message: f.message,
          pageUrl: f.pageUrl,
          createdAt: f.createdAt,
          user: f.userId ? (userById.get(f.userId) ?? { id: f.userId, email: null, fullName: null }) : null,
        })),
      },
      links: {
        cloudflareWorkers: "https://dash.cloudflare.com/?to=/:account/workers/services/view/prepinminutes-backend/production/observability",
        neon: "https://console.neon.tech",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/metrics failed:", err);
    return ApiResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
