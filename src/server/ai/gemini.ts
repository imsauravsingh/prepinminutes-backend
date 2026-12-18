import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import { aiEnabled } from "../config/features";

let client: GoogleGenAI | null = null;

/** The only way to reach Gemini. It refuses while ENABLE_AI is off, and needs the key only when it is on. */
export const ai = {
  get models(): GoogleGenAI["models"] {
    if (!aiEnabled()) throw new Error("AI_DISABLED: set ENABLE_AI=\"true\" to allow AI calls.");
    if (!process.env.GEMINI_API_KEY) {
      throw new Error("MISSING_CONFIG: GEMINI_API_KEY is not defined in environment.");
    }
    client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    return client.models;
  },
};

/**
 * Generates 1,536-dimensional vector embedding for pgvector storage using Matryoshka reduction.
 */
export async function generate1536Embedding(text: string): Promise<number[]> {
  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: {
      outputDimensionality: 1536,
    },
  });

  const values = response.embeddings?.[0]?.values;
  if (!values) {
    throw new Error(
      "GEMINI_ERROR: Failed to retrieve embedding values from Gemini API."
    );
  }

  return values;
}
