/**
 * Shape check for Learn-tab lessons stored in topic_lessons.content (Format Version 2).
 * Mirrors the frontend's Lesson type (src/components/lessons/types.ts in prep-in-minutes).
 * Used by the seed script (reject before saving), Admin save/publish, and public API.
 */
import { z } from "zod";
import { sanitizeLessonContent } from "./sanitize";

const Tone = z.enum(["good", "bad", "warn"]);
const RpTone = z.enum(["ok", "bad", "warn", "info"]);
const Metric = z.union([z.tuple([z.string()]), z.tuple([z.string(), Tone])]);

/** Known rules modules in the frontend (lesson.config.rules). */
export const RULES_IDS = [
  "intro-system-design",
  "load-balancers",
  "requirements",
  "estimation",
  "client-server",
  "dns",
  "http",
  "caching",
  "scaling",
  "availability",
] as const;

const Node = z
  .object({
    id: z.string().min(1),
    shape: z
      .enum(["box", "hex", "cyl", "crowd", "people", "cars", "laptop", "phone", "zone", "panel", "queue", "topic", "ring"])
      .optional(),
    u: z.number(),
    v: z.number(),
  })
  .passthrough();

const Link = z.object({ a: z.string(), b: z.string() }).passthrough();
const Flow = z
  .object({
    from: z.string(),
    to: z.string(),
    kind: z.enum(["request", "response", "lookup", "slow", "heavy", "health", "fail"]),
  })
  .passthrough();

const Card = z.object({ id: z.string(), text: z.string() }).passthrough();
const Column = z.object({ id: z.string(), label: z.string() }).passthrough();
const Board = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("sort"),
    prompt: z.string().optional(),
    columns: z.array(Column).min(1),
    cards: z.array(Card).min(1),
  }),
  z.object({
    mode: z.literal("columns"),
    prompt: z.string().optional(),
    columns: z.array(Column).min(1),
    cards: z.array(Card),
    compare: z
      .object({
        rows: z.array(z.string()).optional(),
        reveal: z.boolean().optional(),
        guided: z.boolean().optional(),
        notes: z.array(z.string()).optional(),
        summary: z.object({ title: z.string(), points: z.array(z.string()) }).optional(),
      })
      .passthrough()
      .optional(),
  }),
  z.object({ mode: z.literal("flip"), prompt: z.string().optional(), cards: z.array(Card).min(1) }),
  z.object({
    mode: z.literal("brief"),
    prompt: z.string().optional(),
    what: z.string(),
    example: z.object({ from: z.string(), to: z.string() }).optional(),
    jobs: z.array(z.object({ label: z.string(), text: z.string() })),
    scope: z.object({ inc: z.array(z.string()), exc: z.array(z.string()) }).optional(),
    cards: z.array(z.record(z.unknown())),
  }),
  z.object({
    mode: z.literal("pick"),
    guided: z.boolean().optional(),
    prompt: z.string().optional(),
    options: z
      .array(z.object({ id: z.string(), label: z.string(), rows: z.array(z.array(z.string())) }).passthrough())
      .min(1),
    start: z.string().nullable().optional(),
  }),
]);

const FlowOverview = z.object({
  buttonLabel: z.string().optional(),
  title: z.string().min(1),
  subtitle: z.string().optional(),
  chain: z.array(z.string()).optional(),
  items: z
    .array(
      z.object({
        badge: z.string().optional(),
        label: z.string().min(1),
        detail: z.string().min(1),
        tone: RpTone.optional(),
      })
    )
    .min(1),
});

const SceneMoment = z
  .object({
    label: z.string().min(1),
    text: z.string().min(1),
    html: z.boolean().optional(),
  })
  .passthrough();

const Scene = z
  .object({
    kind: z.string().min(1),
    fill: z.boolean().optional(),
    expand: z.boolean().optional(),
    promoteMoment: z.boolean().optional(),
    sectionLabel: z.string().optional(),
    moments: z.array(SceneMoment).min(1),
  })
  .passthrough();

const FocusView = z
  .object({
    show: z.array(z.string()).optional(),
    flows: z.array(Flow).optional(),
    badges: z.record(z.unknown()).optional(),
    state: z.record(z.unknown()).optional(),
    captions: z.record(z.string()).optional(),
    metrics: z.record(Metric).optional(),
    explains: z.string().optional(),
  })
  .passthrough();

const StepFocus = z
  .object({
    id: z.string().min(1),
    label: z.string().min(1),
    title: z.string().optional(),
    view: FocusView,
    text: z.string().min(1),
    html: z.boolean().optional(),
  })
  .passthrough();

const Step = z
  .object({
    short: z.string().min(1),
    tag: z.enum(["PROBLEM", "TECHNIQUE", "SOLUTION", "RECAP"]),
    title: z.string().min(1),
    sectionLabel: z.string().optional(),
    show: z.array(z.string()).default([]),
    flows: z.array(Flow).optional(),
    metrics: z.record(Metric).default({}),
    text: z.array(z.string()).default([]),
    note: z
      .object({ type: z.enum(["tip", "insight", "warn", "next"]), title: z.string(), text: z.string() })
      .optional(),
    learned: z.number().int().min(0),
    promoteFocus: z.boolean().optional(),
    autoPlay: z.boolean().optional(),
    zoom: z.number().positive().optional(),
    explains: z.string().optional(),
    flowOverview: FlowOverview.optional(),
    focus: z.array(StepFocus).optional(),
    scene: Scene.optional(),
    board: Board.optional(),
    overview: z.record(z.unknown()).optional(),
  })
  .passthrough();

export const LessonSchema = z
  .object({
    slug: z.string().min(1),
    title: z.string().min(1),
    subtitle: z.string(),
    level: z.string(),
    minutes: z.number().positive(),
    nodes: z.array(Node).default([]),
    links: z.array(Link).default([]),
    metricsSpec: z
      .array(z.object({ id: z.string(), label: z.string(), icon: z.string().optional() }))
      .default([]),
    learn: z.array(z.string()).min(1),
    steps: z.array(Step).min(1),
    config: z
      .object({
        rules: z.string().min(1),
        controls: z.array(z.object({ id: z.string(), kind: z.string() }).passthrough()),
      })
      .passthrough()
      .optional(),
    noLegend: z.boolean().optional(),
  })
  .passthrough()
  .superRefine((L, ctx) => {
    const ids = new Set(L.nodes.map((n) => n.id));
    const metricIds = new Set(L.metricsSpec.map((m) => m.id));
    const bad = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });

    if (ids.size !== L.nodes.length) bad(["nodes"], "duplicate node id");
    L.links.forEach((l, i) =>
      [l.a, l.b].forEach((id) => !ids.has(id) && bad(["links", i], `unknown node "${id}"`))
    );

    L.steps.forEach((s, i) => {
      s.show.forEach((id) => !ids.has(id) && bad(["steps", i, "show"], `unknown node "${id}"`));
      s.flows?.forEach((f, j) =>
        [f.from, f.to].forEach((id) => !ids.has(id) && bad(["steps", i, "flows", j], `unknown node "${id}"`))
      );
      if (s.explains && !ids.has(s.explains)) {
        bad(["steps", i, "explains"], `unknown explains node "${s.explains}"`);
      }
      Object.keys(s.metrics).forEach((k) => !metricIds.has(k) && bad(["steps", i, "metrics", k], `unknown metric "${k}"`));

      s.scene?.moments.forEach((m, j) => {
        if (!m.html && /<span\s+class="rp-pill"/.test(m.text)) {
          bad(["steps", i, "scene", "moments", j, "html"], "rp-pill HTML requires html: true");
        }
        if (m.html && m.text.includes("`")) {
          bad(["steps", i, "scene", "moments", j, "text"], "literal backtick found inside HTML text");
        }
      });

      s.focus?.forEach((f, j) => {
        if (f.view.explains && !ids.has(f.view.explains)) {
          bad(["steps", i, "focus", j, "view", "explains"], `unknown explains node "${f.view.explains}"`);
        }
        if (!f.html && /<span\s+class="rp-pill"/.test(f.text)) {
          bad(["steps", i, "focus", j, "html"], "rp-pill HTML requires html: true");
        }
        if (f.html && f.text.includes("`")) {
          bad(["steps", i, "focus", j, "text"], "literal backtick found inside HTML text");
        }
      });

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

/** Validates AND sanitizes all `html: true` fields before persisting or serving. */
export function validateAndSanitizeLesson(content: unknown): { ok: true; data: LessonContent } | { ok: false; errors: string[] } {
  const parsed = LessonSchema.safeParse(content);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`),
    };
  }
  return { ok: true, data: sanitizeLessonContent(parsed.data) };
}
