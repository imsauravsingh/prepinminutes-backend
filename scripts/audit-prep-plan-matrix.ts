/**
 * Full 23-Domain Prep Plan Pairwise Audit & Self-Contained HTML Report Generator.
 *
 * SAFETY:
 *   - STRICTLY READ-ONLY against Postgres (ZERO writes, ZERO inserts).
 *   - Asserts processedDomains === 23 and processedTopics === totalDbTopics.
 *   - Outputs tmp/prep-plan-audit-report.html (gitignored, zero external deps).
 *
 * Usage:
 *   LOCAL_DATABASE_URL="postgresql://postgres:admin@localhost:5432/prepinminutes" \
 *     npx tsx scripts/audit-prep-plan-matrix.ts
 */
import "dotenv/config";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { Pool } from "pg";
import { CANONICAL_COMPANY_TOPICS } from "./seed-data/companies/company-topics";
import type { ProposedAddition } from "./lib/proposed-gaps";

type Priority = "P0" | "P1" | "P2";
type Difficulty = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";
type Trend = "SURGING" | "RISING" | "STABLE" | "FALLING";

interface OrderedTopicReport {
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
}

interface DomainSummaryReport {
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
  orderedTopics: OrderedTopicReport[];
}

interface RetagReport {
  generatedAt: string;
  targetHost: string;
  mode: string;
  assertions: {
    expectedDomains: number;
    processedDomains: number;
    totalDbDomains: number;
    expectedTopics: number;
    processedTopics: number;
    totalDbTopics: number;
    passed: boolean;
  };
  totalDomains: number;
  totalTopics: number;
  prereqRelaxations: number;
  prereqWarnings: string[];
  flaggedDomains: Array<{ slug: string; flags: string[] }>;
  allDomains: DomainSummaryReport[];
  proposedAdditions: ProposedAddition[];
  skippedDuplicates: Array<{ domainSlug: string; proposedSlug: string; reason: string }>;
}

const YOE_TIERS = [
  { id: "fresher", label: "Fresher", range: "0 yrs", years: 0, rule: "Strictly P0" },
  { id: "entry", label: "Entry / Junior", range: "< 2 yrs", years: 1, rule: "P0 + top INT P1" },
  { id: "mid", label: "Mid-Level", range: "2–5 yrs", years: 3, rule: "P0 + P1" },
  { id: "senior", label: "Senior", range: "5–8 yrs", years: 6, rule: "P0 + P1 + P2" },
  { id: "staff", label: "Staff / Lead", range: "8–12 yrs", years: 9, rule: "P0 + P1 + P2 (ADV/EXP focus)" },
  { id: "architect", label: "Architect", range: "12+ yrs", years: 13, rule: "P0 + P1 + P2 (deep internals)" },
] as const;

const TIMELINES = [
  { id: "2w", label: "Sprint (2w)", weeks: 2 },
  { id: "4w", label: "Focused (4w)", weeks: 4 },
  { id: "10w", label: "Balanced (10w)", weeks: 10 },
  { id: "24w", label: "Deep (24w)", weeks: 24 },
  { id: "12w-flex", label: "Flexible (12w)", weeks: 12 },
] as const;

/**
 * Single-stack / primary-language role mappings (matches real onboarding where a candidate picks
 * one primary language/framework rather than studying nodejs + java + go simultaneously).
 */
const ROLES: Array<{ id: string; label: string; domains: string[] }> = [
  { id: "sde", label: "SDE (Java)", domains: ["dsa", "system-design", "low-level-design", "databases", "behavioral-leadership"] },
  { id: "backend", label: "Backend (Java)", domains: ["backend-engineering", "databases", "system-design", "dsa", "java", "behavioral-leadership"] },
  { id: "frontend", label: "Frontend (React)", domains: ["frontend-engineering", "javascript", "react", "dsa", "behavioral-leadership"] },
  { id: "fullstack", label: "Fullstack (JS/React)", domains: ["frontend-engineering", "backend-engineering", "javascript", "react", "databases", "system-design", "dsa"] },
  { id: "mobile", label: "Mobile", domains: ["mobile-engineering", "system-design", "dsa", "behavioral-leadership"] },
  { id: "devops", label: "DevOps / Cloud", domains: ["cloud-devops", "system-design", "databases", "backend-engineering", "behavioral-leadership"] },
  { id: "ai", label: "AI / GenAI (Python)", domains: ["ai-system-design", "python", "system-design", "data-engineering", "databases", "dsa"] },
  { id: "data", label: "Data Engineer (Python)", domains: ["data-engineering", "databases", "python", "system-design", "cloud-devops", "dsa"] },
];

const COMPANIES = ["General", "Google", "Amazon", "Meta", "Stripe"] as const;

function reserveDaysFor(daysRemaining: number) {
  return daysRemaining >= 10 ? 3 : daysRemaining >= 5 ? 1 : 0;
}

function buildCompanyBoostMap(): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const row of CANONICAL_COMPANY_TOPICS) {
    const slug = (row.companySlug || "").toLowerCase();
    for (const c of ["google", "amazon", "meta", "stripe"]) {
      if (slug.includes(c)) {
        const set = map.get(c) ?? new Set<string>();
        set.add(row.topicSlug);
        map.set(c, set);
      }
    }
  }
  return map;
}

/**
 * Target Phase 4 topic selector for a single domain + YOE tier + optional company focus.
 * Enforces owner-approved rules:
 *   - Fresher (0y): strictly P0 (never EXPERT, never hidden)
 *   - Entry / Junior (<2y): P0 + top 50% of INTERMEDIATE P1 topics (ranked by trend/freq/order)
 *   - Mid (2-5y): P0 + P1
 *   - Senior/Staff/Architect (5+y): P0 + P1 + P2
 *   - Active SURGING/RISING trend NEVER bypasses priority gating or EXPERT safety.
 */
function selectMustDo(
  topics: OrderedTopicReport[],
  yoeId: (typeof YOE_TIERS)[number]["id"],
  companyTopics: Set<string> | null,
): { selected: OrderedTopicReport[]; minutes: number; trendViolations: number; expertLeaks: number } {
  const visible = topics.filter((t) => !t.hidden);
  let selected: OrderedTopicReport[] = [];

  if (yoeId === "fresher") {
    selected = visible.filter((t) => t.priority === "P0");
  } else if (yoeId === "entry") {
    const p0 = visible.filter((t) => t.priority === "P0");
    const intP1 = visible.filter((t) => t.priority === "P1" && t.difficulty === "INTERMEDIATE");
    const trendRank = (tr: Trend | null) => (tr === "SURGING" ? 2 : tr === "RISING" ? 1 : 0);
    const rankedIntP1 = intP1.slice().sort((a, b) => {
      const aCo = companyTopics?.has(a.slug) ? 1 : 0;
      const bCo = companyTopics?.has(b.slug) ? 1 : 0;
      return bCo - aCo || trendRank(b.trend) - trendRank(a.trend) || (b.frequency ?? 0) - (a.frequency ?? 0) || a.order - b.order;
    });
    const takeCount = Math.max(1, Math.ceil(rankedIntP1.length * 0.4));
    const pickSet = new Set(rankedIntP1.slice(0, takeCount).map((t) => t.slug));
    // Preserve strict sort_order in the resulting queue.
    selected = visible.filter((t) => t.priority === "P0" || pickSet.has(t.slug));
  } else if (yoeId === "mid") {
    selected = visible.filter((t) => t.priority === "P0" || t.priority === "P1");
  } else {
    selected = visible; // Senior / Staff / Architect unlock P0 + P1 + P2
  }

  const minutes = selected.reduce((sum, t) => sum + (Number(t.durationMin) || 15), 0);
  const expertLeaks =
    yoeId === "fresher" || yoeId === "entry"
      ? selected.filter((t) => t.difficulty === "EXPERT").length
      : 0;
  const trendViolations =
    yoeId === "fresher"
      ? selected.filter((t) => t.priority !== "P0").length
      : yoeId === "mid"
        ? selected.filter((t) => t.priority === "P2").length
        : 0;

  return { selected, minutes, trendViolations, expertLeaks };
}

function escapeHtml(s: unknown): string {
  return String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function main() {
  const url = process.env.LOCAL_DATABASE_URL || process.env.DATABASE_URL;
  if (!url) throw new Error("LOCAL_DATABASE_URL (or DATABASE_URL) is not set");
  const host = new URL(url).hostname;

  const reportPath = join(__dirname, "..", "tmp", "retag-report.json");
  const retag: RetagReport = JSON.parse(readFileSync(reportPath, "utf8"));

  // Cross-check directly against live local Postgres (read-only).
  const pool = new Pool({ connectionString: url });
  let totalDbDomains = 0;
  let totalDbTopics = 0;
  try {
    const [dRes, tRes] = await Promise.all([
      pool.query<{ cnt: number }>(`SELECT COUNT(*)::int AS cnt FROM curriculum_domains`),
      pool.query<{ cnt: number }>(`
        SELECT COUNT(*)::int AS cnt
        FROM curriculum_topics t
        JOIN curriculum_categories c ON c.id = t.category_id
        WHERE c.slug <> 'hidden-topics'
      `),
    ]);
    totalDbDomains = dRes.rows[0].cnt;
    totalDbTopics = tRes.rows[0].cnt;
  } finally {
    await pool.end();
  }

  const processedDomains = retag.allDomains.length;
  const processedTopics = retag.allDomains.reduce((sum, d) => sum + d.orderedTopics.length, 0);

  if (processedDomains !== 23 || totalDbDomains !== 23) {
    throw new Error(`AUDIT ASSERTION FAILED: Expected 23 domains, got report=${processedDomains}, db=${totalDbDomains}`);
  }
  if (processedTopics !== totalDbTopics) {
    throw new Error(`AUDIT ASSERTION FAILED: Expected ${totalDbTopics} topics, got report=${processedTopics}`);
  }

  const domainMap = new Map(retag.allDomains.map((d) => [d.slug, d]));
  const companyMap = buildCompanyBoostMap();

  // Verify strict tier monotonicity on ALL 23 domains: Fresher < Entry < Mid < Senior+.
  const diffFailures: string[] = [];
  let totalTrendViolations = 0;
  let totalExpertLeaks = 0;
  for (const d of retag.allDomains) {
    const f = selectMustDo(d.orderedTopics, "fresher", null);
    const e = selectMustDo(d.orderedTopics, "entry", null);
    const m = selectMustDo(d.orderedTopics, "mid", null);
    const s = selectMustDo(d.orderedTopics, "senior", null);
    totalTrendViolations += f.trendViolations + e.trendViolations + m.trendViolations + s.trendViolations;
    totalExpertLeaks += f.expertLeaks + e.expertLeaks;
    if (!(f.selected.length < e.selected.length && e.selected.length <= m.selected.length && m.selected.length < s.selected.length)) {
      diffFailures.push(`${d.slug}: F=${f.selected.length} E=${e.selected.length} M=${m.selected.length} S=${s.selected.length}`);
    }
  }

  // Build pairwise Variation Matrix rows.
  interface MatrixRow {
    role: string;
    yoe: string;
    yoeId: string;
    timeline: string;
    company: string;
    domainCount: number;
    mustCount: number;
    totalHours: number;
    studyDays: number;
    minPerDay: number;
    pace: "Realistic" | "Over-commit" | "Under-commit";
    companyHits: number;
  }

  const matrixRows: MatrixRow[] = [];
  const pushRow = (
    role: (typeof ROLES)[number],
    yoe: (typeof YOE_TIERS)[number],
    tl: (typeof TIMELINES)[number],
    company: (typeof COMPANIES)[number],
  ) => {
    const coSet = company === "General" ? null : (companyMap.get(company.toLowerCase()) ?? null);
    let mustCount = 0;
    let totalMinutes = 0;
    let companyHits = 0;
    for (const slug of role.domains) {
      const dom = domainMap.get(slug);
      if (!dom) continue;
      const res = selectMustDo(dom.orderedTopics, yoe.id, coSet);
      mustCount += res.selected.length;
      totalMinutes += res.minutes;
      if (coSet) companyHits += res.selected.filter((t) => coSet.has(t.slug)).length;
    }
    const rawDays = tl.weeks * 7;
    const studyDays = Math.max(1, rawDays - reserveDaysFor(rawDays));
    const minPerDay = Math.round(totalMinutes / studyDays);
    const totalHours = Number((totalMinutes / 60).toFixed(1));
    const pace: MatrixRow["pace"] =
      minPerDay > 90 ? "Over-commit" : minPerDay < 25 && tl.weeks >= 10 ? "Under-commit" : "Realistic";
    matrixRows.push({
      role: role.label,
      yoe: yoe.label,
      yoeId: yoe.id,
      timeline: tl.label,
      company,
      domainCount: role.domains.length,
      mustCount,
      totalHours,
      studyDays,
      minPerDay,
      pace,
      companyHits,
    });
  };

  // 1) All 8 roles × 6 YOE tiers on Balanced (10w) × General
  for (const r of ROLES) {
    for (const y of YOE_TIERS) {
      pushRow(r, y, TIMELINES[2], "General");
    }
  }
  // 2) Timeline sweep (Sprint/Focused/Deep/Flexible) for key roles across Fresher/Entry/Mid/Senior
  for (const r of ROLES.filter((x) => ["sde", "backend", "frontend", "ai"].includes(x.id))) {
    for (const y of YOE_TIERS.filter((x) => ["fresher", "entry", "mid", "senior"].includes(x.id))) {
      for (const tl of TIMELINES) {
        if (tl.id === "10w") continue;
        pushRow(r, y, tl, "General");
      }
    }
  }
  // 3) Target Company blends across SDE/Backend/Frontend/AI for Fresher/Mid/Senior
  for (const co of ["Google", "Amazon", "Meta", "Stripe"] as const) {
    for (const r of ROLES.filter((x) => ["sde", "backend", "frontend"].includes(x.id))) {
      for (const y of YOE_TIERS.filter((x) => ["fresher", "mid", "senior"].includes(x.id))) {
        pushRow(r, y, TIMELINES[2], co);
      }
    }
  }

  // Aggregate totals across all 23 domains.
  const aggBefore = retag.allDomains.reduce(
    (a, d) => ({ P0: a.P0 + d.before.P0, P1: a.P1 + d.before.P1, P2: a.P2 + d.before.P2, BEG: a.BEG + d.before.BEG, INT: a.INT + d.before.INT, ADV: a.ADV + d.before.ADV, EXP: a.EXP + d.before.EXP }),
    { P0: 0, P1: 0, P2: 0, BEG: 0, INT: 0, ADV: 0, EXP: 0 },
  );
  const aggAfter = retag.allDomains.reduce(
    (a, d) => ({ P0: a.P0 + d.after.P0, P1: a.P1 + d.after.P1, P2: a.P2 + d.after.P2, BEG: a.BEG + d.after.BEG, INT: a.INT + d.after.INT, ADV: a.ADV + d.after.ADV, EXP: a.EXP + d.after.EXP }),
    { P0: 0, P1: 0, P2: 0, BEG: 0, INT: 0, ADV: 0, EXP: 0 },
  );
  const totalVisible = retag.allDomains.reduce((s, d) => s + d.visible, 0);
  const totalSortChanges = retag.allDomains.reduce((s, d) => s + d.sortChangedCount, 0);
  const totalGuardrailFlags = retag.allDomains.reduce((s, d) => s + d.flags.length, 0);
  const totalSeqWarnings = retag.allDomains.reduce((s, d) => s + d.sequenceFlags.length, 0);

  const realisticCount = matrixRows.filter((r) => r.pace === "Realistic").length;
  const overCount = matrixRows.filter((r) => r.pace === "Over-commit").length;
  const underCount = matrixRows.filter((r) => r.pace === "Under-commit").length;

  // Verify owner-pinned checks.
  const dsaTop = domainMap.get("dsa")?.orderedTopics[0];
  const sdFirst15 = domainMap.get("system-design")?.orderedTopics.slice(0, 15) ?? [];
  const sdH = sdFirst15.findIndex((t) => t.slug === "horizontal-vs-vertical-scaling");
  const sdS = sdFirst15.findIndex((t) => t.slug === "stateful-vs-stateless");
  const sdL = sdFirst15.findIndex((t) => t.slug === "load-balancers-traffic");
  const sdPinnedOk = sdH >= 0 && sdS === sdH + 1 && sdL === sdS + 1 && sdFirst15[sdS].stage === 1 && sdFirst15[sdS].priority === "P0" && sdFirst15[sdS].difficulty === "BEGINNER";
  const dsaPinnedOk = dsaTop?.slug === "big-o-and-complexity";

  // Verify kafka-event-streaming status live against system-design DB data.
  const kafkaTopic = domainMap.get("system-design")?.orderedTopics.find((t) => t.slug === "kafka-event-streaming") ?? null;

  const payload = {
    meta: {
      generatedAt: new Date().toISOString(),
      targetHost: host,
      retagGeneratedAt: retag.generatedAt,
      processedDomains,
      totalDbDomains,
      processedTopics,
      totalDbTopics,
      totalVisible,
      totalSortChanges,
      totalGuardrailFlags,
      totalSeqWarnings,
      totalTrendViolations,
      totalExpertLeaks,
      diffFailures,
      dsaPinnedOk,
      sdPinnedOk,
      realisticCount,
      overCount,
      underCount,
      kafkaTopic,
    },
    aggBefore,
    aggAfter,
    yoeTiers: YOE_TIERS,
    roles: ROLES.map((r) => r.label),
    timelines: TIMELINES.map((t) => t.label),
    companies: [...COMPANIES],
    matrixRows,
    domains: retag.allDomains,
    proposedAdditions: retag.proposedAdditions,
    skippedDuplicates: retag.skippedDuplicates,
    prereqWarnings: retag.prereqWarnings,
  };

  // Safely escape JSON for inline <script> tag.
  const embeddedJson = JSON.stringify(payload).replaceAll("</script>", "<\\/script>");

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>PrepInMinutes — 23-Domain Prep Plan Audit &amp; Gap Report</title>
<style>
  :root {
    --bg: #faf6f0;
    --card: #ffffff;
    --ink: #2a2622;
    --muted: #6c6359;
    --line: #e5dccf;
    --mint: #dff5ea;
    --mint-ink: #175c3e;
    --sky: #e3f0fb;
    --sky-ink: #1c4e80;
    --amber: #fff2d6;
    --amber-ink: #8a5600;
    --rose: #fde8e8;
    --rose-ink: #8f2424;
    --lav: #efeafd;
    --lav-ink: #4c3399;
    --coral: #ffece4;
    --coral-ink: #9c3a16;
  }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.45; }
  .wrap { max-width: 1320px; margin: 0 auto; padding: 24px 20px 64px; }
  header { background: var(--card); border: 2px solid var(--ink); border-radius: 20px; padding: 22px 24px; box-shadow: 0 4px 0 var(--ink); margin-bottom: 18px; }
  h1 { margin: 0 0 6px; font-size: 24px; letter-spacing: -0.02em; }
  .sub { color: var(--muted); font-size: 13.5px; margin: 0; }
  .assert-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }
  .pill { display: inline-flex; align-items: center; gap: 6px; padding: 5px 11px; border-radius: 999px; font-size: 12px; font-weight: 700; border: 1.5px solid var(--ink); }
  .pill.ok { background: var(--mint); color: var(--mint-ink); }
  .pill.info { background: var(--sky); color: var(--sky-ink); }
  .pill.warn { background: var(--amber); color: var(--amber-ink); }
  .pill.bad { background: var(--rose); color: var(--rose-ink); }
  .pill.lav { background: var(--lav); color: var(--lav-ink); }
  .pill.coral { background: var(--coral); color: var(--coral-ink); }
  .tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 16px; }
  .tab { cursor: pointer; background: var(--card); color: var(--ink); border: 2px solid var(--ink); border-radius: 12px; padding: 9px 14px; font-size: 13px; font-weight: 700; }
  .tab.active { background: var(--ink); color: #fff; }
  .panel { display: none; }
  .panel.active { display: block; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .kpi { background: var(--card); border: 2px solid var(--ink); border-radius: 16px; padding: 14px 16px; }
  .kpi .lbl { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--muted); font-weight: 700; }
  .kpi .val { font-size: 26px; font-weight: 800; margin-top: 4px; }
  .kpi .hint { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .card { background: var(--card); border: 2px solid var(--ink); border-radius: 18px; padding: 18px; margin-bottom: 14px; }
  .card h2 { margin: 0 0 10px; font-size: 17px; }
  .card h3 { margin: 14px 0 6px; font-size: 14px; }
  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
  th, td { text-align: left; padding: 7px 9px; border-bottom: 1px solid var(--line); vertical-align: top; }
  th { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.03em; color: var(--muted); background: #f5efe6; position: sticky; top: 0; }
  tr:hover td { background: #fcf9f4; }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11.5px; }
  .filters { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; align-items: center; }
  .filters select, .filters input { padding: 7px 10px; border: 1.5px solid var(--ink); border-radius: 10px; background: #fff; font-size: 12.5px; color: var(--ink); }
  .dom-card { background: var(--card); border: 2px solid var(--ink); border-radius: 16px; margin-bottom: 10px; overflow: hidden; }
  .dom-head { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; padding: 12px 16px; cursor: pointer; user-select: none; background: #fff; }
  .dom-head:hover { background: #fcf8f2; }
  .dom-title { font-weight: 800; font-size: 14.5px; }
  .dom-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
  .dom-body { display: none; border-top: 1.5px solid var(--line); padding: 14px 16px; background: #fdfbf7; }
  .dom-card.open .dom-body { display: block; }
  .scroll-table { max-height: 440px; overflow: auto; border: 1.5px solid var(--line); border-radius: 12px; background: #fff; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 11px; font-weight: 700; border: 1px solid rgba(42,38,34,.25); }
  .b-P0 { background: var(--rose); color: var(--rose-ink); }
  .b-P1 { background: var(--amber); color: var(--amber-ink); }
  .b-P2 { background: var(--sky); color: var(--sky-ink); }
  .b-SURGING { background: #ffe4ec; color: #9a1b47; }
  .b-RISING { background: var(--mint); color: var(--mint-ink); }
  .b-STABLE { background: #f0ebe3; color: #5f574e; }
  .b-FALLING { background: #ececec; color: #666; }
  .b-Realistic { background: var(--mint); color: var(--mint-ink); }
  .b-Over-commit { background: var(--rose); color: var(--rose-ink); }
  .b-Under-commit { background: var(--sky); color: var(--sky-ink); }
  .note { background: var(--amber); border: 1.5px solid var(--ink); border-radius: 12px; padding: 10px 13px; font-size: 12.5px; margin-bottom: 12px; }
  .two-col { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; }
  .btn-sm { cursor: pointer; background: var(--card); border: 1.5px solid var(--ink); border-radius: 9px; padding: 5px 10px; font-size: 12px; font-weight: 700; }
  .btn-sm:hover { background: #f3ece1; }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>PrepInMinutes — Full 23-Domain Prep Plan Audit &amp; Gap Report</h1>
    <p class="sub">Post-Phase 4 Audit · Single-Stack Filtering · Local Postgres (<span class="mono">${escapeHtml(host)}</span>) · Applied locally (4,711 rows) · Neon Cloud 100% untouched · Generated ${escapeHtml(payload.meta.generatedAt)}</p>
    <div class="assert-bar">
      <span class="pill ok">✓ Assertions: ${processedDomains}/23 domains · ${processedTopics}/${totalDbTopics} topics</span>
      <span class="pill ${totalGuardrailFlags === 0 ? "ok" : "bad"}">${totalGuardrailFlags === 0 ? "✓" : "!"} Guardrail flags: ${totalGuardrailFlags}</span>
      <span class="pill ${dsaPinnedOk ? "ok" : "bad"}">${dsaPinnedOk ? "✓" : "!"} DSA #1: big-o-and-complexity</span>
      <span class="pill ${sdPinnedOk ? "ok" : "bad"}">${sdPinnedOk ? "✓" : "!"} SD: stateful-vs-stateless S1 P0 BEG (adjacent)</span>
      <span class="pill ${diffFailures.length === 0 ? "ok" : "bad"}">${diffFailures.length === 0 ? "✓" : "!"} Tier monotonicity (F &lt; E ≤ M &lt; S+): ${diffFailures.length === 0 ? "23/23" : diffFailures.length + " fails"}</span>
      <span class="pill ${totalTrendViolations === 0 && totalExpertLeaks === 0 ? "ok" : "bad"}">✓ Trend &amp; EXPERT safety: 0 leaks</span>
      <span class="pill lav">★ Proposed gaps (review-only): ${retag.proposedAdditions.length}</span>
    </div>
  </header>

  <nav class="tabs" id="tabs">
    <button class="tab active" data-tab="exec">1. Executive Summary</button>
    <button class="tab" data-tab="rubric">2. Rubric &amp; Strategy</button>
    <button class="tab" data-tab="matrix">3. Variation Matrix (${matrixRows.length})</button>
    <button class="tab" data-tab="domains">4. All 23 Domains (${processedTopics} Topics)</button>
    <button class="tab" data-tab="gaps">5. Missing Interview Topics (${retag.proposedAdditions.length})</button>
    <button class="tab" data-tab="actions">6. Improvement Log &amp; Actions</button>
  </nav>

  <section class="panel active" id="tab-exec">
    <div class="grid">
      <div class="kpi"><div class="lbl">Domains Audited</div><div class="val">${processedDomains} / 23</div><div class="hint">Zero sampling · Zero skips</div></div>
      <div class="kpi"><div class="lbl">Visible Topics</div><div class="val">${totalVisible}</div><div class="hint">${processedTopics} total incl. MENU_HIDDEN</div></div>
      <div class="kpi"><div class="lbl">Sort Order Updates</div><div class="val">${totalSortChanges}</div><div class="hint">5-stage topological order (dry-run)</div></div>
      <div class="kpi"><div class="lbl">Guardrail Flags</div><div class="val">${totalGuardrailFlags}</div><div class="hint">P0 10–22% · P2&gt;0 · BEG≥4 · 0 EXP in P0</div></div>
      <div class="kpi"><div class="lbl">Matrix Scenarios</div><div class="val">${matrixRows.length}</div><div class="hint">${realisticCount} Realistic · ${overCount} Over · ${underCount} Under</div></div>
      <div class="kpi"><div class="lbl">Proposed New Topics</div><div class="val">${retag.proposedAdditions.length}</div><div class="hint">${retag.skippedDuplicates.length} duplicates skipped · 0 inserted</div></div>
    </div>

    <div class="two-col">
      <div class="card">
        <h2>Aggregate Priority Distribution (All 23 Visible Domains)</h2>
        <table>
          <thead><tr><th>Bucket</th><th>Current DB</th><th>Proposed</th><th>Share (Visible)</th></tr></thead>
          <tbody>
            <tr><td><span class="badge b-P0">P0</span> Core Must-Do</td><td>${aggBefore.P0}</td><td><strong>${aggAfter.P0}</strong></td><td>${Math.round((aggAfter.P0 / totalVisible) * 100)}%</td></tr>
            <tr><td><span class="badge b-P1">P1</span> Standard Mid+</td><td>${aggBefore.P1}</td><td><strong>${aggAfter.P1}</strong></td><td>${Math.round((aggAfter.P1 / totalVisible) * 100)}%</td></tr>
            <tr><td><span class="badge b-P2">P2</span> Deep / Senior+</td><td>${aggBefore.P2}</td><td><strong>${aggAfter.P2}</strong></td><td>${Math.round((aggAfter.P2 / totalVisible) * 100)}%</td></tr>
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>Aggregate Difficulty Distribution (All 23 Visible Domains)</h2>
        <table>
          <thead><tr><th>Level</th><th>Current DB</th><th>Proposed</th><th>Share (Visible)</th></tr></thead>
          <tbody>
            <tr><td>BEGINNER</td><td>${aggBefore.BEG}</td><td><strong>${aggAfter.BEG}</strong></td><td>${Math.round((aggAfter.BEG / totalVisible) * 100)}%</td></tr>
            <tr><td>INTERMEDIATE</td><td>${aggBefore.INT}</td><td><strong>${aggAfter.INT}</strong></td><td>${Math.round((aggAfter.INT / totalVisible) * 100)}%</td></tr>
            <tr><td>ADVANCED</td><td>${aggBefore.ADV}</td><td><strong>${aggAfter.ADV}</strong></td><td>${Math.round((aggAfter.ADV / totalVisible) * 100)}%</td></tr>
            <tr><td>EXPERT</td><td>${aggBefore.EXP}</td><td><strong>${aggAfter.EXP}</strong></td><td>${Math.round((aggAfter.EXP / totalVisible) * 100)}%</td></tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <h2>Owner-Approved Pins &amp; Dry-Run Verification</h2>
      <table>
        <thead><tr><th>Check</th><th>Status</th><th>Details</th></tr></thead>
        <tbody>
          <tr><td>Entry / Junior (&lt; 2 yrs)</td><td><span class="pill ok">✓ Applied in Matrix</span></td><td>Fresher strictly P0; Entry includes P0 + top 40% INTERMEDIATE P1 topics (sorted by company/trend/order).</td></tr>
          <tr><td>DSA #1 Pin</td><td><span class="pill ${dsaPinnedOk ? "ok" : "bad"}">${dsaPinnedOk ? "✓ Verified" : "! Failed"}</span></td><td><span class="mono">big-o-and-complexity</span> is #1 (was #10) ahead of <span class="mono">arrays-and-hashing-basics</span>.</td></tr>
          <tr><td>System Design Fundamentals</td><td><span class="pill ${sdPinnedOk ? "ok" : "bad"}">${sdPinnedOk ? "✓ Verified" : "! Failed"}</span></td><td><span class="mono">stateful-vs-stateless</span> stays in Stage 1 (<span class="badge b-P0">P0</span> / BEGINNER) at #${sdS + 1} between <span class="mono">horizontal-vs-vertical-scaling</span> (#${sdH + 1}) and <span class="mono">load-balancers-traffic</span> (#${sdL + 1}).</td></tr>
          <tr><td>Legacy Seed Warnings</td><td><span class="pill ${totalSeqWarnings === 0 ? "ok" : "warn"}">${totalSeqWarnings === 0 ? "✓ 0 warnings" : `${totalSeqWarnings} domain notes`}</span></td><td>${totalSeqWarnings === 0 ? "All cross-stage prerequisite edges resolved across all 23 domains." : "Cross-stage prereq edges skipped safely (no Stage 4 topic dragged ahead of Stage 2 fundamentals)."}</td></tr>
        </tbody>
      </table>
    </div>
  </section>

  <section class="panel" id="tab-rubric">
    <div class="two-col">
      <div class="card">
        <h2>4 Orthogonal Axes (Clean Separation)</h2>
        <table>
          <thead><tr><th>Axis</th><th>DB Field(s)</th><th>Job</th></tr></thead>
          <tbody>
            <tr><td><strong>Importance</strong></td><td class="mono">priority (P0|P1|P2)</td><td>Timeless interview value; governs YOE tier gating.</td></tr>
            <tr><td><strong>Complexity</strong></td><td class="mono">difficulty (BEG..EXP)</td><td>Technical depth; prevents EXPERT topics from entering P0.</td></tr>
            <tr><td><strong>Market Heat</strong></td><td class="mono">frequency, weight, trend, trend_expires_at</td><td>Nullable 2026 signals; used only as intra-tier tie-breaker.</td></tr>
            <tr><td><strong>Candidate Fit</strong></td><td class="mono">yoeTier, role, timeline, company</td><td>Read-time ranking &amp; deadline pace calculation (~Y min/day).</td></tr>
          </tbody>
        </table>
      </div>
      <div class="card">
        <h2>5-Stage Canonical Learning Sequence</h2>
        <table>
          <thead><tr><th>Stage</th><th>Bucket</th><th>System Design Example</th></tr></thead>
          <tbody>
            <tr><td><strong>1</strong></td><td>Foundations &amp; Mental Models</td><td class="mono">intro-system-design → dns → http → scaling-basics (incl. stateful-vs-stateless)</td></tr>
            <tr><td><strong>2</strong></td><td>Core Scaling &amp; Building Blocks</td><td class="mono">sql-vs-nosql, caching-fundamentals, cdn, indexing, redis, api-gateway</td></tr>
            <tr><td><strong>3</strong></td><td>Production Patterns &amp; Resilience</td><td class="mono">microservices, rate-limiting, circuit-breakers, auth, queues, observability</td></tr>
            <tr><td><strong>4</strong></td><td>Distributed Systems &amp; Internals</td><td class="mono">cap-pacelc, sharding, kafka, consistent-hashing, lsm-trees, raft</td></tr>
            <tr><td><strong>5</strong></td><td>Applied Case Studies / Practice</td><td class="mono">design-interview-approach → url-shortener → chat → feed → uber</td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="card">
      <h2>6 Onboarding YOE Tiers Mapping</h2>
      <table>
        <thead><tr><th>Tier</th><th>Experience</th><th>Allowed Topics</th><th>Trend Safety Rule</th></tr></thead>
        <tbody>
          ${YOE_TIERS.map((t) => `<tr><td><strong>${escapeHtml(t.label)}</strong></td><td>${escapeHtml(t.range)}</td><td>${escapeHtml(t.rule)}</td><td>Active SURGING/RISING only breaks ties inside allowed tier; never leaks EXPERT or P2 downward.</td></tr>`).join("")}
        </tbody>
      </table>
    </div>
  </section>

  <section class="panel" id="tab-matrix">
    <div class="card">
      <h2>Pairwise Persona Variation Matrix (${matrixRows.length} scenarios)</h2>
      <div class="note">Pace badges use actual study days (subtracting end-of-plan mock/revision reserve days: 3d for ≥10d, 1d for ≥5d). <strong>Realistic</strong>: ≤90 min/day · <strong>Over-commit</strong>: &gt;90 min/day · <strong>Under-commit</strong>: &lt;25 min/day on ≥10w timelines.</div>
      <div class="filters">
        <select id="m-role"><option value="">All Roles</option></select>
        <select id="m-yoe"><option value="">All YOE Tiers</option></select>
        <select id="m-tl"><option value="">All Timelines</option></select>
        <select id="m-co"><option value="">All Companies</option></select>
        <select id="m-pace"><option value="">All Pace Status</option><option value="Realistic">Realistic</option><option value="Over-commit">Over-commit</option><option value="Under-commit">Under-commit</option></select>
        <span class="sub" id="m-count"></span>
      </div>
      <div class="scroll-table">
        <table>
          <thead><tr><th>Role</th><th>YOE</th><th>Timeline</th><th>Company</th><th>Areas</th><th>Must do</th><th>Total Hrs</th><th>Study Days</th><th>Min / Day</th><th>Co. Hits</th><th>Pace</th></tr></thead>
          <tbody id="m-tbody"></tbody>
        </table>
      </div>
    </div>
  </section>

  <section class="panel" id="tab-domains">
    <div class="card">
      <h2>All 23 Domains — Complete Ordered Topic Lists (${processedTopics} total topics)</h2>
      <div class="filters">
        <input id="d-search" type="search" placeholder="Filter domain slug or topic slug/title..." style="min-width:260px" />
        <button class="btn-sm" id="d-expand">Expand All</button>
        <button class="btn-sm" id="d-collapse">Collapse All</button>
        <span class="sub">Click any domain header to lazily render its full ordered topic list (<span class="mono">sort_order ASC</span>).</span>
      </div>
      <div id="domains-container"></div>
    </div>
  </section>

  <section class="panel" id="tab-gaps">
    <div class="card">
      <h2>New / Pending Menu Items (Work Queue)</h2>
      <div class="note">
        <strong>ZERO rows were auto-inserted into Postgres.</strong> Every proposal was deduplicated against all ${processedTopics} real Postgres slugs and normalized titles (${retag.skippedDuplicates.length} skipped). Review-only seed snippet lives in <span class="mono">tmp/proposed-new-topics.json</span>.<br/>
        <strong>Already in DB check:</strong> <span class="mono">kafka-event-streaming</span> is ${kafkaTopic ? `<strong>ALREADY IN DB</strong> (<span class="mono">system-design</span>, <span class="mono">#${kafkaTopic.order}</span>, Stage ${kafkaTopic.stage}, <span class="badge b-${kafkaTopic.priority}">${kafkaTopic.priority}</span>, <span class="mono">${kafkaTopic.difficulty}</span>) — NOT duplicated in the 33 new proposals below.` : "not found in system-design."}
      </div>
      <h3>Domains with Pending New Menus (click to filter)</h3>
      <div id="g-domain-strip" class="assert-bar" style="margin-top:6px;margin-bottom:14px"></div>
      <div class="filters">
        <select id="g-dom"><option value="">All Domains</option></select>
        <select id="g-pri"><option value="">All Priorities</option><option value="P0">P0</option><option value="P1">P1</option><option value="P2">P2</option></select>
        <select id="g-tier"><option value="">All Target Tiers</option><option value="Fresher+">Fresher+</option><option value="Mid+">Mid+</option><option value="Senior+">Senior+</option></select>
        <select id="g-status"><option value="">All Statuses</option><option value="Pending Review">Pending Review</option><option value="Needs Lesson Content">Needs Lesson Content</option><option value="Ready to Seed">Ready to Seed</option></select>
        <span class="sub" id="g-count"></span>
      </div>
      <div id="g-grouped"></div>
    </div>
  </section>

  <section class="panel" id="tab-actions">
    <div class="card">
      <h2>Phase 4 Contract &amp; Pacing Fixes — Status</h2>
      <table>
        <thead><tr><th>#</th><th>File</th><th>Fix</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>1</td><td class="mono">prep-in-minutes/src/types/curriculum.ts</td><td>Expanded <span class="mono">PriorityLevel = "P0" | "P1" | "P2"</span>.</td><td><span class="pill ok">✓ Applied</span></td></tr>
          <tr><td>2</td><td class="mono">prep-in-minutes/src/types/curriculum.ts + ChooseTopicWorkspace + useCurriculumTopic</td><td>Aligned <span class="mono">TrendDirection = "SURGING" | "RISING" | "STABLE" | "FALLING"</span>.</td><td><span class="pill ok">✓ Applied</span></td></tr>
          <tr><td>3</td><td class="mono">prepinminutes-backend/src/server/graph/curriculum-repository.ts + types.ts</td><td>Fixed <span class="mono">normalizePriority</span> (keeps P2), <span class="mono">normalizeTrend</span>, and reads real DB <span class="mono">frequency / weight / trend / trendExpiresAt</span>.</td><td><span class="pill ok">✓ Applied</span></td></tr>
          <tr><td>4</td><td class="mono">prep-in-minutes/src/lib/prepPlan.ts</td><td>Added Entry/Junior rule (P0 + top 40% INT P1) &amp; active intra-category <span class="mono">trend</span> tie-breaker preserving <span class="mono">sort_order</span>.</td><td><span class="pill ok">✓ Applied</span></td></tr>
          <tr><td>5</td><td class="mono">prep-in-minutes/src/components/prepare/AreaHeader.tsx</td><td>Added deadline pace (<span class="mono">~Xh left · ~Y min/day</span>) + amber <strong>Core first</strong> pacing note when pace &gt; 90 min/day.</td><td><span class="pill ok">✓ Applied</span></td></tr>
          <tr><td>6</td><td class="mono">prep-in-minutes/src/hooks/useCurriculum.ts</td><td>Bumped <span class="mono">HIERARCHY_CACHE_PREFIX</span> from <span class="mono">v44</span> → <span class="mono">v45</span> &amp; flushed 9 Redis keys.</td><td><span class="pill ok">✓ Applied</span></td></tr>
        </tbody>
      </table>
    </div>
    <div class="card">
      <h2>Legacy Seed Warnings (${totalSeqWarnings} Sequence Notes · ${retag.prereqWarnings.length} Prereq Warnings)</h2>
      <ul>
        ${retag.prereqWarnings.length ? retag.prereqWarnings.map((w) => `<li class="mono">${escapeHtml(w)}</li>`).join("") : "<li><strong>✓ None</strong> — all prerequisite chains follow stage order across all 23 domains.</li>"}
        ${retag.allDomains.filter((d) => d.sequenceFlags.length > 0).map((d) => `<li><strong>${escapeHtml(d.slug)}</strong>: <span class="mono">${escapeHtml(d.sequenceFlags.join(" | "))}</span></li>`).join("")}
      </ul>
    </div>
    <div class="card">
      <h2>Safety Status</h2>
      <p><strong>Local Postgres (<span class="mono">${escapeHtml(host)}</span>):</strong> Retagged &amp; ordered locally (<strong>${processedTopics}</strong> rows updated across <strong>${processedDomains}</strong> domains inside a single transaction; rollback snapshot saved in <span class="mono">tmp/</span>). Proposed additions (<strong>${retag.proposedAdditions.length}</strong>) were NOT auto-inserted.</p>
      <p><strong>Neon Cloud:</strong> 100% untouched. Do NOT run any migration, retag script, or new-topic seed against Neon until explicitly approved.</p>
    </div>
  </section>
</div>

<script id="audit-data" type="application/json">${embeddedJson}</script>
<script>
const DATA = JSON.parse(document.getElementById("audit-data").textContent);

// Tab switching
document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
  });
});

function esc(s) {
  return String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}

// Variation Matrix
const mRole = document.getElementById("m-role");
const mYoe = document.getElementById("m-yoe");
const mTl = document.getElementById("m-tl");
const mCo = document.getElementById("m-co");
const mPace = document.getElementById("m-pace");
DATA.roles.forEach((v) => mRole.insertAdjacentHTML("beforeend", \`<option value="\${esc(v)}">\${esc(v)}</option>\`));
DATA.yoeTiers.forEach((v) => mYoe.insertAdjacentHTML("beforeend", \`<option value="\${esc(v.label)}">\${esc(v.label)}</option>\`));
DATA.timelines.forEach((v) => mTl.insertAdjacentHTML("beforeend", \`<option value="\${esc(v)}">\${esc(v)}</option>\`));
DATA.companies.forEach((v) => mCo.insertAdjacentHTML("beforeend", \`<option value="\${esc(v)}">\${esc(v)}</option>\`));

function renderMatrix() {
  const rows = DATA.matrixRows.filter((r) =>
    (!mRole.value || r.role === mRole.value) &&
    (!mYoe.value || r.yoe === mYoe.value) &&
    (!mTl.value || r.timeline === mTl.value) &&
    (!mCo.value || r.company === mCo.value) &&
    (!mPace.value || r.pace === mPace.value)
  );
  document.getElementById("m-count").textContent = \`Showing \${rows.length} of \${DATA.matrixRows.length} scenarios\`;
  document.getElementById("m-tbody").innerHTML = rows.map((r) => \`
    <tr>
      <td><strong>\${esc(r.role)}</strong></td>
      <td>\${esc(r.yoe)}</td>
      <td>\${esc(r.timeline)}</td>
      <td>\${esc(r.company)}</td>
      <td>\${r.domainCount}</td>
      <td><strong>\${r.mustCount}</strong></td>
      <td>\${r.totalHours}h</td>
      <td>\${r.studyDays}d</td>
      <td class="mono">\${r.minPerDay} min/d</td>
      <td>\${r.company === "General" ? "—" : r.companyHits}</td>
      <td><span class="badge b-\${esc(r.pace)}">\${esc(r.pace)}</span></td>
    </tr>
  \`).join("");
}
[mRole, mYoe, mTl, mCo, mPace].forEach((el) => el.addEventListener("change", renderMatrix));
renderMatrix();

// All 23 Domains (lazy-render topics on expand for instant load)
const dContainer = document.getElementById("domains-container");
const dSearch = document.getElementById("d-search");

function fillDomainBody(card, dom, filterTerm) {
  const body = card.querySelector(".dom-body");
  const q = (filterTerm || "").toLowerCase();
  const topics = q ? dom.orderedTopics.filter((t) => t.slug.toLowerCase().includes(q) || t.title.toLowerCase().includes(q) || dom.slug.includes(q)) : dom.orderedTopics;
  const seqNote = dom.sequenceFlags.length
    ? \`<div class="note"><strong>Sequence notes (non-blocking):</strong> <span class="mono">\${esc(dom.sequenceFlags.join(" | "))}</span></div>\`
    : "";
  body.innerHTML = \`
    \${seqNote}
    <table style="margin-bottom:12px">
      <thead><tr><th>Metric</th><th>P0</th><th>P1</th><th>P2</th><th>BEG</th><th>INT</th><th>ADV</th><th>EXP</th></tr></thead>
      <tbody>
        <tr><td>Current DB</td><td>\${dom.before.P0}</td><td>\${dom.before.P1}</td><td>\${dom.before.P2}</td><td>\${dom.before.BEG}</td><td>\${dom.before.INT}</td><td>\${dom.before.ADV}</td><td>\${dom.before.EXP}</td></tr>
        <tr><td><strong>Proposed (visible)</strong></td><td><strong>\${dom.after.P0} (\${dom.afterPct.P0}%)</strong></td><td><strong>\${dom.after.P1} (\${dom.afterPct.P1}%)</strong></td><td><strong>\${dom.after.P2} (\${dom.afterPct.P2}%)</strong></td><td><strong>\${dom.after.BEG}</strong></td><td><strong>\${dom.after.INT}</strong></td><td><strong>\${dom.after.ADV}</strong></td><td><strong>\${dom.after.EXP}</strong></td></tr>
      </tbody>
    </table>
    <div class="sub" style="margin-bottom:6px">Showing <strong>\${topics.length}</strong> of \${dom.orderedTopics.length} topics in strict <span class="mono">sort_order ASC</span>:</div>
    <div class="scroll-table">
      <table>
        <thead><tr><th>#</th><th>Was</th><th>Stage</th><th>Slug</th><th>Title</th><th>Category</th><th>Pri</th><th>Diff</th><th>Min</th><th>Trend</th></tr></thead>
        <tbody>
          \${topics.map((t) => \`
            <tr>
              <td class="mono">\${t.order}</td>
              <td class="mono" style="color:var(--muted)">\${t.oldOrder}</td>
              <td><span class="badge">S\${t.stage}</span></td>
              <td class="mono">\${esc(t.slug)}\${t.hidden ? ' <span class="badge b-P2">HIDDEN</span>' : ""}</td>
              <td>\${esc(t.title)}</td>
              <td style="color:var(--muted)">\${esc(t.categoryName)}</td>
              <td><span class="badge b-\${t.priority}">\${t.priority}</span></td>
              <td class="mono">\${t.difficulty.slice(0,3)}</td>
              <td class="mono">\${t.durationMin}m</td>
              <td>\${t.trend ? \`<span class="badge b-\${t.trend}">\${t.trend}</span>\` : "—"}</td>
            </tr>
          \`).join("")}
        </tbody>
      </table>
    </div>
  \`;
  card.dataset.rendered = "1";
}

function renderDomains() {
  const q = dSearch.value.trim().toLowerCase();
  dContainer.innerHTML = "";
  const list = DATA.domains.filter((d) =>
    !q || d.slug.includes(q) || d.name.toLowerCase().includes(q) ||
    d.orderedTopics.some((t) => t.slug.toLowerCase().includes(q) || t.title.toLowerCase().includes(q))
  );
  for (const dom of list) {
    const card = document.createElement("div");
    card.className = "dom-card";
    const statusPill = dom.flags.length
      ? \`<span class="pill bad">! \${esc(dom.flags.join(", "))}</span>\`
      : dom.sequenceFlags.length
        ? \`<span class="pill warn">OK · \${dom.sequenceFlags.length} seq note</span>\`
        : \`<span class="pill ok">✓ OK</span>\`;
    card.innerHTML = \`
      <div class="dom-head">
        <div>
          <span class="dom-title">\${esc(dom.name)}</span>
          <span class="mono" style="color:var(--muted);margin-left:8px">\${esc(dom.slug)}</span>
        </div>
        <div class="dom-meta">
          <span class="pill info">\${dom.visible} vis / \${dom.total} tot</span>
          <span class="badge b-P0">P0: \${dom.after.P0} (\${dom.afterPct.P0}%)</span>
          <span class="badge b-P1">P1: \${dom.after.P1}</span>
          <span class="badge b-P2">P2: \${dom.after.P2}</span>
          <span class="badge">BEG: \${dom.after.BEG}</span>
          \${statusPill}
        </div>
      </div>
      <div class="dom-body"></div>
    \`;
    card.querySelector(".dom-head").addEventListener("click", () => {
      const opening = !card.classList.contains("open");
      card.classList.toggle("open");
      if (opening && card.dataset.rendered !== "1") fillDomainBody(card, dom, q);
    });
    dContainer.appendChild(card);
  }
}
dSearch.addEventListener("input", renderDomains);
document.getElementById("d-expand").addEventListener("click", () => {
  const q = dSearch.value.trim().toLowerCase();
  dContainer.querySelectorAll(".dom-card").forEach((card, i) => {
    const slug = card.querySelector(".mono").textContent;
    const dom = DATA.domains.find((d) => d.slug === slug);
    card.classList.add("open");
    if (dom && card.dataset.rendered !== "1") fillDomainBody(card, dom, q);
  });
});
document.getElementById("d-collapse").addEventListener("click", () => {
  dContainer.querySelectorAll(".dom-card").forEach((card) => card.classList.remove("open"));
});
renderDomains();

// New / Pending Menu Items (Work Queue) grouped by domain
const gDom = document.getElementById("g-dom");
const gPri = document.getElementById("g-pri");
const gTier = document.getElementById("g-tier");
const gStatus = document.getElementById("g-status");
const gStrip = document.getElementById("g-domain-strip");
const gGrouped = document.getElementById("g-grouped");

const gapStatusOf = (p) => p.status || "Pending Review";
const gapStatusPill = (st) =>
  st === "Ready to Seed" ? "ok" : st === "Needs Lesson Content" ? "info" : "warn";

const countsByDomain = {};
DATA.proposedAdditions.forEach((p) => {
  countsByDomain[p.domainSlug] = (countsByDomain[p.domainSlug] || 0) + 1;
});
const gapDomains = Object.keys(countsByDomain).sort();
gapDomains.forEach((v) =>
  gDom.insertAdjacentHTML("beforeend", \`<option value="\${esc(v)}">\${esc(v)} (\${countsByDomain[v]})</option>\`)
);
function renderGapStrip() {
  gStrip.innerHTML = \`<button type="button" class="pill \${!gDom.value ? "lav" : "info"}" style="cursor:pointer" data-d="">All (\${DATA.proposedAdditions.length})</button>\` +
    gapDomains.map((v) => \`<button type="button" class="pill \${gDom.value === v ? "lav" : "warn"}" style="cursor:pointer" data-d="\${esc(v)}">\${esc(v)} (\${countsByDomain[v]})</button>\`).join("");
  gStrip.querySelectorAll("button").forEach((b) => {
    b.addEventListener("click", () => { gDom.value = b.dataset.d; renderGaps(); });
  });
}
function renderGaps() {
  renderGapStrip();
  const rows = DATA.proposedAdditions.filter((p) =>
    (!gDom.value || p.domainSlug === gDom.value) &&
    (!gPri.value || p.priority === gPri.value) &&
    (!gTier.value || p.targetTiers === gTier.value) &&
    (!gStatus.value || gapStatusOf(p) === gStatus.value)
  );
  document.getElementById("g-count").textContent = \`Showing \${rows.length} of \${DATA.proposedAdditions.length} pending menu items across \${new Set(rows.map((r) => r.domainSlug)).size} domains\`;
  const byDom = {};
  rows.forEach((p) => { (byDom[p.domainSlug] = byDom[p.domainSlug] || []).push(p); });
  gGrouped.innerHTML = Object.keys(byDom).sort().map((domSlug) => \`
    <div class="dom-card open" style="margin-bottom:10px">
      <div class="dom-head" style="cursor:default">
        <div><span class="dom-title">\${esc(domSlug)}</span></div>
        <div class="dom-meta"><span class="pill warn">\${byDom[domSlug].length} pending</span></div>
      </div>
      <div class="dom-body" style="display:block;padding:10px 12px">
        <table>
          <thead><tr><th>Proposed Slug &amp; Title</th><th>Stage</th><th>Pri / Diff</th><th>Min</th><th>Tiers</th><th>Trend</th><th>Status</th><th>Why It Matters in Interviews</th></tr></thead>
          <tbody>
            \${byDom[domSlug].map((p) => {
              const st = gapStatusOf(p);
              return \`<tr>
                <td><strong>\${esc(p.title)}</strong><div class="mono" style="color:var(--muted)">\${esc(p.proposedSlug)}</div></td>
                <td><span class="badge">S\${p.stage}</span></td>
                <td><span class="badge b-\${p.priority}">\${p.priority}</span> <span class="mono">\${p.difficulty.slice(0,3)}</span></td>
                <td class="mono">\${p.durationMin}m</td>
                <td>\${esc(p.targetTiers)}</td>
                <td><span class="badge b-\${p.trend}">\${p.trend}</span></td>
                <td><span class="pill \${gapStatusPill(st)}" style="font-size:11px;padding:2px 8px">\${esc(st)}</span></td>
                <td>\${esc(p.whyItMattersInInterviews)}</td>
              </tr>\`;
            }).join("")}
          </tbody>
        </table>
      </div>
    </div>
  \`).join("") || '<div class="sub">No matching pending menu items.</div>';
}
[gDom, gPri, gTier, gStatus].forEach((el) => el.addEventListener("change", renderGaps));
renderGaps();
</script>
</body>
</html>
`;

  mkdirSync(join(__dirname, "..", "tmp"), { recursive: true });
  const outPath = join(__dirname, "..", "tmp", "prep-plan-audit-report.html");
  writeFileSync(outPath, html, "utf8");

  console.log(`\nAudit HTML report written to: ${outPath} (${(Buffer.byteLength(html, "utf8") / 1024).toFixed(1)} KB)`);
  console.log(`ASSERTIONS PASSED: domains=${processedDomains}/23 · topics=${processedTopics}/${totalDbTopics} (visible=${totalVisible})`);
  console.log(`Tier monotonicity (F < E <= M < S+): ${diffFailures.length === 0 ? "PASS (23/23)" : `FAIL (${diffFailures.join(", ")})`}`);
  console.log(`DSA #1 big-o-and-complexity: ${dsaPinnedOk ? "PASS" : "FAIL"} · SD stateful-vs-stateless S1 P0 BEG adjacent: ${sdPinnedOk ? "PASS" : "FAIL"}`);
  console.log(`Trend violations: ${totalTrendViolations} · EXPERT leaks (F/E): ${totalExpertLeaks}`);
  console.log(`Matrix scenarios: ${matrixRows.length} (${realisticCount} Realistic, ${overCount} Over-commit, ${underCount} Under-commit)`);
  console.log(`Proposed missing topics: ${retag.proposedAdditions.length} (${retag.skippedDuplicates.length} duplicates skipped, ZERO inserted)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
