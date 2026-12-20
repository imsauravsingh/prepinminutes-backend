import crypto from "crypto";
import { ApiRequest, ApiResponse } from "../lib/http";
import { db } from "../server/db/client";
import { resolveCandidateClerkId } from "../server/edge/cors";

/**
 * POST /api/feedback  (public; signed-in users get their id attached)
 * Bot protection: Cloudflare Turnstile token, hidden honeypot field, length cap, 5 per hour per IP.
 *
 * Env: TURNSTILE_SECRET_KEY (required in production; unset = check skipped, local dev only),
 *      FEEDBACK_IP_SALT (any random string).
 */

const MAX_MESSAGE = 1000;
const MAX_PER_HOUR = 5;
const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

function clientIp(req: ApiRequest): string {
  const h = req.headers;
  return h.get("cf-connecting-ip") || (h.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
}

async function turnstileOk(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return process.env.NODE_ENV !== "production";
  if (typeof token !== "string" || !token) return false;
  try {
    const res = await fetch(TURNSTILE_URL, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

export async function handlePostFeedback(req: ApiRequest): Promise<Response> {
  try {
    const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return ApiResponse.json({ error: "BAD_REQUEST" }, { status: 400 });

    // Honeypot: a real person never fills this hidden field. Pretend success so bots do not adapt.
    if (typeof body.website === "string" && body.website.trim() !== "") return ApiResponse.json({ success: true });

    const rating = Number(body.rating);
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      return ApiResponse.json({ error: "INVALID_RATING", message: "Pick a rating from 1 to 5." }, { status: 400 });
    if (message.length < 3 || message.length > MAX_MESSAGE)
      return ApiResponse.json(
        { error: "INVALID_MESSAGE", message: `Message must be 3 to ${MAX_MESSAGE} characters.` },
        { status: 400 },
      );

    const ip = clientIp(req);
    const ipHash = crypto.createHash("sha256").update(`${process.env.FEEDBACK_IP_SALT || "pim"}:${ip}`).digest("hex");

    const recent = await db.feedback.count({ where: { ipHash, createdAt: { gte: new Date(Date.now() - 3_600_000) } } });
    if (recent >= MAX_PER_HOUR)
      return ApiResponse.json({ error: "RATE_LIMITED", message: "Too many messages. Try again later." }, { status: 429 });

    if (!(await turnstileOk(body.turnstileToken, ip)))
      return ApiResponse.json({ error: "BOT_CHECK_FAILED", message: "Bot check failed. Please retry." }, { status: 400 });

    let userId: string | null = null;
    const ident = resolveCandidateClerkId(req);
    if (ident) {
      const u = await db.user.findFirst({
        where: { OR: [{ id: ident }, { googleId: ident }, { clerkId: ident }] },
        select: { id: true },
      });
      userId = u?.id ?? null;
    }

    await db.feedback.create({
      data: {
        userId,
        rating,
        message,
        pageUrl: typeof body.pageUrl === "string" ? body.pageUrl.slice(0, 500) : null,
        ipHash,
        userAgent: (req.headers.get("user-agent") || "").slice(0, 300) || null,
      },
    });
    return ApiResponse.json({ success: true });
  } catch (err) {
    console.error("POST /api/feedback failed:", err);
    return ApiResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
