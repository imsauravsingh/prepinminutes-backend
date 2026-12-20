import { ApiRequest, ApiResponse } from "../lib/http";
import { db } from "../server/db/client";
import { requireAdminRole } from "../server/auth/admin-auth";

/** GET /api/admin/feedback?page=1&limit=20&rating=1-5&q=text&signedIn=yes|no  (SUPER_ADMIN / HOD only) */
export async function handleGetAdminFeedback(req: ApiRequest): Promise<Response> {
  const auth = await requireAdminRole(req, ["SUPER_ADMIN", "HOD"]);
  if (!auth.allowed) return auth.response;
  try {
    const sp = req.nextUrl.searchParams;
    const page = Math.max(1, parseInt(sp.get("page") || "1", 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(sp.get("limit") || "20", 10) || 20));
    const rating = parseInt(sp.get("rating") || "", 10);
    const q = (sp.get("q") || "").trim();
    const signedIn = sp.get("signedIn");

    const where: Record<string, unknown> = {};
    if (rating >= 1 && rating <= 5) where.rating = rating;
    if (q) where.OR = [{ message: { contains: q, mode: "insensitive" } }, { pageUrl: { contains: q, mode: "insensitive" } }];
    if (signedIn === "yes") where.userId = { not: null };
    if (signedIn === "no") where.userId = null;

    const [total, rows] = await Promise.all([
      db.feedback.count({ where }),
      db.feedback.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * limit, take: limit }),
    ]);
    const ids = [...new Set(rows.map((f) => f.userId).filter((x): x is string => !!x))];
    const users = ids.length
      ? await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, email: true, fullName: true } })
      : [];
    const byId = new Map(users.map((u) => [u.id, u]));

    return ApiResponse.json({
      success: true,
      total,
      page,
      limit,
      items: rows.map((f) => ({
        id: f.id,
        rating: f.rating,
        message: f.message,
        pageUrl: f.pageUrl,
        createdAt: f.createdAt,
        user: f.userId ? (byId.get(f.userId) ?? { id: f.userId, email: null, fullName: null }) : null,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/feedback failed:", err);
    return ApiResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
