/**
 * Deterministic Multi-Domain 6+1 Weekly Preparation Plan Scheduler.
 *
 * Guarantees:
 * - Slugs come STRICTLY from the plan's active `domainWeights` domains (zero dropped/orphan slugs).
 * - Preserves strict curriculum order (`section.order -> category.order -> topic.sortOrder ASC`).
 * - Enforces YOE priority & difficulty gating:
 *     Fresher (0y)      : P0 (non-AI Freshers get strictly BEGINNER P0 in ai-system-design)
 *     Entry / Junior    : P0 + top 40% INTERMEDIATE P1 (selected via active trend/freq/order)
 *     Mid (2-5y)        : P0 + P1
 *     Senior/Staff/Arch : P0 + P1 + P2
 * - Schedules 6 balanced multi-domain study days + 1 Revision Day (Day 7) every week.
 * - Uses active `trend` ("SURGING" | "RISING" with null/future trendExpiresAt) strictly as
 *   an intra-tier eligibility tie-breaker & weekly badge count — NEVER breaks sort_order.
 */

export interface SchedulerTopic {
  slug: string;
  domainSlug: string;
  domainName: string;
  categoryOrder: number;
  sectionOrder: number;
  sortOrder: number;
  priority: string;
  difficulty: string;
  durationMin: number;
  frequency: number | null;
  trend: string | null;
  trendExpiresAt: Date | null;
}

export interface ScheduledDay {
  dayNumber: number;
  dayOfWeek: number;
  label: string;
  targetMinutes: number;
  focus: string;
  reserve: boolean;
  topicSlugs: string[];
  liveTopicSlugs: string[];
  inProgressTopicSlugs: string[];
}

export interface ScheduledWeekMilestone {
  weekNumber: number;
  title: string;
  focusDomain: string;
  targetHours: number;
  goals: string[];
  recommendedTopics: string[];
  trendingCount: number;
  whyThisWeek: string;
  dailySchedule: ScheduledDay[];
}

function yearsFromExperience(experience: string): { years: number; isFresher: boolean } {
  const e = (experience || "").toLowerCase();
  const isFresher = e.includes("fresher") || e.includes("student");
  const years = isFresher ? 0 : Number(e.match(/\d+/)?.[0] ?? 0);
  return { years, isFresher };
}

function activeTrendScore(trend: string | null, expiresAt: Date | null): number {
  if (!trend) return 0;
  if (expiresAt && expiresAt.getTime() <= Date.now()) return 0;
  const u = trend.toUpperCase();
  if (u === "SURGING") return 2;
  if (u === "RISING" || u === "HOT") return 1;
  return 0;
}

const DOMAIN_SHORT: Record<string, string> = {
  "system-design": "System Design",
  "ai-system-design": "AI System Design",
  dsa: "DSA",
  "backend-engineering": "Backend",
  "frontend-engineering": "Frontend",
  "low-level-design": "LLD",
  databases: "Databases",
  "cloud-devops": "Cloud & DevOps",
  "data-engineering": "Data Engineering",
  "mobile-engineering": "Mobile",
  "behavioral-leadership": "Behavioral",
  react: "React",
  nextjs: "Next.js",
  angular: "Angular",
  vue: "Vue",
  nodejs: "Node.js",
  java: "Java",
  python: "Python",
  go: "Go",
  php: "PHP",
  csharp: "C#",
  javascript: "JavaScript",
  typescript: "TypeScript",
};

function labelForDomain(slug: string): string {
  return DOMAIN_SHORT[slug] ?? slug;
}

/**
 * Selects eligible topics for one domain in strict curriculum order:
 *   section.order -> category.order -> topic.sortOrder ASC
 */
function selectEligibleForDomain(
  domainSlug: string,
  domainTopics: SchedulerTopic[],
  experience: string,
  targetRole: string,
): SchedulerTopic[] {
  const ordered = domainTopics
    .slice()
    .sort(
      (a, b) =>
        a.sectionOrder - b.sectionOrder ||
        a.categoryOrder - b.categoryOrder ||
        a.sortOrder - b.sortOrder ||
        a.slug.localeCompare(b.slug),
    );
  const { years, isFresher } = yearsFromExperience(experience);
  const isEntry = !isFresher && years < 2;
  const isMid = !isFresher && years >= 2 && years < 5;
  const isAiRole = /\b(ai|ml|machine learning|genai|llm)\b/i.test(targetRole || "");
  const restrictAiToBeginner = domainSlug === "ai-system-design" && isFresher && !isAiRole;
  const hasP0 = ordered.some((t) => t.priority === "P0");

  if (restrictAiToBeginner) {
    return ordered.filter((t) => t.priority === "P0" && t.difficulty === "BEGINNER");
  }
  if (isFresher) {
    return ordered.filter(
      (t) =>
        t.priority === "P0" ||
        (!hasP0 && t.difficulty === "BEGINNER") ||
        (domainSlug === "system-design" && t.difficulty === "BEGINNER"),
    );
  }
  if (isEntry) {
    const intP1 = ordered
      .filter((t) => t.priority === "P1" && t.difficulty === "INTERMEDIATE")
      .sort(
        (a, b) =>
          activeTrendScore(b.trend, b.trendExpiresAt) - activeTrendScore(a.trend, a.trendExpiresAt) ||
          (b.frequency ?? 0) - (a.frequency ?? 0) ||
          a.sortOrder - b.sortOrder,
      );
    const takeCount = Math.max(intP1.length ? 1 : 0, Math.ceil(intP1.length * 0.4));
    const entryPick = new Set(intP1.slice(0, takeCount).map((t) => t.slug));
    return ordered.filter(
      (t) =>
        t.priority === "P0" ||
        entryPick.has(t.slug) ||
        (!hasP0 && t.difficulty === "BEGINNER") ||
        (domainSlug === "system-design" && t.difficulty === "BEGINNER"),
    );
  }
  if (isMid) {
    return ordered.filter((t) => t.priority === "P0" || t.priority === "P1");
  }
  return ordered; // Senior / Staff / Architect unlock P0 + P1 + P2
}

export function buildDeterministicWeeklyPlan({
  domainWeights,
  topics,
  liveSlugs,
  timelineWeeks,
  weeklyGoalHours,
  experience,
  targetRole,
}: {
  domainWeights: Record<string, number>;
  topics: SchedulerTopic[];
  liveSlugs: Set<string>;
  timelineWeeks: number;
  weeklyGoalHours: number;
  experience: string;
  targetRole: string;
}): ScheduledWeekMilestone[] {
  const weeksCount = Math.max(1, Math.min(26, Math.round(timelineWeeks || 4)));
  const activeDomains = Object.entries(domainWeights)
    .filter(([, w]) => Number(w) > 0)
    .sort((a, b) => Number(b[1]) - Number(a[1]));

  if (!activeDomains.length) return [];

  const weightSum = activeDomains.reduce((s, [, w]) => s + Number(w), 0) || 1;
  const shareByDomain = new Map<string, number>(
    activeDomains.map(([slug, w]) => [slug, Number(w) / weightSum]),
  );

  // Group strictly by active domainWeights slugs (zero orphan domains!).
  const topicsByDomain = new Map<string, SchedulerTopic[]>();
  for (const t of topics) {
    if (!shareByDomain.has(t.domainSlug)) continue;
    const arr = topicsByDomain.get(t.domainSlug) ?? [];
    arr.push(t);
    topicsByDomain.set(t.domainSlug, arr);
  }

  // Per-domain ordered queues honoring YOE + strict sort_order.
  const queues = activeDomains
    .map(([domainSlug]) => ({
      domainSlug,
      share: shareByDomain.get(domainSlug) ?? 0.05,
      left: selectEligibleForDomain(domainSlug, topicsByDomain.get(domainSlug) ?? [], experience, targetRole),
      usedMin: 0,
    }))
    .filter((q) => q.left.length > 0);

  if (!queues.length) return [];

  const totalEligible = queues.reduce((s, q) => s + q.left.length, 0);
  const studyDaysPerWeek = 6; // 6 study days + 1 Revision Day (Day 7)
  const totalStudyDays = weeksCount * studyDaysPerWeek;
  const targetTopicsPerDay = Math.max(
    1,
    Math.min(6, Math.ceil(totalEligible / Math.max(1, totalStudyDays))),
  );
  const targetMinutesPerDay = Math.max(
    30,
    Math.round((Math.max(4, weeklyGoalHours || 8) * 60) / studyDaysPerWeek),
  );

  // Interleaved picker: area furthest behind its target share goes next.
  const pickNext = (): SchedulerTopic | null => {
    const open = queues.filter((q) => q.left.length > 0);
    if (!open.length) return null;
    open.sort((a, b) => a.usedMin / Math.max(a.share, 0.01) - b.usedMin / Math.max(b.share, 0.01));
    const chosen = open[0];
    const t = chosen.left.shift()!;
    chosen.usedMin += Math.max(10, t.durationMin || 15);
    return t;
  };

  // Build Week 1..N (6 balanced study days + Day 7 Revision Day).
  const milestones: ScheduledWeekMilestone[] = [];
  for (let wi = 0; wi < weeksCount; wi++) {
    const weekStartDay = wi * 7 + 1;
    const weekTopics: SchedulerTopic[] = [];
    const dailySchedule: ScheduledDay[] = [];

    for (let di = 0; di < studyDaysPerWeek; di++) {
      const dayTopics: SchedulerTopic[] = [];
      let used = 0;
      while (dayTopics.length < targetTopicsPerDay && (used < targetMinutesPerDay || dayTopics.length === 0)) {
        const next = pickNext();
        if (!next) break;
        dayTopics.push(next);
        used += Math.max(10, next.durationMin || 15);
      }
      const topicSlugs = dayTopics.map((t) => t.slug);
      weekTopics.push(...dayTopics);
      dailySchedule.push({
        dayNumber: weekStartDay + di,
        dayOfWeek: di + 1,
        label: `Day ${weekStartDay + di}`,
        targetMinutes: used || targetMinutesPerDay,
        focus: dayTopics.length
          ? [...new Set(dayTopics.map((t) => labelForDomain(t.domainSlug)))].slice(0, 3).join(" · ")
          : "Revision & recap weak areas",
        reserve: false,
        topicSlugs,
        liveTopicSlugs: topicSlugs.filter((s) => liveSlugs.has(s)),
        inProgressTopicSlugs: topicSlugs.filter((s) => !liveSlugs.has(s)),
      });
    }

    // Day 7 of every week is ALWAYS a Revision Day.
    dailySchedule.push({
      dayNumber: weekStartDay + 6,
      dayOfWeek: 7,
      label: `Day ${weekStartDay + 6}`,
      targetMinutes: Math.min(60, targetMinutesPerDay),
      focus: "Revision & recap weak areas",
      reserve: true,
      topicSlugs: [],
      liveTopicSlugs: [],
      inProgressTopicSlugs: [],
    });

    // Compute clear domain share breakdown + trending count for "Why this week?".
    const minByDomain = new Map<string, number>();
    let trendingCount = 0;
    for (const t of weekTopics) {
      minByDomain.set(t.domainSlug, (minByDomain.get(t.domainSlug) ?? 0) + Math.max(10, t.durationMin || 15));
      if (activeTrendScore(t.trend, t.trendExpiresAt) > 0) trendingCount++;
    }
    const topDomains = [...minByDomain.entries()].sort((a, b) => b[1] - a[1]);
    const focusDomain = topDomains[0]?.[0] ?? activeDomains[0][0];
    const totalWeekMin = weekTopics.reduce((s, t) => s + Math.max(10, t.durationMin || 15), 0);

    const shareSummary = topDomains
      .slice(0, 3)
      .map(([slug, min]) => `${labelForDomain(slug)} ${Math.round((min / Math.max(1, totalWeekMin)) * 100)}%`)
      .join(" · ");
    const whyThisWeek = weekTopics.length
      ? `${shareSummary}${trendingCount > 0 ? ` · ${trendingCount} trending 2026 topic${trendingCount === 1 ? "" : "s"}` : ""}`
      : "Weekly buffer & revision across weak areas";

    const titleDomains = topDomains.slice(0, 2).map(([slug]) => labelForDomain(slug));
    const title =
      weekTopics.length === 0
        ? "Revision & Mock Readiness"
        : wi === 0
          ? `Foundations: ${titleDomains.join(" & ")}`
          : wi === weeksCount - 1
            ? `Final Stretch: ${titleDomains.join(" & ")}`
            : `${titleDomains.join(" & ")} Progression`;

    const goals = topDomains.slice(0, 3).map(([slug]) => {
      const count = weekTopics.filter((t) => t.domainSlug === slug).length;
      return `Complete ${count} ${labelForDomain(slug)} topic${count === 1 ? "" : "s"} in sequence`;
    });
    if (trendingCount > 0) {
      goals.push(`Cover ${trendingCount} high-demand 2026 trending topic${trendingCount === 1 ? "" : "s"}`);
    }

    milestones.push({
      weekNumber: wi + 1,
      title,
      focusDomain,
      targetHours: Math.max(1, Number((totalWeekMin / 60).toFixed(1))),
      goals,
      recommendedTopics: weekTopics.map((t) => t.slug),
      trendingCount,
      whyThisWeek,
      dailySchedule,
    });
  }

  return milestones;
}
