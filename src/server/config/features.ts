/**
 * Feature switches, read on each call because Workers copy their variables into process.env per request.
 *
 * ENABLE_AI          every call to an AI service (Gemini, speech to text, text to speech). Off for MVP 1: setup still
 *                    saves everything and the candidate gets the default plan.
 * SHOW_ALL_FEATURES  turns on everything, for development (`npm run dev:full`). Never set it in production.
 */
const isOn = (name: string) => process.env[name] === "true";

export const allFeaturesShown = () => isOn("SHOW_ALL_FEATURES");

export const aiEnabled = () => allFeaturesShown() || isOn("ENABLE_AI");

/** Endpoints that are nothing without AI. While it is off they are refused, so no made-up scores are saved. */
const AI_ONLY_PATHS = [
  "/api/practice/submit",
  "/api/practice/session/submit",
  "/api/practice/session/turn",
  "/api/mock-interview/",
  "/api/ai-assessment/",
  "/api/voice/",
];

export const needsAi = (pathname: string) =>
  AI_ONLY_PATHS.some((p) => (p.endsWith("/") ? pathname.startsWith(p) : pathname === p));
