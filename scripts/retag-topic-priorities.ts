/**
 * Retags curriculum_topics (priority, difficulty, frequency, weight, trend) across all 23 domains.
 *
 * SAFETY:
 *   - Default mode is --dry-run (ZERO database writes).
 *   - --apply HARD-ABORTS if target host is not localhost / 127.0.0.1 unless --allow-remote is passed.
 *   - --apply writes a full rollback JSON snapshot to tmp/retag-backup-<ts>.json before running one transaction.
 *
 * Usage:
 *   LOCAL_DATABASE_URL="postgresql://postgres:admin@localhost:5432/prepinminutes" \
 *     npx tsx scripts/retag-topic-priorities.ts --dry-run
 */
import "dotenv/config";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";

import { CANONICAL_COMPANY_TOPICS } from "./seed-data/companies/company-topics";
import { PILLAR_1_TOPICS as SD_P1 } from "./seed-data/system-design/pillar-1-fundamentals";
import { PILLAR_2_TOPICS as SD_P2 } from "./seed-data/system-design/pillar-2-components";
import { PILLAR_3_TOPICS as SD_P3 } from "./seed-data/system-design/pillar-3-case-studies";
import { PILLAR_1_PRINCIPLES as AI_P1 } from "./seed-data/ai-system-design/pillar-1-principles";
import { PILLAR_2_COMPONENTS as AI_P2 } from "./seed-data/ai-system-design/pillar-2-components";
import { PILLAR_3_CASE_STUDIES as AI_P3 } from "./seed-data/ai-system-design/pillar-3-case-studies";
import { LLD_PILLAR_1_PRINCIPLES as LLD_P1 } from "./seed-data/low-level-design/pillar-1-principles";
import { LLD_PILLAR_2_COMPONENTS as LLD_P2 } from "./seed-data/low-level-design/pillar-2-patterns-components";
import { LLD_PILLAR_3_CASE_STUDIES as LLD_P3 } from "./seed-data/low-level-design/pillar-3-case-studies";
import { DSA_TOPICS } from "./seed-data/dsa/topics";
import { BACKEND_TOPICS } from "./seed-data/backend-engineering/topics";
import { FRONTEND_TOPICS } from "./seed-data/frontend-engineering/topics";
import { CLOUD_DEVOPS_TOPICS } from "./seed-data/cloud-devops/topics";
import { BEHAVIORAL_LEADERSHIP_TOPICS } from "./seed-data/behavioral-leadership/topics";
import { DATA_ENGINEERING_TOPICS } from "./seed-data/data-engineering/topics";
import { MOBILE_ENGINEERING_TOPICS } from "./seed-data/mobile-engineering/topics";
import { CURATED_GAP_CANDIDATES, type ProposedAddition } from "./lib/proposed-gaps";

type Priority = "P0" | "P1" | "P2";
type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
type Trend = "SURGING" | "RISING" | "STABLE" | "FALLING";

const PRIORITY_RANK: Record<Priority, number> = { P0: 0, P1: 1, P2: 2 };
const DIFF_RANK: Record<Difficulty, number> = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2, EXPERT: 3 };
const RANK_TO_DIFF: Difficulty[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "EXPERT"];

/** Mirrored from frontend src/lib/menuLabels.ts so hidden topics never eat P0 quota. */
const MENU_HIDDEN = new Set([
  "tradeoffs-technology-selection",
  "api-communication-fundamentals",
  "data-serialization-schema",
  "pastebin-service",
  "email-campaign-system",
  "massive-live-event-chat",
  "ota-firmware-update-platform",
]);

/** Clean, centralized per-domain tuning map (zero scattered special-case ifs). */
const DOMAIN_OVERRIDES: Record<
  string,
  {
    pinP0?: string[];
    pinP1?: string[];
    pinP2?: string[];
    forceBeginner?: string[];
  }
> = {
  "system-design": {
    pinP0: [
      "intro-system-design",
      "requirements-engineering",
      "client-server-request-lifecycle",
      "dns-domain-resolution",
      "http-https-tls",
      "networking-protocols",
      "sync-vs-async-communication",
      "latency-vs-throughput",
      "spof-redundancy",
      "horizontal-vs-vertical-scaling",
      "load-balancers-traffic",
      "stateful-vs-stateless",
      "caching-fundamentals",
      "sql-vs-nosql-modeling",
      "url-shortener",
    ],
    pinP1: [
      "back-of-envelope-estimation",
      "availability-reliability-durability",
      "design-interview-approach",
      "social-news-feed",
      "ecommerce-platform",
      "realtime-chat-messaging",
      "ride-sharing-dispatch",
      "payment-gateway-ledger",
      "distributed-key-value-store",
    ],
  },
  "mobile-engineering": {
    forceBeginner: [
      "mobile-architecture-patterns",
      "mobile-event-bus-reducers",
      "mobile-sqlite-engine-migrations",
      "mobile-http3-quic-grpc",
      "mobile-image-pipelines-caching",
    ],
    pinP1: [
      "mobile-offline-first-crdts",
    ],
  },
};

const TOP_6 = [
  "system-design",
  "databases",
  "dsa",
  "backend-engineering",
  "frontend-engineering",
  "mobile-engineering",
];

interface SeedSignal {
  slug: string;
  pillar: "principles" | "components" | "case-studies" | null;
  frequency: number | null;
  weight: number | null;
  trend: Trend | null;
  legacyPriority: Priority;
  prerequisites: string[];
  foundedOn: string[];
}

function normPriority(p: string | null | undefined): Priority {
  if (p === "P0") return "P0";
  if (p === "P1") return "P1";
  // Explicitly map legacy P3 (and P2 / unknown) to P2 so nothing silently falls back to P0.
  return "P2";
}

function normDifficulty(d: string | null | undefined): Difficulty {
  if (d === "BEGINNER" || d === "INTERMEDIATE" || d === "ADVANCED" || d === "EXPERT") return d;
  return "INTERMEDIATE";
}

function buildSeedSignalMap() {
  const map = new Map<string, SeedSignal>();
  const allSeeds: Array<{
    slug?: string;
    pillar?: string;
    frequency?: number;
    weight?: number;
    trend?: string;
    priority?: string;
    prerequisites?: string[];
    foundedOn?: string[];
  }> = [
    ...SD_P1, ...SD_P2, ...SD_P3,
    ...AI_P1, ...AI_P2, ...AI_P3,
    ...LLD_P1, ...LLD_P2, ...LLD_P3,
    ...DSA_TOPICS,
    ...BACKEND_TOPICS,
    ...FRONTEND_TOPICS,
    ...CLOUD_DEVOPS_TOPICS,
    ...BEHAVIORAL_LEADERSHIP_TOPICS,
    ...DATA_ENGINEERING_TOPICS,
    ...MOBILE_ENGINEERING_TOPICS,
  ];
  for (const t of allSeeds) {
    if (!t?.slug) continue;
    const tr = t.trend === "SURGING" || t.trend === "RISING" || t.trend === "STABLE" || t.trend === "FALLING" ? t.trend : null;
    const pillar =
      t.pillar === "principles" || t.pillar === "components" || t.pillar === "case-studies" ? t.pillar : null;
    map.set(t.slug, {
      slug: t.slug,
      pillar,
      frequency: typeof t.frequency === "number" ? Math.max(0, Math.min(1, t.frequency)) : null,
      weight: typeof t.weight === "number" ? Math.max(0, Math.min(1, t.weight)) : null,
      trend: tr,
      legacyPriority: normPriority(t.priority),
      prerequisites: Array.isArray(t.prerequisites) ? t.prerequisites : [],
      foundedOn: Array.isArray(t.foundedOn) ? t.foundedOn : [],
    });
  }
  return map;
}

function buildCompanySignalMap() {
  const map = new Map<string, { maxFreq: number; maxWeight: number; count: number }>();
  for (const row of CANONICAL_COMPANY_TOPICS) {
    const prev = map.get(row.topicSlug) ?? { maxFreq: 0, maxWeight: 0, count: 0 };
    map.set(row.topicSlug, {
      maxFreq: Math.max(prev.maxFreq, (row.frequencyScore ?? 0) / 100),
      maxWeight: Math.max(prev.maxWeight, (row.weight ?? 0) / 100),
      count: prev.count + 1,
    });
  }
  return map;
}

interface DbTopic {
  id: string;
  domainSlug: string;
  domainName: string;
  categorySlug: string;
  categoryName: string;
  sectionSlug: string | null;
  sectionName: string | null;
  sectionOrder: number;
  categoryOrder: number;
  sortOrder: number;
  slug: string;
  title: string;
  priority: Priority;
  difficulty: Difficulty;
  durationMin: number;
}

interface ProposedTopic extends DbTopic {
  newPriority: Priority;
  newDifficulty: Difficulty;
  newSortOrder: number;
  stage: 1 | 2 | 3 | 4 | 5;
  frequency: number | null;
  weight: number | null;
  trend: Trend | null;
  score: number;
  hidden: boolean;
  reasons: string[];
}

/**
 * Classifies each topic into the 5-stage canonical learning sequence:
 *   1. Foundations & Mental Models
 *   2. Core Scaling & Building Blocks
 *   3. Production Patterns & Resilience
 *   4. Distributed Systems & Internals
 *   5. Applied Case Studies / Practice
 */
const STAGE_OVERRIDES: Record<string, 1 | 2 | 3 | 4 | 5> = {
  "html-semantic-layout-engines": 1,
  "data-python-data-engineering-processing": 1,
  "data-kafka-storage-commit-log": 2,
};

function classifyStage(t: ProposedTopic, seed?: SeedSignal): 1 | 2 | 3 | 4 | 5 {
  const slug = t.slug.toLowerCase();
  const cat = t.categoryName.toLowerCase();
  const sec = (t.sectionSlug ?? "").toLowerCase();
  if (STAGE_OVERRIDES[slug]) return STAGE_OVERRIDES[slug];

  // Stage 5: Applied case studies & practice designs always come last.
  // Restrict durationMin >= 45 check to system-design so 45-min Backend/Mobile fundamentals stay in S1/S2.
  if (
    seed?.pillar === "case-studies" ||
    sec === "practice" ||
    /warm-up|interview practice|advanced challenge|case stud/i.test(cat) ||
    slug.startsWith("design-") ||
    (t.domainSlug === "system-design" && t.durationMin >= 45)
  ) {
    return 5;
  }

  // Stage 1: Foundations & mental models always come first.
  // Keep system-design scaling-basics (horizontal-vs-vertical-scaling -> stateful-vs-stateless -> load-balancers-traffic)
  // inside Stage 1 Fundamentals per owner decision, and big-o-and-complexity in Stage 1 for DSA.
  if (
    slug === "intro-system-design" ||
    slug === "big-o-and-complexity" ||
    slug.startsWith("introduction-to-") ||
    /getting-started|networking-basics|performance-basics/.test(t.categorySlug) ||
    (t.domainSlug === "system-design" && t.categorySlug === "scaling-basics") ||
    /foundation|getting started|basics/.test(cat) && t.newDifficulty === "BEGINNER" &&
      !/scaling|load-balanc|caching|cdn|sql-vs-nosql|indexing|sharding|replication/.test(slug)
  ) {
    return 1;
  }

  // Stage 2: Core scaling & building blocks.
  if (
    /scaling-basics|data-basics|data-storage|caching-distribution|apis-communication/.test(t.categorySlug) ||
    /horizontal-vs-vertical|load-balancer|stateful-vs-stateless|caching-fundamental|cdn-edge|sql-vs-nosql|database-indexing|api-gateway|acid-transaction/.test(slug)
  ) {
    return 2;
  }

  // Stage 4: Distributed systems, internals & staff-level topics.
  if (
    /distributed-data|special-data-structures|messaging-pipelines|coordination-consensus|infrastructure-scale|security-deep-dive|global-scale/.test(t.categorySlug) ||
    t.newDifficulty === "EXPERT" ||
    sec === "advanced" ||
    /consensus|raft|paxos|byzantine|gossip|sharding|cap-pacelc|lsm-tree|consistent-hashing|quorum|bloom|kafka|multi-region|disaster-recovery|internal|engine|gc-|jvm-internal|kernel/.test(slug)
  ) {
    return 4;
  }

  // Stage 3: Production patterns, APIs & resilience (default middle tier).
  if (
    /architecture-styles|traffic-resilience|security-basics|operations|metrics-tradeoffs/.test(t.categorySlug) ||
    sec === "intermediate"
  ) {
    return 3;
  }

  // Fallback for non-sectioned domains: map cleanly from difficulty.
  if (t.newDifficulty === "BEGINNER") return 1;
  if (t.newDifficulty === "INTERMEDIATE") return 2;
  if (t.newDifficulty === "ADVANCED") return 4;
  return 5;
}

/** Deterministic Kahn's topological sort tie-broken by stage -> difficulty -> priority -> existing sortOrder -> slug. */
function computeDomainSortOrder(
  list: ProposedTopic[],
  seedMap: Map<string, SeedSignal>,
): { ordered: ProposedTopic[]; prereqInversions: string[] } {
  const bySlug = new Map(list.map((t) => [t.slug, t]));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, Set<string>>();
  const intraEdges: Array<{ pre: string; dep: string }> = [];

  for (const t of list) {
    inDegree.set(t.slug, 0);
    adj.set(t.slug, new Set());
    t.stage = classifyStage(t, seedMap.get(t.slug));
  }

  // Only enforce prereq edge A -> B when both are inside the domain AND A's stage <= B's stage
  // (avoids letting an inverted legacy seed edge drag Stage 4 CRDTs before Stage 2 SQLite).
  const prereqInversions: string[] = [];
  for (const dep of list) {
    const seed = seedMap.get(dep.slug);
    const deps = [...(seed?.prerequisites ?? []), ...(seed?.foundedOn ?? [])];
    for (const preSlug of deps) {
      if (preSlug === dep.slug) continue;
      const pre = bySlug.get(preSlug);
      if (!pre) continue;
      if (pre.stage > dep.stage) {
        prereqInversions.push(`skipped inverted edge ${pre.slug} (S${pre.stage}) -> ${dep.slug} (S${dep.stage})`);
        continue;
      }
      if (!adj.get(pre.slug)!.has(dep.slug)) {
        adj.get(pre.slug)!.add(dep.slug);
        inDegree.set(dep.slug, (inDegree.get(dep.slug) ?? 0) + 1);
        intraEdges.push({ pre: pre.slug, dep: dep.slug });
      }
    }
  }

  const compare = (a: ProposedTopic, b: ProposedTopic) => {
    // Always keep intro-system-design #1 in system-design.
    if (a.slug === "intro-system-design") return -1;
    if (b.slug === "intro-system-design") return 1;
    // Always keep big-o-and-complexity #1 in dsa.
    if (a.domainSlug === "dsa" && b.domainSlug === "dsa") {
      if (a.slug === "big-o-and-complexity") return -1;
      if (b.slug === "big-o-and-complexity") return 1;
    }
    // Preserve exact Fundamentals textbook order in system-design Stage 1
    // (keeps horizontal-vs-vertical-scaling -> stateful-vs-stateless -> load-balancers-traffic adjacent).
    if (a.domainSlug === "system-design" && b.domainSlug === "system-design" && a.stage === 1 && b.stage === 1) {
      return (
        a.sectionOrder - b.sectionOrder ||
        a.categoryOrder - b.categoryOrder ||
        a.sortOrder - b.sortOrder ||
        a.slug.localeCompare(b.slug)
      );
    }
    // Keep design-interview-approach at the start of Stage 5.
    if (a.stage === 5 && b.stage === 5) {
      if (a.slug === "design-interview-approach") return -1;
      if (b.slug === "design-interview-approach") return 1;
    }
    return (
      a.stage - b.stage ||
      DIFF_RANK[a.newDifficulty] - DIFF_RANK[b.newDifficulty] ||
      PRIORITY_RANK[a.newPriority] - PRIORITY_RANK[b.newPriority] ||
      a.categoryOrder - b.categoryOrder ||
      a.sortOrder - b.sortOrder ||
      a.slug.localeCompare(b.slug)
    );
  };

  const remaining = new Set(list.map((t) => t.slug));
  const ready: ProposedTopic[] = list.filter((t) => (inDegree.get(t.slug) ?? 0) === 0).sort(compare);
  const ordered: ProposedTopic[] = [];

  while (remaining.size > 0) {
    let pick = ready.shift();
    if (!pick) {
      // Cycle fallback: pick lowest-stage, easiest remaining topic.
      pick = [...remaining].map((sl) => bySlug.get(sl)!).sort(compare)[0];
    }
    if (!remaining.has(pick.slug)) continue;
    remaining.delete(pick.slug);
    ordered.push(pick);
    for (const nextSlug of adj.get(pick.slug) ?? []) {
      const nextDeg = (inDegree.get(nextSlug) ?? 1) - 1;
      inDegree.set(nextSlug, nextDeg);
      if (nextDeg === 0 && remaining.has(nextSlug)) {
        ready.push(bySlug.get(nextSlug)!);
        ready.sort(compare);
      }
    }
  }

  // Assign sequential sortOrder (1..N) across the domain.
  ordered.forEach((t, i) => {
    t.newSortOrder = i + 1;
  });

  // Verify no active enforced intra-domain edge ended up inverted.
  for (const e of intraEdges) {
    const pre = bySlug.get(e.pre)!;
    const dep = bySlug.get(e.dep)!;
    if (dep.newSortOrder < pre.newSortOrder) {
      prereqInversions.push(`order inversion ${dep.slug} (#${dep.newSortOrder}) < prereq ${pre.slug} (#${pre.newSortOrder})`);
    }
  }

  return { ordered, prereqInversions };
}

function sectionBoost(sectionSlug: string | null, categoryName: string): number {
  const s = (sectionSlug ?? "").toLowerCase();
  const c = categoryName.toLowerCase();
  if (/fundamental|foundation|getting-started|core-basis|intro/.test(s) || /foundation|getting started|basics|core/.test(c)) {
    return 0.40;
  }
  if (/intermediate|component|pattern|api|data|scaling/.test(s)) return 0.16;
  if (/practice|interview|warm-up/.test(s) && /easy|warm/.test(c)) return 0.14;
  if (/advanced|expert|internals|production|global|hard/.test(s) || /hard|internal|consensus|byzantine/.test(c)) {
    return -0.22;
  }
  return 0.05;
}

function isFoundationalKeyword(slug: string, title: string): boolean {
  return /(intro|overview|fundamental|basic|concept|getting-started|dns|http|client-server|sql-vs-nosql|big-o|closure|event-loop|join|index|acid|oop|lifecycle|architecture-pattern|state|hook|routing|flexbox|grid|async|promise|goroutine|thread|container|docker|git|star-method)/i.test(
    `${slug} ${title}`,
  );
}

async function main() {
  const apply = process.argv.includes("--apply");
  const domainIdx = process.argv.indexOf("--domain");
  const onlyDomain = domainIdx > 0 ? process.argv[domainIdx + 1]?.trim() || null : null;
  const url = process.env.LOCAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("LOCAL_DATABASE_URL (or DATABASE_URL) is not set");
  const host = new URL(url).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  if (apply && !isLocal && !process.argv.includes("--allow-remote")) {
    throw new Error(`SAFETY ABORT: Target host "${host}" is NOT local Postgres! Pass LOCAL_DATABASE_URL pointing to localhost:5432.`);
  }

  console.log(`Target host: ${host} · mode: ${apply ? "APPLY" : "DRY-RUN (zero DB writes)"}${onlyDomain ? ` · domain: ${onlyDomain}` : " · all domains"}`);

  const seedMap = buildSeedSignalMap();
  const companyMap = buildCompanySignalMap();

  const pool = new Pool({ connectionString: url });
  try {
    const { rows } = await pool.query<DbTopic>(`
      SELECT
        t.id,
        d.slug AS "domainSlug",
        d.name AS "domainName",
        c.slug AS "categorySlug",
        c.name AS "categoryName",
        s.slug AS "sectionSlug",
        s.name AS "sectionName",
        COALESCE(s."order", 99)::int AS "sectionOrder",
        COALESCE(c."order", 99)::int AS "categoryOrder",
        COALESCE(t.sort_order, 0)::int AS "sortOrder",
        t.slug,
        t.title,
        t.priority,
        t.difficulty,
        t.duration_min AS "durationMin"
      FROM curriculum_topics t
      JOIN curriculum_domains d ON d.id = t.domain_id
      JOIN curriculum_categories c ON c.id = t.category_id
      LEFT JOIN curriculum_sections s ON s.id = c.section_id
      WHERE c.slug <> 'hidden-topics'${onlyDomain ? ` AND d.slug = '${onlyDomain.replace(/[^a-z0-9-]/gi, "")}'` : ""}
      ORDER BY d.slug, COALESCE(s."order", 99), c."order", t.sort_order, t.slug
    `);

    // Build reverse prerequisite fan-out count across the catalog.
    const prereqCount = new Map<string, number>();
    const prereqEdges: Array<{ prereq: string; dependent: string }> = [];
    for (const sig of seedMap.values()) {
      for (const pre of sig.prerequisites) {
        prereqCount.set(pre, (prereqCount.get(pre) ?? 0) + 1);
        prereqEdges.push({ prereq: pre, dependent: sig.slug });
      }
    }

    // Group topics by domain.
    const byDomain = new Map<string, DbTopic[]>();
    for (const r of rows) {
      const normalized: DbTopic = {
        ...r,
        priority: normPriority(r.priority),
        difficulty: normDifficulty(r.difficulty),
      };
      const list = byDomain.get(r.domainSlug) ?? [];
      list.push(normalized);
      byDomain.set(r.domainSlug, list);
    }

    const [{ rows: totalDomainRows }, { rows: totalTopicRows }] = await Promise.all([
      pool.query<{ cnt: number }>(`SELECT COUNT(*)::int AS cnt FROM curriculum_domains`),
      pool.query<{ cnt: number }>(`
        SELECT COUNT(*)::int AS cnt
        FROM curriculum_topics t
        JOIN curriculum_categories c ON c.id = t.category_id
        WHERE c.slug <> 'hidden-topics'
      `),
    ]);
    const totalDbDomains = totalDomainRows[0].cnt;
    const totalDbTopics = totalTopicRows[0].cnt;

    const allProposed: ProposedTopic[] = [];
    const domainSummaries: Array<{
      slug: string;
      name: string;
      total: number;
      visible: number;
      hasSeedSignals: boolean;
      before: { P0: number; P1: number; P2: number; BEG: number; INT: number; ADV: number; EXP: number };
      after: { P0: number; P1: number; P2: number; BEG: number; INT: number; ADV: number; EXP: number };
      afterPct: { P0: number; P1: number; P2: number };
      changedCount: number;
      flags: string[];
      sequenceFlags: string[];
      sortChangedCount: number;
      sequencePreview: Array<{ order: number; oldOrder: number; stage: number; slug: string; priority: Priority; difficulty: Difficulty; hidden: boolean }>;
      orderedTopics: Array<{
        order: number;
        oldOrder: number;
        stage: 1 | 2 | 3 | 4 | 5;
        slug: string;
        title: string;
        categorySlug: string;
        categoryName: string;
        priority: Priority;
        oldPriority: Priority;
        difficulty: Difficulty;
        oldDifficulty: Difficulty;
        durationMin: number;
        trend: Trend | null;
        frequency: number | null;
        weight: number | null;
        hidden: boolean;
      }>;
      samples: Array<{ slug: string; from: string; to: string; reasons: string[] }>;
    }> = [];

    for (const [domainSlug, topics] of byDomain.entries()) {
      const overrides = DOMAIN_OVERRIDES[domainSlug] ?? {};
      const pinP0 = new Set(overrides.pinP0 ?? []);
      const pinP1 = new Set(overrides.pinP1 ?? []);
      const pinP2 = new Set(overrides.pinP2 ?? []);
      const forceBeg = new Set(overrides.forceBeginner ?? []);
      const hasSeedSignals = topics.some((t) => seedMap.get(t.slug)?.frequency != null);

      const proposed: ProposedTopic[] = topics.map((t, idx) => {
        const seed = seedMap.get(t.slug);
        const comp = companyMap.get(t.slug);
        const hidden = MENU_HIDDEN.has(t.slug);
        const reasons: string[] = [];

        let newDifficulty: Difficulty = t.difficulty;
        if (forceBeg.has(t.slug) && newDifficulty !== "BEGINNER") {
          newDifficulty = "BEGINNER";
          reasons.push("domain override -> BEGINNER");
        }

        // Composite evergreen score (works cleanly with or without seed frequency/weight).
        const sec = sectionBoost(t.sectionSlug, t.categoryName);
        const diffBoost =
          newDifficulty === "BEGINNER" ? 0.30 :
          newDifficulty === "INTERMEDIATE" ? 0.08 :
          newDifficulty === "ADVANCED" ? -0.18 : -0.45;
        const seedBoost = seed?.frequency != null ? (seed.frequency - 0.55) * 0.45 : 0;
        const compBoost = comp ? comp.maxFreq * 0.25 + Math.min(comp.count, 4) * 0.04 : 0;
        const prereqFan = Math.min(prereqCount.get(t.slug) ?? 0, 5) * 0.07;
        const kwBoost = isFoundationalKeyword(t.slug, t.title) ? 0.14 : 0;
        const orderBoost = topics.length > 1 ? (1 - idx / topics.length) * 0.14 : 0;

        const score = Number((sec + diffBoost + seedBoost + compBoost + prereqFan + kwBoost + orderBoost).toFixed(4));
        return {
          ...t,
          newPriority: t.priority,
          newDifficulty,
          newSortOrder: t.sortOrder,
          stage: 3 as 1 | 2 | 3 | 4 | 5,
          frequency: seed?.frequency ?? (comp ? Number(comp.maxFreq.toFixed(2)) : null),
          weight: seed?.weight ?? (comp ? Number(comp.maxWeight.toFixed(2)) : null),
          trend: seed?.trend ?? null,
          score,
          hidden,
          reasons,
        };
      });

      const visible = proposed.filter((t) => !t.hidden);

      // Ensure at least 4 BEGINNER topics per domain (skip if domain has fewer than 4 visible topics).
      let begCount = visible.filter((t) => t.newDifficulty === "BEGINNER").length;
      if (begCount < Math.min(4, visible.length)) {
        const candidates = visible
          .filter((t) => t.newDifficulty === "INTERMEDIATE")
          .sort((a, b) => b.score - a.score);
        for (const c of candidates) {
          if (begCount >= 4) break;
          c.newDifficulty = "BEGINNER";
          c.reasons.push("BEGINNER floor (min 4)");
          begCount++;
        }
      }

      // Quota targets over VISIBLE topics (hidden never consumes P0 quota).
      const targetP0 = Math.max(2, Math.min(Math.floor(visible.length * 0.22), Math.round(visible.length * 0.17)));
      const targetP2 = Math.max(1, Math.round(visible.length * 0.25));

      // Eligible for P0: never EXPERT, and avoid heavy 45-min ADVANCED case studies unless pinned.
      const canBeP0 = (t: ProposedTopic) => {
        if (pinP2.has(t.slug) || pinP1.has(t.slug)) return false;
        if (t.newDifficulty === "EXPERT") return false;
        if (t.newDifficulty === "ADVANCED" && t.durationMin >= 45 && !pinP0.has(t.slug)) return false;
        return true;
      };

      // Assign baseline P1 everywhere, then fill pins + top-scored P0 and bottom-scored P2.
      for (const t of proposed) {
        t.newPriority = t.hidden ? "P2" : "P1";
        if (t.hidden) t.reasons.push("MENU_HIDDEN -> P2");
      }

      const p0Selected = new Set<string>();
      for (const t of visible) {
        if (pinP0.has(t.slug) && t.newDifficulty !== "EXPERT") {
          t.newPriority = "P0";
          t.reasons.push("pinned P0");
          p0Selected.add(t.slug);
        }
      }

      const rankedForP0 = visible
        .filter((t) => !p0Selected.has(t.slug) && canBeP0(t))
        .sort((a, b) => b.score - a.score);
      for (const t of rankedForP0) {
        if (p0Selected.size >= targetP0) break;
        t.newPriority = "P0";
        t.reasons.push(`top evergreen score (${t.score})`);
        p0Selected.add(t.slug);
      }

      // Explicit P2 pins.
      const p2Selected = new Set<string>();
      for (const t of visible) {
        if (pinP2.has(t.slug) && !p0Selected.has(t.slug)) {
          t.newPriority = "P2";
          t.reasons.push("pinned P2");
          p2Selected.add(t.slug);
        }
      }

      // Bottom-scored visible non-P0, non-pinned-P1 topics become P2.
      const rankedForP2 = visible
        .filter((t) => !p0Selected.has(t.slug) && !p2Selected.has(t.slug) && !pinP1.has(t.slug))
        .sort((a, b) => a.score - b.score || DIFF_RANK[b.newDifficulty] - DIFF_RANK[a.newDifficulty]);
      for (const t of rankedForP2) {
        if (p2Selected.size >= targetP2) break;
        t.newPriority = "P2";
        t.reasons.push(`deep/advanced tail (${t.score})`);
        p2Selected.add(t.slug);
      }

      allProposed.push(...proposed);
    }

    // Prerequisite safety relaxation across the whole catalog:
    // prereq.priority <= dependent.priority (skip explicit pinP1/pinP2 overrides and EXPERT topics),
    // and never silently demote ADVANCED/EXPERT topics down to BEGINNER (log warning instead).
    const propBySlug = new Map(allProposed.map((t) => [t.slug, t]));
    let prereqFixes = 0;
    const prereqWarnings: string[] = [];
    for (let pass = 0; pass < 3; pass++) {
      for (const edge of prereqEdges) {
        const pre = propBySlug.get(edge.prereq);
        const dep = propBySlug.get(edge.dependent);
        if (!pre || !dep || pre.hidden || dep.hidden) continue;
        const preOvr = DOMAIN_OVERRIDES[pre.domainSlug] ?? {};
        const prePinnedNonP0 =
          (preOvr.pinP1 ?? []).includes(pre.slug) || (preOvr.pinP2 ?? []).includes(pre.slug);
        if (
          PRIORITY_RANK[pre.newPriority] > PRIORITY_RANK[dep.newPriority] &&
          !prePinnedNonP0 &&
          !(pre.newDifficulty === "EXPERT" && dep.newPriority === "P0")
        ) {
          pre.newPriority = dep.newPriority;
          pre.reasons.push(`prereq of ${dep.slug} -> ${dep.newPriority}`);
          prereqFixes++;
        }
        const preRank = DIFF_RANK[pre.newDifficulty];
        const depRank = DIFF_RANK[dep.newDifficulty];
        if (preRank > depRank) {
          // Never blindly collapse ADVANCED/EXPERT (rank >= 2) down to BEGINNER (rank 0).
          if (preRank >= 2 && depRank === 0) {
            const msg = `${pre.slug} (${pre.newDifficulty}) listed as prereq of ${dep.slug} (${dep.newDifficulty}) — skipped demotion`;
            if (!prereqWarnings.includes(msg)) prereqWarnings.push(msg);
          } else {
            pre.newDifficulty = RANK_TO_DIFF[depRank];
            pre.reasons.push(`prereq diff <= ${dep.slug}`);
            prereqFixes++;
          }
        }
      }
    }

    // Compute per-domain summaries & guardrail flags.
    const propByDomain = new Map<string, ProposedTopic[]>();
    for (const p of allProposed) {
      const l = propByDomain.get(p.domainSlug) ?? [];
      l.push(p);
      propByDomain.set(p.domainSlug, l);
    }

    const countStats = (list: Array<{ priority: Priority; difficulty: Difficulty }>) => ({
      P0: list.filter((x) => x.priority === "P0").length,
      P1: list.filter((x) => x.priority === "P1").length,
      P2: list.filter((x) => x.priority === "P2").length,
      BEG: list.filter((x) => x.difficulty === "BEGINNER").length,
      INT: list.filter((x) => x.difficulty === "INTERMEDIATE").length,
      ADV: list.filter((x) => x.difficulty === "ADVANCED").length,
      EXP: list.filter((x) => x.difficulty === "EXPERT").length,
    });

    for (const [domainSlug, list] of [...propByDomain.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const { ordered, prereqInversions } = computeDomainSortOrder(list, seedMap);
      const visible = ordered.filter((t) => !t.hidden);
      const before = countStats(ordered.map((t) => ({ priority: t.priority, difficulty: t.difficulty })));
      const after = countStats(visible.map((t) => ({ priority: t.newPriority, difficulty: t.newDifficulty })));
      const n = Math.max(1, visible.length);
      const afterPct = {
        P0: Math.round((after.P0 / n) * 100),
        P1: Math.round((after.P1 / n) * 100),
        P2: Math.round((after.P2 / n) * 100),
      };
      const flags: string[] = [];
      if (afterPct.P0 < 10) flags.push(`P0<10% (${afterPct.P0}%)`);
      if (afterPct.P0 > 22) flags.push(`P0>22% (${afterPct.P0}%)`);
      if (after.P2 === 0) flags.push("P2=0");
      if (after.BEG < 4) flags.push(`BEG<4 (${after.BEG})`);
      const expertP0 = visible.filter((t) => t.newPriority === "P0" && t.newDifficulty === "EXPERT");
      if (expertP0.length) flags.push(`EXPERT_IN_P0(${expertP0.length})`);

      // Sequence inversion checks.
      const sequenceFlags: string[] = [...prereqInversions];
      const maxFundOrder = Math.max(0, ...visible.filter((t) => t.stage <= 2).map((t) => t.newSortOrder));
      const earlyCase = visible.filter((t) => t.stage === 5 && maxFundOrder > 0 && t.newSortOrder < maxFundOrder);
      if (earlyCase.length) {
        sequenceFlags.push(`caseStudyBeforeFundamental(${earlyCase.map((t) => t.slug).slice(0, 3).join(",")})`);
      }
      // Check BEGINNER after EXPERT within the same category.
      const byCat = new Map<string, ProposedTopic[]>();
      for (const t of visible) {
        const arr = byCat.get(t.categorySlug) ?? [];
        arr.push(t);
        byCat.set(t.categorySlug, arr);
      }
      for (const [catSlug, catTopics] of byCat.entries()) {
        const sortedCat = catTopics.slice().sort((a, b) => a.newSortOrder - b.newSortOrder);
        const firstExp = sortedCat.findIndex((t) => t.newDifficulty === "EXPERT");
        if (firstExp >= 0) {
          const lateBeg = sortedCat.slice(firstExp + 1).find((t) => t.newDifficulty === "BEGINNER");
          if (lateBeg) sequenceFlags.push(`beginnerAfterExpert(${catSlug}:${lateBeg.slug})`);
        }
      }

      const changed = ordered.filter((t) => t.newPriority !== t.priority || t.newDifficulty !== t.difficulty);
      const sortChangedCount = ordered.filter((t) => t.newSortOrder !== t.sortOrder).length;
      domainSummaries.push({
        slug: domainSlug,
        name: ordered[0].domainName,
        total: ordered.length,
        visible: visible.length,
        hasSeedSignals: ordered.some((t) => t.trend != null),
        before,
        after,
        afterPct,
        changedCount: changed.length,
        flags,
        sequenceFlags,
        sortChangedCount,
        sequencePreview: ordered.slice(0, 25).map((t) => ({
          order: t.newSortOrder,
          oldOrder: t.sortOrder,
          stage: t.stage,
          slug: t.slug,
          priority: t.newPriority,
          difficulty: t.newDifficulty,
          hidden: t.hidden,
        })),
        orderedTopics: ordered.map((t) => ({
          order: t.newSortOrder,
          oldOrder: t.sortOrder,
          stage: t.stage,
          slug: t.slug,
          title: t.title,
          categorySlug: t.categorySlug,
          categoryName: t.categoryName,
          priority: t.newPriority,
          oldPriority: t.priority,
          difficulty: t.newDifficulty,
          oldDifficulty: t.difficulty,
          durationMin: t.durationMin,
          trend: t.trend,
          frequency: t.frequency,
          weight: t.weight,
          hidden: t.hidden,
        })),
        samples: changed.slice(0, 12).map((t) => ({
          slug: t.slug,
          from: `${t.priority}/${t.difficulty}`,
          to: `${t.newPriority}/${t.newDifficulty}`,
          reasons: t.reasons,
        })),
      });
    }

    // Hard completeness assertions (zero sampling / zero silent skips).
    if (!onlyDomain) {
      if (domainSummaries.length !== 23 || totalDbDomains !== 23) {
        throw new Error(
          `COMPLETENESS ASSERTION FAILED: Expected 23 domains, processed=${domainSummaries.length}, db=${totalDbDomains}`,
        );
      }
      if (allProposed.length !== totalDbTopics) {
        throw new Error(
          `COMPLETENESS ASSERTION FAILED: Expected ${totalDbTopics} topics, processed=${allProposed.length}`,
        );
      }
    }

    // Deduplicate proposed new interview topics against real Postgres slugs & normalized titles.
    const normTitle = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const existingByDomain = new Map<string, { slugs: Set<string>; titles: Set<string> }>();
    for (const d of domainSummaries) {
      existingByDomain.set(d.slug, {
        slugs: new Set(d.orderedTopics.map((t) => t.slug.toLowerCase())),
        titles: new Set(d.orderedTopics.map((t) => normTitle(t.title))),
      });
    }
    const skippedDuplicates: Array<{ domainSlug: string; proposedSlug: string; reason: string }> = [];
    const proposedAdditions: ProposedAddition[] = [];
    const seenProposalKeys = new Set<string>();
    for (const cand of CURATED_GAP_CANDIDATES) {
      if (onlyDomain && cand.domainSlug !== onlyDomain) continue;
      const key = `${cand.domainSlug}:${cand.proposedSlug}`;
      if (seenProposalKeys.has(key)) continue;
      seenProposalKeys.add(key);
      const ex = existingByDomain.get(cand.domainSlug);
      if (!ex) {
        skippedDuplicates.push({ domainSlug: cand.domainSlug, proposedSlug: cand.proposedSlug, reason: "unknown domain" });
        continue;
      }
      if (ex.slugs.has(cand.proposedSlug.toLowerCase())) {
        skippedDuplicates.push({ domainSlug: cand.domainSlug, proposedSlug: cand.proposedSlug, reason: "duplicate slug" });
        continue;
      }
      if (ex.titles.has(normTitle(cand.title))) {
        skippedDuplicates.push({ domainSlug: cand.domainSlug, proposedSlug: cand.proposedSlug, reason: "duplicate title" });
        continue;
      }
      proposedAdditions.push(cand);
    }

    mkdirSync(join(__dirname, "..", "tmp"), { recursive: true });
    const reportPath = join(__dirname, "..", "tmp", "retag-report.json");
    const proposedPath = join(__dirname, "..", "tmp", "proposed-new-topics.json");
    const report = {
      generatedAt: new Date().toISOString(),
      targetHost: host,
      mode: apply ? "apply" : "dry-run",
      assertions: {
        expectedDomains: onlyDomain ? 1 : 23,
        processedDomains: domainSummaries.length,
        totalDbDomains,
        expectedTopics: onlyDomain ? allProposed.length : totalDbTopics,
        processedTopics: allProposed.length,
        totalDbTopics,
        passed: true,
      },
      totalDomains: domainSummaries.length,
      totalTopics: allProposed.length,
      prereqRelaxations: prereqFixes,
      prereqWarnings,
      flaggedDomains: domainSummaries.filter((d) => d.flags.length > 0).map((d) => ({ slug: d.slug, flags: d.flags })),
      top6: domainSummaries.filter((d) => TOP_6.includes(d.slug)),
      allDomains: domainSummaries,
      proposedAdditions,
      skippedDuplicates,
    };
    writeFileSync(reportPath, JSON.stringify(report, null, 2) + "\n", "utf8");
    writeFileSync(
      proposedPath,
      JSON.stringify(
        {
          generatedAt: report.generatedAt,
          note: "Review-only seed snippet. ZERO rows were auto-inserted into Postgres.",
          count: proposedAdditions.length,
          skippedDuplicates,
          proposedAdditions,
        },
        null,
        2,
      ) + "\n",
      "utf8",
    );

    console.log(`\nReport written to: ${reportPath}`);
    console.log(`Proposed additions written to: ${proposedPath} (${proposedAdditions.length} kept, ${skippedDuplicates.length} skipped)`);
    console.log(
      `ASSERTIONS PASSED: domains=${domainSummaries.length}/${onlyDomain ? 1 : 23} · topics=${allProposed.length}/${totalDbTopics} · Prereq relaxations=${prereqFixes} · Prereq warnings=${prereqWarnings.length}`,
    );
    if (prereqWarnings.length) {
      for (const w of prereqWarnings) console.log(`  ~ warn: ${w}`);
    }
    console.log("\n=== ALL 23 DOMAINS (Before -> After over visible topics) ===");
    console.log(
      `  ${"DOMAIN".padEnd(23)} ${"VIS".padStart(4)} | ${"P0".padEnd(14)} | ${"P1".padEnd(14)} | ${"P2".padEnd(14)} | ${"BEG".padEnd(7)} | ${"CHG".padStart(4)} | ${"SORT".padStart(4)} | STATUS`,
    );
    console.log("  " + "-".repeat(118));
    for (const d of domainSummaries) {
      const p0s = `${d.before.P0}->${d.after.P0} (${d.afterPct.P0}%)`;
      const p1s = `${d.before.P1}->${d.after.P1} (${d.afterPct.P1}%)`;
      const p2s = `${d.before.P2}->${d.after.P2} (${d.afterPct.P2}%)`;
      const begs = `${d.before.BEG}->${d.after.BEG}`;
      const status =
        d.flags.length > 0
          ? `FLAGS: ${d.flags.join(", ")}`
          : d.sequenceFlags.length > 0
            ? `OK (seq: ${d.sequenceFlags.length})`
            : "OK";
      console.log(
        `  ${d.slug.padEnd(23)} ${String(d.visible).padStart(4)} | ${p0s.padEnd(14)} | ${p1s.padEnd(14)} | ${p2s.padEnd(14)} | ${begs.padEnd(7)} | ${String(d.changedCount).padStart(4)} | ${String(d.sortChangedCount).padStart(4)} | ${status}`,
      );
    }

    const flagged = domainSummaries.filter((d) => d.flags.length > 0);
    console.log(`\n=== GUARDRAIL FLAGS ACROSS ALL ${domainSummaries.length} DOMAINS: ${flagged.length} ===`);
    for (const d of flagged) {
      console.log(`  ! ${d.slug}: ${d.flags.join(", ")}`);
    }

    const seqFlagged = domainSummaries.filter((d) => d.sequenceFlags.length > 0);
    console.log(`\n=== SEQUENCE FLAGS / WARNINGS ACROSS ALL ${domainSummaries.length} DOMAINS: ${seqFlagged.length} ===`);
    for (const d of seqFlagged) {
      console.log(`  ~ ${d.slug}: ${d.sequenceFlags.join(" | ")}`);
    }

    const sdSummary = domainSummaries.find((d) => d.slug === "system-design");
    if (sdSummary) {
      console.log("\n=== SYSTEM DESIGN SEQUENCE PREVIEW (first 25) ===");
      for (const p of sdSummary.sequencePreview) {
        console.log(
          `  #${String(p.order).padStart(2)} (was ${String(p.oldOrder).padStart(2)}) [S${p.stage}] ${p.priority}/${p.difficulty.slice(0, 3)} ${p.slug}${p.hidden ? " [HIDDEN]" : ""}`,
        );
      }
    }
    const dsaSummary = domainSummaries.find((d) => d.slug === "dsa");
    if (dsaSummary) {
      console.log("\n=== DSA SEQUENCE PREVIEW (first 10) ===");
      for (const p of dsaSummary.sequencePreview.slice(0, 10)) {
        console.log(
          `  #${String(p.order).padStart(2)} (was ${String(p.oldOrder).padStart(2)}) [S${p.stage}] ${p.priority}/${p.difficulty.slice(0, 3)} ${p.slug}`,
        );
      }
    }

    if (!apply) {
      console.log("\nDry run complete. ZERO database rows modified.");
      return;
    }

    // APPLY MODE: backup snapshot first (including original sortOrder), then single transaction.
    const ts = new Date().toISOString().replace(/[:.]/g, "-");
    const backupPath = join(__dirname, "..", "tmp", `retag-backup-${ts}.json`);
    const backup = rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      priority: r.priority,
      difficulty: r.difficulty,
      sortOrder: r.sortOrder,
    }));
    writeFileSync(backupPath, JSON.stringify(backup, null, 2) + "\n", "utf8");
    console.log(`\nSaved rollback snapshot: ${backupPath}`);

    await pool.query("BEGIN");
    let updated = 0;
    for (const t of allProposed) {
      await pool.query(
        `UPDATE curriculum_topics
         SET priority = $1, difficulty = $2, sort_order = $3, frequency = $4, weight = $5, trend = $6
         WHERE id = $7`,
        [t.newPriority, t.newDifficulty, t.newSortOrder, t.frequency, t.weight, t.trend, t.id],
      );
      updated++;
    }
    await pool.query("COMMIT");
    console.log(`Committed ${updated} topic rows.`);
  } catch (e) {
    if (apply) await pool.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
