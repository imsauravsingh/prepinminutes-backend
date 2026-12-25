/**
 * Strictly allowlisted HTML sanitizer for lesson right-panel cards (`html: true`).
 * Permits only safe formatting & `rp-*` card markup; strips scripts, event handlers,
 * inline styles, links, and any unexpected tags/attributes to prevent XSS.
 */

const ALLOWED_TAGS = new Set([
  "div",
  "span",
  "small",
  "b",
  "strong",
  "i",
  "em",
  "code",
  "br",
  "p",
  "ul",
  "ol",
  "li",
]);

const ALLOWED_ATTRS = new Set(["class", "data-kind", "data-tone", "aria-hidden"]);

const ALLOWED_CLASSES = new Set([
  "rp-pill",
  "rp-flow",
  "rp-card",
  "rp-out-ok",
  "rp-out-bad",
  "rp-out-warn",
]);

const ALLOWED_DATA_KINDS = new Set(["what", "why", "good", "bad", "tip"]);
const ALLOWED_DATA_TONES = new Set(["ok", "bad", "warn", "info"]);

function escapeText(str: string): string {
  return str.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function sanitizeAttrs(rawAttrs: string): string {
  const kept: string[] = [];
  const attrRe = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let m: RegExpExecArray | null;
  while ((m = attrRe.exec(rawAttrs)) !== null) {
    const name = m[1].toLowerCase();
    const val = (m[2] ?? m[3] ?? m[4] ?? "").trim();
    if (!ALLOWED_ATTRS.has(name)) continue;
    if (name === "class") {
      const classes = val.split(/\s+/).filter((c) => ALLOWED_CLASSES.has(c));
      if (classes.length) kept.push(`class="${classes.join(" ")}"`);
    } else if (name === "data-kind") {
      if (ALLOWED_DATA_KINDS.has(val)) kept.push(`data-kind="${val}"`);
    } else if (name === "data-tone") {
      if (ALLOWED_DATA_TONES.has(val)) kept.push(`data-tone="${val}"`);
    } else if (name === "aria-hidden") {
      if (val === "true" || val === "false") kept.push(`aria-hidden="${val}"`);
    }
  }
  return kept.length ? " " + kept.join(" ") : "";
}

/** Sanitize a single HTML fragment string against the strict allowlist. */
export function sanitizeLessonHtmlFragment(input: string): string {
  if (!input) return "";
  // Drop dangerous container elements along with their inner bodies first.
  const withoutDangerous = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<\s*(script|style|iframe|object|embed|svg|math|noscript|template)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");

  // Walk tags and keep only strictly allowlisted tags + safe attributes.
  const tagRe = /<\s*(\/?)\s*([a-zA-Z0-9-]+)([^>]*)>/g;
  let out = "";
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(withoutDangerous)) !== null) {
    out += escapeText(withoutDangerous.slice(lastIndex, match.index));
    const isClose = match[1] === "/";
    const tag = match[2].toLowerCase();
    const attrs = match[3] || "";
    if (ALLOWED_TAGS.has(tag)) {
      if (tag === "br") {
        out += "<br />";
      } else if (isClose) {
        out += `</${tag}>`;
      } else {
        out += `<${tag}${sanitizeAttrs(attrs)}>`;
      }
    }
    lastIndex = tagRe.lastIndex;
  }
  out += escapeText(withoutDangerous.slice(lastIndex));
  return out;
}

/** Deep-clone a lesson JSON object and sanitize every `html: true` text field. */
export function sanitizeLessonContent<T>(lesson: T): T {
  const clone = structuredClone(lesson) as Record<string, unknown>;
  const steps = Array.isArray(clone.steps) ? (clone.steps as Array<Record<string, unknown>>) : [];
  for (const step of steps) {
    const scene = step.scene as Record<string, unknown> | undefined;
    if (scene && Array.isArray(scene.moments)) {
      for (const m of scene.moments as Array<Record<string, unknown>>) {
        if (m.html === true && typeof m.text === "string") {
          m.text = sanitizeLessonHtmlFragment(m.text);
        }
      }
    }
    if (Array.isArray(step.focus)) {
      for (const f of step.focus as Array<Record<string, unknown>>) {
        if (f.html === true && typeof f.text === "string") {
          f.text = sanitizeLessonHtmlFragment(f.text);
        }
      }
    }
  }
  return clone as T;
}
