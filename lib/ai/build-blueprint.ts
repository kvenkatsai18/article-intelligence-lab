import "server-only";
import { BlueprintSchema, type ArticleAnalysis, type PatternInterpretation } from "../schemas";
import type { Aggregate } from "../patterns/aggregate";
import { getProfile } from "../profiles";
import { writerObject } from "./writer";

export function buildBlueprint(input: {
  topic: string;
  publication: string;
  aggregate: Aggregate;
  interpretation: PatternInterpretation;
  draftAnalysis?: ArticleAnalysis;
}) {
  const profile = getProfile(input.publication);
  const documented = profile
    ? Object.entries(profile.fields).filter(([, f]) => f.value).map(([k, f]) => `${k}: ${f.value} (source: ${f.sourceUrl})`).join("\n")
    : "";
  return writerObject({
    schema: BlueprintSchema,
    system: `Create an ORIGINAL article blueprint for the user's topic, informed by the observed patterns.
It is a plan (purposes, arguments, evidence needed), not article prose. Do not write sentences meant to be pasted into the article.
"observedBasis" fields must point to a supplied pattern. Do not invent statistics, studies, or sources: in evidenceToCollect and factCheckChecklist, say what KIND of evidence to find, never cite specific numbers or sources.
publicationConsiderations may only use the documented requirements supplied (mention their source URLs); if none are supplied, say publication requirements were not verified.
${input.draftAnalysis ? "Include draftGapAnalysis comparing the user's draft analysis with the observed patterns." : "Omit draftGapAnalysis."}
Do not claim this guarantees acceptance.`,
    prompt: `Topic: ${input.topic}
Target publication: ${input.publication}

OBSERVED PATTERNS (from ${input.aggregate.total} analyzed articles):
${JSON.stringify(input.interpretation.patterns)}

TYPICAL SECTION COUNT: median ${input.aggregate.sections.median} (range ${input.aggregate.sections.min}–${input.aggregate.sections.max})
TYPICAL LENGTH (fully accessible articles): median ${input.aggregate.medianWords} words

DOCUMENTED PUBLICATION REQUIREMENTS:
${documented || "(none verified)"}
${input.draftAnalysis ? `\nUSER DRAFT ANALYSIS:\n${JSON.stringify(input.draftAnalysis)}` : ""}`,
  });
}
