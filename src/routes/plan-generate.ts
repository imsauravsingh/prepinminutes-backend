import type { CandidateProfile } from "@prisma/client";
import { ApiRequest, ApiResponse } from "../lib/http";
import { db, withCandidateContext } from "../server/db/client";
import { ai } from "../server/ai/gemini";
import { aiEnabled } from "../server/config/features";
import { buildDefaultPlan } from "../server/domain/default-plan";
import { buildDeterministicWeeklyPlan, type SchedulerTopic } from "../server/domain/weekly-scheduler";
import { checkRateLimit } from "../server/edge/rate-limiter";
import { resolveCandidateClerkId } from "../server/edge/cors";

/** Reads uploaded resume chunks stored in `document_embeddings` (capped to keep prompts fast & cheap). */
async function loadResumeContext(candidateId: string, maxChars = 3500): Promise<string> {
  try {
    const rows = await db.$queryRaw<{ content: string }[]>`
      SELECT content
      FROM document_embeddings
      WHERE candidate_id = ${candidateId} AND doc_type = 'resume'
      ORDER BY created_at ASC
      LIMIT 6;
    `;
    const combined = rows.map((r) => r.content.trim()).filter(Boolean).join("\n---\n");
    return combined.slice(0, maxChars);
  } catch (err) {
    console.warn("Could not read resume embeddings for plan generation:", (err as Error).message);
    return "";
  }
}

/** Builds deterministic role/stack-aware fallback weights when AI is off or unavailable. */
function buildRoleAwareDomainWeights(profile: CandidateProfile, combinedText: string): Record<string, number> {
  const r = (profile.targetRole || "").toLowerCase();
  const txt = combinedText.toLowerCase();
  const isFresher = /fresher|student|0 years/i.test(profile.experienceLevel || "");
  const weights: Record<string, number> = {};

  if (/engineering manager/.test(r)) {
    weights["behavioral-leadership"] = 0.45;
    weights["system-design"] = 0.40;
    weights["ai-system-design"] = 0.15;
  } else if (/system architect|solutions architect/.test(r)) {
    weights["system-design"] = 0.40;
    weights["cloud-devops"] = 0.20;
    weights["databases"] = 0.15;
    weights["low-level-design"] = 0.10;
    weights["ai-system-design"] = 0.10;
    weights["behavioral-leadership"] = 0.05;
  } else if (/fullstack|full stack/.test(r)) {
    weights["system-design"] = 0.22;
    weights["frontend-engineering"] = 0.18;
    weights["backend-engineering"] = 0.15;
    weights["databases"] = 0.12;
    weights["dsa"] = isFresher ? 0.18 : 0.10;
    weights["ai-system-design"] = 0.08;
    weights["low-level-design"] = 0.05;
    weights["behavioral-leadership"] = 0.10;
  } else if (/frontend|front end|\bui\b/.test(r)) {
    weights["frontend-engineering"] = 0.35;
    weights["dsa"] = isFresher ? 0.30 : 0.20;
    weights["system-design"] = 0.20;
    weights["low-level-design"] = 0.10;
    weights["behavioral-leadership"] = 0.10;
  } else if (/mobile|ios|android/.test(r)) {
    weights["mobile-engineering"] = 0.35;
    weights["system-design"] = 0.20;
    weights["dsa"] = isFresher ? 0.25 : 0.15;
    weights["low-level-design"] = 0.15;
    weights["behavioral-leadership"] = 0.10;
  } else if (/devops|sre|cloud|platform|infrastructure/.test(r)) {
    weights["cloud-devops"] = 0.45;
    weights["system-design"] = 0.25;
    weights["databases"] = 0.15;
    weights["behavioral-leadership"] = 0.15;
  } else if (/genai|ai |machine learning|\bml\b/.test(r)) {
    weights["ai-system-design"] = 0.35;
    weights["system-design"] = 0.20;
    weights["backend-engineering"] = 0.15;
    weights["databases"] = 0.10;
    weights["dsa"] = 0.10;
    weights["behavioral-leadership"] = 0.10;
  } else if (/data engineer|big data|etl/.test(r)) {
    weights["data-engineering"] = 0.32;
    weights["databases"] = 0.22;
    weights["system-design"] = 0.18;
    weights["ai-system-design"] = 0.08;
    weights["dsa"] = 0.10;
    weights["behavioral-leadership"] = 0.10;
  } else if (isFresher) {
    weights["dsa"] = 0.33;
    weights["system-design"] = 0.23;
    weights["low-level-design"] = 0.14;
    weights["databases"] = 0.13;
    weights["ai-system-design"] = 0.07;
    weights["behavioral-leadership"] = 0.10;
  } else {
    weights["system-design"] = 0.26;
    weights["backend-engineering"] = 0.18;
    weights["databases"] = 0.14;
    weights["ai-system-design"] = 0.08;
    weights["low-level-design"] = 0.10;
    weights["dsa"] = 0.14;
    weights["behavioral-leadership"] = 0.10;
  }

  // Slight JD/resume keyword boost for real signals
  if (/kubernetes|terraform|aws|gcp|azure|sre/.test(txt)) {
    weights["cloud-devops"] = (weights["cloud-devops"] ?? 0) + 0.08;
  }
  if (/rag|llm|vector|embedding|langchain|agent/.test(txt)) {
    weights["ai-system-design"] = (weights["ai-system-design"] ?? 0) + 0.08;
  }
  if (/kafka|spark|flink|iceberg|airflow|dbt/.test(txt)) {
    weights["data-engineering"] = (weights["data-engineering"] ?? 0) + 0.08;
  }

  const sum = Object.values(weights).reduce((a, b) => a + b, 0) || 1;
  const normalized: Record<string, number> = {};
  for (const [k, v] of Object.entries(weights)) {
    normalized[k] = Math.round((v / sum) * 100) / 100;
  }
  return normalized;
}

/** Asks Gemini for a personalized plan using the full curriculum catalog, stack, resume, and JD. */
async function generatePlanWithAi(profile: CandidateProfile, resumeContext: string) {
  const domains = await db.curriculumDomain.findMany({
    orderBy: { name: "asc" },
    include: {
      categories: {
        orderBy: { order: "asc" },
        include: {
          topics: {
            orderBy: { sortOrder: "asc" },
            select: { slug: true, title: true, difficulty: true, priority: true, durationMin: true },
          },
        },
      },
    },
  });

  // Compact full catalog: every real domain & every topic slug (no 3x5 truncation!)
  const fullCatalog = domains.map((d) => ({
    domainSlug: d.slug,
    domainName: d.name,
    topicCount: d.categories.reduce((s, c) => s + c.topics.length, 0),
    categories: d.categories
      .filter((c) => c.topics.length > 0 && c.slug !== "hidden-topics")
      .map((c) => ({
        name: c.name,
        topics: c.topics.map((t) => `${t.slug} (${t.priority}/${t.difficulty}/${t.durationMin}m)`),
      })),
  }));

  const jdSnippet = (profile.jobDescriptionText || "").trim().slice(0, 3500);
  const stackList = Array.isArray(profile.languages) ? profile.languages.filter(Boolean) : [];
  const codingLang = profile.codingLanguage || "Not specified";
  const validDomainSlugs = domains.map((d) => d.slug);

  const prompt = `
You are the PrepInMinutes Principal Interview Architect. Generate a realistic, personalized ${profile.timelineWeeks}-week preparation plan using ONLY real domain slugs and real topic slugs from the catalog below.

CANDIDATE PROFILE:
- Target Role: ${profile.targetRole}
- Experience Level: ${profile.experienceLevel}
- Coding Language (for DSA/coding rounds): ${codingLang}
- Primary Tech Stack: ${stackList.length > 0 ? stackList.join(", ") : "Not specified (use role defaults)"}
- Target Companies: ${profile.targetCompanies.length > 0 ? profile.targetCompanies.join(", ") : "General top tech"}
- Timeline: ${profile.timelineWeeks} weeks (${profile.timelineLabel})
- Weekly Commitment: ${profile.weeklyGoalHours} hours/week (${Math.round(profile.weeklyGoalHours * 60)} minutes/week)

${jdSnippet ? `JOB DESCRIPTION (prioritize exact matching skills & gaps):\n${jdSnippet}\n` : ""}
${resumeContext ? `CANDIDATE RESUME EXCERPT (avoid wasting time on basics they already demonstrate; focus on gaps & next-level depth):\n${resumeContext}\n` : ""}

VALID DOMAIN SLUGS:
${JSON.stringify(validDomainSlugs)}

FULL CURRICULUM CATALOG (every topic formatted as "slug (priority/difficulty/minutes)"):
${JSON.stringify(fullCatalog)}

INSTRUCTIONS:
1. Return "domainWeights" using ONLY valid domain slugs above, summing to 1.0, matched to the candidate's role, experience, coding language, primary stack, target companies, JD, and resume.
2. Return EXACTLY ${profile.timelineWeeks} items in "weeklyMilestones" (weekNumber 1..${profile.timelineWeeks}).
3. For each week, pick REAL topic slugs from the catalog that fit roughly ${Math.round(profile.weeklyGoalHours * 60)} minutes. Keep the final week (if weeks > 1) focused on revision & closing gaps.
4. Ensure core fundamentals / P0 topics come BEFORE advanced or niche topics.
5. Never put competing stacks the candidate does NOT use (e.g. skip PHP/Angular if they picked Spring Boot + React).

Return ONLY valid JSON with this exact schema:
{
  "domainWeights": {
    "system-design": 0.30,
    "backend-engineering": 0.20,
    "databases": 0.15
  },
  "weeklyMilestones": [
    {
      "weekNumber": 1,
      "title": "Core Foundations & Data Modeling",
      "focusDomain": "system-design",
      "targetHours": ${profile.weeklyGoalHours},
      "goals": ["Master core request lifecycle", "Model schemas cleanly"],
      "recommendedTopics": ["client-server-request-lifecycle", "dns-domain-resolution"]
    }
  ]
}
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.1-flash-lite",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
    },
  });

  const parsed = JSON.parse(response.text || "{}");
  // Filter hallucinated slugs out cleanly against the real catalog
  const validSlugs = new Set<string>();
  for (const d of domains) {
    for (const c of d.categories) {
      for (const t of c.topics) validSlugs.add(t.slug);
    }
  }
  const validDomSet = new Set(validDomainSlugs);

  const cleanWeights: Record<string, number> = {};
  if (parsed?.domainWeights && typeof parsed.domainWeights === "object") {
    for (const [k, v] of Object.entries(parsed.domainWeights as Record<string, unknown>)) {
      const num = Number(v);
      if (validDomSet.has(k) && Number.isFinite(num) && num > 0) cleanWeights[k] = num;
    }
  }
  const wSum = Object.values(cleanWeights).reduce((a, b) => a + b, 0);
  if (wSum > 0) {
    for (const k of Object.keys(cleanWeights)) {
      cleanWeights[k] = Math.round((cleanWeights[k] / wSum) * 100) / 100;
    }
  }

  const cleanMilestones = Array.isArray(parsed?.weeklyMilestones)
    ? parsed.weeklyMilestones.map((m: Record<string, unknown>, idx: number) => ({
        weekNumber: Number(m.weekNumber) || idx + 1,
        title: String(m.title || `Week ${idx + 1}`),
        focusDomain: validDomSet.has(String(m.focusDomain || "")) ? String(m.focusDomain) : "system-design",
        targetHours: Number(m.targetHours) || profile.weeklyGoalHours,
        goals: Array.isArray(m.goals) ? m.goals.map(String).slice(0, 5) : [],
        recommendedTopics: Array.isArray(m.recommendedTopics)
          ? m.recommendedTopics.map(String).filter((slug) => validSlugs.has(slug))
          : [],
      }))
    : [];

  return {
    domainWeights: Object.keys(cleanWeights).length > 0 ? cleanWeights : undefined,
    weeklyMilestones: cleanMilestones.length > 0 ? cleanMilestones : undefined,
  };
}

/** Detects 2026 market-trend / JD topics requested by role or JD that are missing or thin in Postgres. */
function detectMissingMarketTopics(
  targetRole: string,
  jdText: string,
  validSlugs: Set<string>,
): { topic: string; reason: string; suggestedDomain: string }[] {
  const combined = `${targetRole} ${jdText}`.toLowerCase();
  const checks: { topic: string; match: RegExp; existsPattern: RegExp; reason: string; suggestedDomain: string }[] = [
    {
      topic: "AI-Assisted Coding & LLM Code Review Rounds",
      match: /ai|copilot|llm|fullstack|frontend|backend|sde|software/,
      existsPattern: /ai-assisted-coding|llm-code-review/,
      reason: "2026 loops (Meta/DoorDash style) test prompt framing, auditing AI-generated bugs & ownership.",
      suggestedDomain: "backend-engineering",
    },
    {
      topic: "LLM Token FinOps, Model Routing & Semantic Caching",
      match: /ai|genai|llm|rag|architect|senior|staff/,
      existsPattern: /token-finops|semantic-cach|model-routing/,
      reason: "Modern AI system design grades cost-per-request optimization alongside latency & scale.",
      suggestedDomain: "ai-system-design",
    },
    {
      topic: "Practical Machine Coding / LLD Classics (Splitwise, BookMyShow, Logger)",
      match: /sde|backend|fullstack|india|machine coding|lld/,
      existsPattern: /splitwise|bookmyshow|logger-framework/,
      reason: "Core 90-120 min working-code LLD round at product startups & mid-to-senior loops.",
      suggestedDomain: "low-level-design",
    },
    {
      topic: "Brownfield / Legacy Codebase Refactoring Labs",
      match: /backend|frontend|fullstack|sde|senior|staff/,
      existsPattern: /brownfield|legacy-refactor/,
      reason: "Reading, debugging & extending unfamiliar codebases is replacing blank-file coding puzzles.",
      suggestedDomain: "backend-engineering",
    },
    {
      topic: "Prompt Injection Red-Teaming & PII Redaction Guardrails",
      match: /ai|genai|llm|security|agent/,
      existsPattern: /prompt-injection|pii-redaction/,
      reason: "Critical production AI safety check for agentic and enterprise RAG deployments.",
      suggestedDomain: "ai-system-design",
    },
  ];
  const slugsArr = [...validSlugs];
  return checks
    .filter((c) => c.match.test(combined) && !slugsArr.some((s) => c.existsPattern.test(s)))
    .map(({ topic, reason, suggestedDomain }) => ({ topic, reason, suggestedDomain }));
}

/** Splits each week's recommended topics cleanly into Day 1..N study entries. */
function attachDailySchedules(
  milestones: Array<{
    weekNumber: number;
    title: string;
    focusDomain: string;
    targetHours: number;
    goals: string[];
    recommendedTopics: string[];
  }>,
  weeklyGoalHours: number,
  liveSlugs: Set<string>,
) {
  const studyDaysPerWeek = 5;
  const targetMinutesPerDay = Math.max(15, Math.round((weeklyGoalHours * 60) / studyDaysPerWeek));
  return milestones.map((m, wi) => {
    const rec = Array.isArray(m.recommendedTopics) ? m.recommendedTopics : [];
    const weekStartDay = wi * 7 + 1;
    const isRevisionOnly = rec.length === 0;
    const buckets: string[][] = Array.from({ length: studyDaysPerWeek }, () => []);
    rec.forEach((slug, i) => buckets[i % studyDaysPerWeek].push(slug));
    const dailySchedule = buckets.map((topicSlugs, di) => ({
      dayNumber: weekStartDay + di,
      dayOfWeek: di + 1,
      label: `Day ${weekStartDay + di}`,
      targetMinutes: targetMinutesPerDay,
      focus: isRevisionOnly ? "Revision & recap weak areas" : m.title,
      topicSlugs,
      liveTopicSlugs: topicSlugs.filter((s) => liveSlugs.has(s)),
      inProgressTopicSlugs: topicSlugs.filter((s) => !liveSlugs.has(s)),
    }));
    return { ...m, dailySchedule };
  });
}

export async function handlePostPlanGenerate(req: ApiRequest): Promise<Response> {
  try {
    const clerkId = resolveCandidateClerkId(req);
    if (!clerkId) {
      return ApiResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }

    const rl = await checkRateLimit(clerkId, aiEnabled() ? "ai_eval" : "general");
    if (!rl.allowed) {
      return ApiResponse.json(
        { error: "RATE_LIMIT_EXCEEDED", retryAfter: rl.resetSeconds },
        { status: 429 }
      );
    }

    const context = await withCandidateContext(clerkId);
    const profile = context.profile;

    if (!profile) {
      return ApiResponse.json(
        {
          error: "PROFILE_NOT_CONFIGURED",
          message: "Please complete your candidate profile before generating a plan.",
        },
        { status: 400 }
      );
    }

    const resumeContext = await loadResumeContext(profile.id);
    const combinedSignalText = [
      profile.targetRole,
      profile.codingLanguage || "",
      ...(Array.isArray(profile.languages) ? profile.languages : []),
      profile.jobDescriptionText || "",
      resumeContext,
    ].join(" ");

    // Deterministic fallback always reflects role, experience, stack, JD & resume signals.
    const defaultPlan = buildDefaultPlan(profile.timelineWeeks, profile.weeklyGoalHours);
    const fallbackWeights = buildRoleAwareDomainWeights(profile, combinedSignalText);
    let planJson: { weeklyMilestones?: any; domainWeights?: any } = {
      domainWeights: fallbackWeights,
      weeklyMilestones: defaultPlan.weeklyMilestones,
    };
    let generatedBy: "ai" | "fallback" = "fallback";

    if (aiEnabled()) {
      try {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("AI_TIMEOUT")), 25_000));
        const aiResult = await Promise.race([generatePlanWithAi(profile, resumeContext), timeout]);
        if (aiResult && (aiResult.weeklyMilestones?.length || aiResult.domainWeights)) {
          planJson = {
            domainWeights: aiResult.domainWeights || fallbackWeights,
            weeklyMilestones: aiResult.weeklyMilestones?.length ? aiResult.weeklyMilestones : defaultPlan.weeklyMilestones,
          };
          generatedBy = "ai";
        }
      } catch (aiError) {
        console.warn("AI plan failed, using role-aware fallback plan:", aiError);
      }
    }

    const rawDomainWeights = planJson.domainWeights || fallbackWeights;
    const domainWeights: Record<string, number> = { ...rawDomainWeights };

    // Ensure tiered ai-system-design is included for Fullstack/Backend/Data/Fresher SDE even if AI omitted it.
    const roleLower = (profile.targetRole || "").toLowerCase();
    const wantsTieredAi =
      /fullstack|full stack|backend|back end|sde|software engineer|data engineer|big data|etl/.test(roleLower) &&
      !/frontend|front end|mobile|ios|android|devops|sre|cloud/.test(roleLower);
    if (wantsTieredAi && !domainWeights["ai-system-design"]) {
      domainWeights["ai-system-design"] = 0.08;
    }
    const dwSum = Object.values(domainWeights).reduce((a, b) => a + Number(b || 0), 0) || 1;
    for (const k of Object.keys(domainWeights)) {
      domainWeights[k] = Math.round((Number(domainWeights[k]) / dwSum) * 100) / 100;
    }

    // Load real Postgres curriculum ordered strictly by section.order -> category.order -> sortOrder ASC,
    // scoped to the plan's active domainWeights so zero orphan/dropped slugs can ever create blank weeks.
    const activeDomainSlugs = Object.keys(domainWeights).filter((k) => Number(domainWeights[k]) > 0);
    const [allTopicRows, liveLessonRows] = await Promise.all([
      db.curriculumTopic.findMany({
        select: {
          slug: true,
          priority: true,
          difficulty: true,
          durationMin: true,
          sortOrder: true,
          frequency: true,
          trend: true,
          trendExpiresAt: true,
          domain: { select: { slug: true, name: true } },
          category: { select: { slug: true, order: true, section: { select: { order: true } } } },
        },
      }),
      db.topicLesson.findMany({
        where: { status: "published" },
        select: { topic: { select: { slug: true } } },
      }),
    ]);
    const validSlugs = new Set(allTopicRows.map((t) => t.slug));
    const liveSlugs = new Set(liveLessonRows.map((l) => l.topic.slug));
    const schedulerTopics: SchedulerTopic[] = allTopicRows
      .filter((t) => t.category.slug !== "hidden-topics" && activeDomainSlugs.includes(t.domain.slug))
      .map((t) => ({
        slug: t.slug,
        domainSlug: t.domain.slug,
        domainName: t.domain.name,
        sectionOrder: t.category.section?.order ?? 99,
        categoryOrder: t.category.order ?? 99,
        sortOrder: t.sortOrder ?? 0,
        priority: t.priority,
        difficulty: t.difficulty,
        durationMin: t.durationMin || 15,
        frequency: t.frequency ?? null,
        trend: t.trend ?? null,
        trendExpiresAt: t.trendExpiresAt ?? null,
      }));

    // Deterministic 6+1 weekly scheduler (replaces free-picked LLM slugs that caused blank Week 2!).
    const builtMilestones = buildDeterministicWeeklyPlan({
      domainWeights,
      topics: schedulerTopics,
      liveSlugs,
      timelineWeeks: profile.timelineWeeks,
      weeklyGoalHours: profile.weeklyGoalHours,
      experience: profile.experienceLevel || "",
      targetRole: profile.targetRole || "",
    });
    const weeklyMilestones =
      builtMilestones.length > 0
        ? builtMilestones
        : attachDailySchedules(
            Array.isArray(planJson.weeklyMilestones) && planJson.weeklyMilestones.length > 0
              ? planJson.weeklyMilestones
              : defaultPlan.weeklyMilestones,
            profile.weeklyGoalHours,
            liveSlugs,
          );
    const missingTopics = detectMissingMarketTopics(profile.targetRole, profile.jobDescriptionText || "", validSlugs);

    const existingActivePlan = await db.preparationPlan.findFirst({
      where: { candidateId: profile.id, isActive: true },
    });

    let plan;
    if (existingActivePlan) {
      plan = await db.preparationPlan.update({
        where: { id: existingActivePlan.id },
        data: {
          targetRole: profile.targetRole,
          targetSeniority: profile.experienceLevel,
          timelineWeeks: profile.timelineWeeks,
          timelineLabel: profile.timelineLabel,
          weeklyMilestones,
          domainWeights,
          isActive: true,
        },
      });
    } else {
      plan = await db.preparationPlan.create({
        data: {
          candidateId: profile.id,
          title: `${profile.targetRole} Prep`,
          targetRole: profile.targetRole,
          targetSeniority: profile.experienceLevel,
          timelineWeeks: profile.timelineWeeks,
          timelineLabel: profile.timelineLabel,
          weeklyMilestones,
          domainWeights,
          isActive: true,
          status: "active",
          readinessScore: 0,
        },
      });
    }

    await db.candidateProfile.update({
      where: { id: profile.id },
      data: {
        activePlanId: plan.id,
        isOnboardingDone: true,
        onboardingStep: 3,
      },
    });

    return ApiResponse.json({
      success: true,
      generatedBy,
      usedSignals: {
        codingLanguage: Boolean(profile.codingLanguage),
        stackCount: Array.isArray(profile.languages) ? profile.languages.length : 0,
        targetCompanies: profile.targetCompanies.length,
        hasJobDescription: Boolean(profile.jobDescriptionText?.trim()),
        hasResumeText: Boolean(resumeContext),
      },
      missingTopics,
      plan,
    });
  } catch (error) {
    console.error("Preparation plan generation failed:", error);
    return ApiResponse.json(
      {
        error: "PLAN_GENERATION_FAILED",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
