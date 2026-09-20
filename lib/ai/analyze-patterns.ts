import "server-only";
import { PatternInterpretationSchema, type ArticleAnalysis } from "../schemas";
import type { Aggregate } from "../patterns/aggregate";
import { writerObject } from "./writer";

export function interpretPatterns(input: { topic: string; targetPublication: string; aggregate: Aggregate; draftAnalysis?: ArticleAnalysis }) {
  const { aggregate: a } = input;
  // Send Jev only the computed counts. It interprets them; it does not re-count.
  const facts = JSON.stringify({ overall: strip(a), byPublication: a.byPublication, comparable: a.comparablePublications });
  return writerObject({
    schema: PatternInterpretationSchema,
    system: `You are given pattern counts computed by code from ${a.total} analyzed articles.
For each pattern: "observed" may cite ONLY numbers present in the data ("N of ${a.total}"); "recommendation" is separate advice for the user's topic.
Publication differences: only if a publication has enough analyzed articles (listed in "comparable"); otherwise return an empty array.
Never rank publications or say one is easier to get into.`,
    prompt: `User's topic: ${input.topic}
Target publication: ${input.targetPublication}
${input.draftAnalysis ? "The user also supplied a draft; do not mention it here.\n" : ""}
PATTERN DATA:
${facts}`,
  });
}

function strip(a: Aggregate) {
  const { byPublication: _b, comparablePublications: _c, ...rest } = a;
  void _b; void _c;
  return rest;
}
