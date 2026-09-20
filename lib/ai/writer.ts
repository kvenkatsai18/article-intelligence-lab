import "server-only";
import { generateText, Output } from "ai";
import { z } from "zod";
import { requireGatewayKey } from "./jev";

/**
 * Text-generating model for interpretation and blueprint (Jev cannot write prose).
 * Default is a free-tier model; set WRITER_MODEL (e.g. anthropic/claude-haiku-4.5) for higher quality.
 */
export const WRITER_MODEL = process.env.WRITER_MODEL || "inclusionai/ling-3.0-flash-fin";

/**
 * Cost guard. These models were confirmed at totalCost 0 in the AI Gateway logs, and each is pinned to the
 * provider that served it for free (the gateway may otherwise route to a paid provider).
 * Any other model is refused unless ALLOW_PAID_WRITER=1 is set on purpose.
 */
const FREE_WRITERS: Record<string, string[]> = {
  "inclusionai/ling-3.0-flash-fin": ["novita"],
  "poolside/laguna-s-2.1-free": ["poolside"],
};
const pinned = FREE_WRITERS[WRITER_MODEL];
function costGuard() {
  if (!pinned && process.env.ALLOW_PAID_WRITER !== "1") {
    throw new Error(`WRITER_MODEL "${WRITER_MODEL}" is not on the free list. Use a free model, or set ALLOW_PAID_WRITER=1 to allow charges.`);
  }
}
const providerOptions = pinned ? { gateway: { only: pinned } } : undefined;

export const GUARDRAILS = `You are an editorial research analyst. You study the STRUCTURE of published articles.
Hard rules:
- Never quote or closely paraphrase article text. Describe things at a high level.
- Never imitate, name-check, or describe any individual author's distinctive style.
- Never invent statistics, sources, quotes, studies, or article content. If something is unknown, say it is unknown.
- Never claim that following a pattern guarantees publication or acceptance. Do not rank publications.
- Keep OBSERVED (what the data shows) separate from RECOMMENDATION (what the user might consider).`;

/** Pull the first balanced JSON object out of model text (handles code fences and chatter). */
function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  if (start < 0) throw new Error("no JSON object in response");
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return JSON.parse(text.slice(start, i + 1));
  }
  throw new Error("unterminated JSON in response");
}

export async function writerObject<T>(opts: { schema: z.ZodType<T>; system?: string; prompt: string }): Promise<T> {
  requireGatewayKey();
  costGuard();
  const system = `${GUARDRAILS}${opts.system ? "\n\n" + opts.system : ""}`;

  // 1) Native structured output (works with most capable models).
  try {
    const { output } = await generateText({ model: WRITER_MODEL, providerOptions, system, prompt: opts.prompt, output: Output.object({ schema: opts.schema }) });
    return output as T;
  } catch (e) {
    // Account/auth problems affect every call: surface them instead of retrying.
    const msg = e instanceof Error ? e.message : String(e);
    if (/free tier|credit|api key|unauthorized|forbidden|quota|billing/i.test(msg)) throw e;
  }

  // 2) Fallback for models without structured-output support: ask for JSON in text, validate with the same schema.
  const jsonSchema = JSON.stringify(z.toJSONSchema(opts.schema));
  let lastError = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    const { text } = await generateText({
      model: WRITER_MODEL,
      providerOptions,
      system: `${system}\n\nRespond with ONE JSON object only, no markdown, matching this JSON Schema exactly:\n${jsonSchema}`,
      prompt: attempt ? `${opts.prompt}\n\nYour previous reply was invalid (${lastError}). Reply again with valid JSON only.` : opts.prompt,
    });
    try {
      return opts.schema.parse(extractJson(text));
    } catch (e) {
      lastError = (e instanceof Error ? e.message : String(e)).slice(0, 300);
    }
  }
  throw new Error(`Writer model (${WRITER_MODEL}) could not produce valid structured output: ${lastError}`);
}
