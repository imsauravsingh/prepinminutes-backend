/**
 * Topic Quick-Check Quiz Gate
 *
 * Per owner product rule: candidates do NOT get a blind "Skip / Already know" button.
 * To mark a topic complete directly without walking every lesson step, they must pass
 * at least 2 of 3 quick concept questions (`POST /api/curriculum/topic/:slug/quick-check`).
 *
 * - GET  /api/curriculum/topic/:slug/quick-check  returns 3 MCQs (answers stripped)
 * - POST /api/curriculum/topic/:slug/quick-check  grades answers server-side; marks PRACTICED on pass >= 2/3
 */

import { ApiRequest, ApiResponse } from "../lib/http";
import { db } from "../server/db/client";
import { ai } from "../server/ai/gemini";
import { aiEnabled } from "../server/config/features";
import { redis } from "../server/redis/client";
import { resolveCandidateClerkId } from "../server/edge/cors";

interface QuickCheckQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface CachedQuiz {
  slug: string;
  title: string;
  questions: QuickCheckQuestion[];
}

const CACHE_KEY = (slug: string) => `quickcheck:v1:${slug}`;
const CACHE_TTL_SEC = 60 * 60 * 24 * 7; // 7 days
const PASS_SCORE = 2;

function buildFallbackQuiz(slug: string, title: string, domainName: string): QuickCheckQuestion[] {
  return [
    {
      id: `${slug}-q1`,
      question: `What is the main reason interviewers test "${title}" in ${domainName}?`,
      options: [
        "To check if you understand the core problem, trade-offs, and when to use it",
        "To check if you memorized exact vendor pricing tables",
        "To test typing speed on boilerplate syntax",
        "It is rarely relevant to production systems",
      ],
      correctIndex: 0,
      explanation: `Interviewers focus on the real problem "${title}" solves, its key trade-offs, and production constraints.`,
    },
    {
      id: `${slug}-q2`,
      question: `When answering a "${title}" follow-up question in an interview, what should you explain first?`,
      options: [
        "Skip requirements and jump straight to the most complex distributed architecture",
        "The basic goal, constraints, and simplest working design before scaling trade-offs",
        "Every internal config flag name from memory",
        "Why you would always avoid using any abstraction",
      ],
      correctIndex: 1,
      explanation: "Strong answers start from the core goal and simplest design, then layer scaling and failure-mode trade-offs.",
    },
    {
      id: `${slug}-q3`,
      question: `Which habit shows senior engineering judgment when discussing "${title}"?`,
      options: [
        "Claiming one approach has zero drawbacks at any scale",
        "Avoiding discussion of failure cases or observability",
        "Calling out concrete trade-offs, failure modes, and when you would choose an alternative",
        "Copying an unrelated architecture from another company",
      ],
      correctIndex: 2,
      explanation: "Every real engineering decision trades one quality for another — naming the downside shows practical judgment.",
    },
  ];
}

async function generateQuizWithAi(
  slug: string,
  title: string,
  description: string,
  domainName: string,
): Promise<QuickCheckQuestion[] | null> {
  if (!aiEnabled()) return null;
  try {
    const prompt = `
Create exactly 3 short, practical multiple-choice concept verification questions for an interview prep platform.
Topic: "${title}" (${domainName})
Description: "${description}"

Rules:
- Each question tests real understanding / trade-offs (not trivia).
- Exactly 4 concise options per question.
- "correctIndex" is 0, 1, 2, or 3.
- Vary "correctIndex" across the 3 questions.
- Return ONLY valid JSON:
{
  "questions": [
    {
      "id": "q1",
      "question": "...",
      "options": ["...", "...", "...", "..."],
      "correctIndex": 1,
      "explanation": "One crisp sentence explaining why."
    }
  ]
}
`;
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("AI_TIMEOUT")), 15_000));
    const resp = await Promise.race([
      ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: { responseMimeType: "application/json" },
      }),
      timeout,
    ]);
    const parsed = JSON.parse(resp.text || "{}") as { questions?: unknown[] };
    if (!Array.isArray(parsed.questions) || parsed.questions.length < 3) return null;
    const clean: QuickCheckQuestion[] = parsed.questions.slice(0, 3).map((q: any, i) => {
      const options = Array.isArray(q?.options) ? q.options.map(String).slice(0, 4) : [];
      const correctIndex = Number(q?.correctIndex);
      if (!q?.question || options.length !== 4 || !Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex > 3) {
        throw new Error("Invalid question shape");
      }
      return {
        id: String(q.id || `${slug}-q${i + 1}`),
        question: String(q.question),
        options,
        correctIndex,
        explanation: String(q.explanation || ""),
      };
    });
    return clean;
  } catch (err) {
    console.warn(`[quick-check] AI generation failed for ${slug}, using fallback:`, (err as Error).message);
    return null;
  }
}

async function loadOrBuildQuiz(slug: string): Promise<CachedQuiz | null> {
  try {
    const cached = await redis.get<CachedQuiz>(CACHE_KEY(slug));
    if (cached?.questions?.length === 3) return cached;
  } catch {}

  const topic = await db.curriculumTopic.findUnique({
    where: { slug },
    select: {
      slug: true,
      title: true,
      description: true,
      domain: { select: { name: true } },
    },
  });
  if (!topic) return null;

  const aiQuestions = await generateQuizWithAi(
    topic.slug,
    topic.title,
    topic.description || "",
    topic.domain?.name || "System Design",
  );
  const quiz: CachedQuiz = {
    slug: topic.slug,
    title: topic.title,
    questions: aiQuestions ?? buildFallbackQuiz(topic.slug, topic.title, topic.domain?.name || "System Design"),
  };

  if (aiQuestions) {
    redis.set(CACHE_KEY(slug), quiz, { ex: CACHE_TTL_SEC }).catch(() => {});
  }
  return quiz;
}

/** GET /api/curriculum/topic/:slug/quick-check — returns 3 questions without correctIndex. */
export async function handleGetTopicQuickCheck(_req: ApiRequest, rawSlug: string): Promise<Response> {
  try {
    const slug = decodeURIComponent(rawSlug).trim();
    if (!slug) return ApiResponse.json({ error: "Missing topic slug" }, { status: 400 });

    const quiz = await loadOrBuildQuiz(slug);
    if (!quiz) return ApiResponse.json({ error: "TOPIC_NOT_FOUND" }, { status: 404 });

    return ApiResponse.json({
      slug: quiz.slug,
      title: quiz.title,
      passScore: PASS_SCORE,
      total: quiz.questions.length,
      questions: quiz.questions.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
      })),
    });
  } catch (err) {
    console.error("[quick-check] GET failed:", err);
    return ApiResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}

/** POST /api/curriculum/topic/:slug/quick-check — grades 3 MCQs and marks PRACTICED if score >= 2/3. */
export async function handlePostTopicQuickCheck(req: ApiRequest, rawSlug: string): Promise<Response> {
  try {
    const slug = decodeURIComponent(rawSlug).trim();
    if (!slug) return ApiResponse.json({ error: "Missing topic slug" }, { status: 400 });

    const clerkId = resolveCandidateClerkId(req);
    if (!clerkId) {
      return ApiResponse.json({ error: "UNAUTHORIZED", message: "Sign in required to mark topics complete." }, { status: 401 });
    }

    const body = (await req.json().catch(() => null)) as { answers?: unknown } | null;
    if (!Array.isArray(body?.answers) || body.answers.length < 3) {
      return ApiResponse.json({ error: "VALIDATION_FAILED", message: "Please answer all 3 questions." }, { status: 400 });
    }

    const quiz = await loadOrBuildQuiz(slug);
    if (!quiz) return ApiResponse.json({ error: "TOPIC_NOT_FOUND" }, { status: 404 });

    const answers = body.answers.map((a) => Number(a));
    const results = quiz.questions.map((q, i) => {
      const selectedIndex = answers[i];
      const correct = selectedIndex === q.correctIndex;
      return {
        id: q.id,
        correct,
        selectedIndex,
        correctIndex: q.correctIndex,
        explanation: q.explanation,
      };
    });
    const score = results.filter((r) => r.correct).length;
    const passed = score >= PASS_SCORE;

    let saved = false;
    if (passed) {
      const user = await db.user.findFirst({
        where: { OR: [{ id: clerkId }, { googleId: clerkId }, { clerkId }, { username: clerkId }, { email: clerkId }] },
        include: { profile: { select: { id: true } } },
      });
      const topic = await db.curriculumTopic.findUnique({ where: { slug }, select: { id: true } });
      if (user?.profile && topic) {
        const now = new Date();
        await db.candidateTopicMastery.upsert({
          where: { candidateId_topicId: { candidateId: user.profile.id, topicId: topic.id } },
          create: {
            candidateId: user.profile.id,
            topicId: topic.id,
            status: "PRACTICED",
            totalAttempts: 1,
            lastPracticedAt: now,
          },
          update: {
            status: "PRACTICED",
            totalAttempts: { increment: 1 },
            lastPracticedAt: now,
          },
        });
        saved = true;
      }
    }

    return ApiResponse.json({
      success: true,
      slug,
      passed,
      saved,
      score,
      total: quiz.questions.length,
      passScore: PASS_SCORE,
      results,
    });
  } catch (err) {
    console.error("[quick-check] POST failed:", err);
    return ApiResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
