import "server-only";
import { experimental_evaluate as evaluate } from "ai";

/**
 * Jev is an EVALUATION model: it answers typed questions (choice / score / boolean)
 * about a piece of text. It does not write prose. It is used only for per-article
 * classification. Auth: AI_GATEWAY_API_KEY (server env only).
 */
export const JEV_MODEL = "typesafe-ai/jev";

export function requireGatewayKey() {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    throw new Error("AI_GATEWAY_API_KEY is not set. Add it to .env.local (see .env.example).");
  }
}

export async function jevEvaluate(state: string, questions: Parameters<typeof evaluate>[0]["questions"]) {
  requireGatewayKey();
  const res = await evaluate({ model: JEV_MODEL, state, questions });
  return res.answers as Record<string, { choice?: string; probability?: number; score?: number }>;
}
