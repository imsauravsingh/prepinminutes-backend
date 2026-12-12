/**
 * The plan a candidate gets without AI: when AI is switched off, or when the AI call fails.
 * It walks through the System Design lessons of MVP 1 and keeps the last week for revision.
 */

export interface WeeklyMilestone {
  weekNumber: number;
  title: string;
  focusDomain: string;
  targetHours: number;
  goals: string[];
  recommendedTopics: string[];
}

export const DEFAULT_DOMAIN_WEIGHTS: Record<string, number> = {
  "system-design": 0.35,
  coding: 0.35,
  behavioral: 0.15,
  cloud: 0.15,
};

const THEMES = [
  {
    title: "Networking basics",
    goal: "Explain how a request travels from the browser to the server",
    topics: ["client-server-request-lifecycle", "dns-domain-resolution", "http-https-tls"],
  },
  {
    title: "Scaling and reliability",
    goal: "Choose how to scale a system and remove single points of failure",
    topics: ["horizontal-vs-vertical-scaling", "load-balancers-traffic", "spof-redundancy"],
  },
  {
    title: "Data and storage",
    goal: "Pick the right database and explain why",
    topics: ["sql-vs-nosql-modeling", "database-indexing-optimization", "acid-transactions-consistency"],
  },
  {
    title: "Caching and traffic control",
    goal: "Keep a system fast under heavy traffic",
    topics: ["caching-fundamentals", "cdn-edge-caching", "rate-limiting-admission-control"],
  },
  {
    title: "Async work and services",
    goal: "Split work between services and handle their failures",
    topics: ["message-queues-async-processing", "event-driven-pub-sub", "circuit-breaker-bulkhead"],
  },
  {
    title: "Full system designs",
    goal: "Design a complete system from the requirements to the trade-offs",
    topics: ["requirements-engineering", "consistent-hashing", "url-shortener"],
  },
];

export function buildDefaultPlan(timelineWeeks: number, weeklyGoalHours: number) {
  const weeks = Math.max(1, Math.round(timelineWeeks) || 1);
  const studyWeeks = Math.max(1, weeks - 1);

  const weeklyMilestones: WeeklyMilestone[] = Array.from({ length: studyWeeks }, (_, i) => {
    const from = Math.floor((i * THEMES.length) / studyWeeks);
    const to = Math.max(from + 1, Math.floor(((i + 1) * THEMES.length) / studyWeeks));
    const themes = THEMES.slice(from, to);
    return {
      weekNumber: i + 1,
      title: themes.length > 2 ? "System Design essentials" : themes.map((t) => t.title).join(" + "),
      focusDomain: "system-design",
      targetHours: weeklyGoalHours,
      goals: themes.map((t) => t.goal),
      recommendedTopics: themes.flatMap((t) => t.topics),
    };
  });

  if (weeks > 1) {
    weeklyMilestones.push({
      weekNumber: weeks,
      title: "Revise and close the gaps",
      focusDomain: "system-design",
      targetHours: weeklyGoalHours,
      goals: ["Finish the must-do topics that are left", "Go through the recap of each finished lesson again"],
      recommendedTopics: [],
    });
  }

  return { domainWeights: DEFAULT_DOMAIN_WEIGHTS, weeklyMilestones };
}
