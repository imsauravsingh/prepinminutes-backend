/**
 * Shape check for Learn-tab lessons stored in topic_lessons.content.
 * Mirrors the frontend's Lesson type (src/components/lessons/types.ts in the frontend repo).
 * Used by the seed script (reject before saving) and by the API (never serve a broken lesson).
 */
import { z } from "zod";

const Tone = z.enum(["good", "bad", "warn"]);
const Metric = z.union([z.tuple([z.string()]), z.tuple([z.string(), Tone])]);
/** Known rules modules in the frontend (lesson.config.rules). Add an id here when a new one ships. */
export const RULES_IDS = ["intro-system-design", "load-balancers", "requirements", "estimation"] as const;

const Node = z
  .object({
    id: z.string().min(1),
    shape: z.enum(["box", "hex", "cyl", "crowd", "laptop", "phone", "zone", "panel", "queue", "ring"]).optional(),
    u: z.number(),
    v: z.number(),
  })
  .passthrough();

const Link = z.object({ a: z.string(), b: z.string() }).passthrough();
const Flow = z
  .object({ from: z.string(), to: z.string(), kind: z.enum(["request", "response", "lookup", "slow", "heavy", "health", "fail"]) })
  .passthrough();

const Card = z.object({ id: z.string(), text: z.string() }).passthrough();
const Column = z.object({ id: z.string(), label: z.string() }).passthrough();
const Board = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("sort"), prompt: z.string().optional(), columns: z.array(Column).min(1), cards: z.array(Card).min(1) }),
  z.object({
    mode: z.literal("columns"),
    prompt: z.string().optional(),
    columns: z.array(Column).min(1),
    cards: z.array(Card),
    compare: z.object({ rows: z.array(z.string()).optional(), reveal: z.boolean().optional() }).optional(),
  }),
  z.object({ mode: z.literal("flip"), prompt: z.string().optional(), cards: z.array(Card).min(1) }),
  z.object({
    mode: z.literal("pick"),
    prompt: z.string().optional(),
    options: z.array(z.object({ id: z.string(), label: z.string(), rows: z.array(z.array(z.string())) }).passthrough()).min(1),
    start: z.string().optional(),
  }),
]);

const Step = z
  .object({
    short: z.string().min(1),
    tag: z.enum(["PROBLEM", "TECHNIQUE", "SOLUTION", "RECAP"]),
    title: z.string().min(1),
    show: z.array(z.string()),
    flows: z.array(Flow).optional(),
    metrics: z.record(Metric),
    text: z.array(z.string()).min(1),
    note: z.object({ type: z.enum(["tip", "insight", "warn", "next"]), title: z.string(), text: z.string() }).optional(),
    learned: z.number().int().min(0),
    board: Board.optional(),
  })
  .passthrough();

export const LessonSchema = z
  .object({
    slug: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string(),
    level: z.string(),
    minutes: z.number().positive(),
    nodes: z.array(Node),
    links: z.array(Link),
    metricsSpec: z.array(z.object({ id: z.string(), label: z.string(), icon: z.string().optional() })),
    learn: z.array(z.string()).min(1),
    steps: z.array(Step).min(1),
    config: z.object({ rules: z.enum(RULES_IDS), controls: z.array(z.object({ id: z.string(), kind: z.string() }).passthrough()) }).passthrough().optional(),
    noLegend: z.boolean().optional(),
  })
  .passthrough()
  .superRefine((L, ctx) => {
    const ids = new Set(L.nodes.map((n) => n.id));
    const metricIds = new Set(L.metricsSpec.map((m) => m.id));
    const bad = (path: (string | number)[], message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
    if (ids.size !== L.nodes.length) bad(["nodes"], "duplicate node id");
    L.links.forEach((l, i) => [l.a, l.b].forEach((id) => !ids.has(id) && bad(["links", i], `unknown node "${id}"`)));
    L.steps.forEach((s, i) => {
      s.show.forEach((id) => !ids.has(id) && bad(["steps", i, "show"], `unknown node "${id}"`));
      s.flows?.forEach((f, j) => [f.from, f.to].forEach((id) => !ids.has(id) && bad(["steps", i, "flows", j], `unknown node "${id}"`)));
      Object.keys(s.metrics).forEach((k) => !metricIds.has(k) && bad(["steps", i, "metrics", k], `unknown metric "${k}"`));
      if (s.board && "cards" in s.board && "columns" in s.board) {
        const cols = new Set(s.board.columns.map((c) => c.id));
        s.board.cards.forEach((c, j) => {
          const col = (c as { col?: string }).col;
          if (col && !cols.has(col)) bad(["steps", i, "board", "cards", j], `unknown column "${col}"`);
        });
      }
    });
  });

export type LessonContent = z.infer<typeof LessonSchema>;

/** Returns a list of readable problems, empty when the lesson is valid. */
export function checkLesson(content: unknown): string[] {
  const r = LessonSchema.safeParse(content);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
}
