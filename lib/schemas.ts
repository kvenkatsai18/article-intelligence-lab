import { z } from "zod";

/**
 * Structured shapes Jev must return. Every field is a high-level label or a short
 * description in Jev's own words. There is deliberately NO field for verbatim text,
 * so the model has nowhere to put copied sentences.
 */

export const OPENING_TYPES = [
  "anecdote", "problem-statement", "statistic", "question", "news-hook",
  "bold-claim", "scenario", "definition", "other",
] as const;
export const THESIS_LOCATIONS = ["opening", "early", "middle", "late", "implicit", "unclear"] as const;
export const ARGUMENT_TYPES = [
  "thought-leadership", "how-to", "listicle", "case-study", "trend-analysis",
  "opinion", "explainer", "interview-based", "other",
] as const;
export const READER_ORIENTATIONS = ["executive", "practitioner", "founder", "general", "technical", "other"] as const;
export const CONCLUSION_TYPES = [
  "call-to-action", "summary", "forward-looking", "reframe", "question", "actionable-steps", "other",
] as const;

/** Labels only. Jev answers typed questions, so there is no free-text field to copy article wording into. */
export interface ArticleAnalysis {
  structure: {
    openingType: (typeof OPENING_TYPES)[number];
    thesisLocation: (typeof THESIS_LOCATIONS)[number];
    /** Counted from headings in code; null when the accessible text has no heading markup. */
    majorSectionCount: number | null;
  };
  editorial: {
    argumentType: (typeof ARGUMENT_TYPES)[number];
    usesStatistics: boolean;
    usesResearchCitations: boolean;
    usesExamples: boolean;
    usesExpertQuotes: boolean;
    usesPersonalExperience: boolean;
    usesActionableAdvice: boolean;
    readerOrientation: (typeof READER_ORIENTATIONS)[number];
    conclusionType: (typeof CONCLUSION_TYPES)[number];
  };
  writing: {
    paragraphDensity: "short" | "medium" | "long";
    headingUsage: "none" | "few" | "moderate" | "heavy";
    usesQuestions: boolean;
    firstPerson: "none" | "occasional" | "frequent";
    technicalDetail: "low" | "medium" | "high";
  };
  confidence: "low" | "medium" | "high";
  confidenceNote: string;
}

export const DraftQuerySchema = z.object({
  topic: z.string().describe("The topic of the draft in one short phrase."),
  keyTerms: z.array(z.string()).max(6).describe("Up to 6 search key terms."),
});

const PatternInsight = z.object({
  title: z.string(),
  dimension: z.enum(["opening", "structure", "evidence", "conclusion", "argument", "publication"]),
  observed: z.string().describe("What the supplied counts show. Cite only supplied numbers."),
  recommendation: z.string().describe("What to consider for the user's topic. Must not promise acceptance."),
});

export const PatternInterpretationSchema = z.object({
  patterns: z.array(PatternInsight).min(3).max(12),
  publicationDifferences: z.array(z.string()).describe("Observed differences between publications, only if the data supports it. Empty array if not enough data."),
  caveats: z.array(z.string()),
});
export type PatternInterpretation = z.infer<typeof PatternInterpretationSchema>;

export const BlueprintSchema = z.object({
  workingTitleDirections: z.array(z.string()).min(3).max(5).describe("Headline approaches for the user's topic. Original, not copied."),
  centralThesis: z.string(),
  targetAudience: z.string(),
  mainArgument: z.string(),
  supportingArguments: z.array(z.string()),
  opening: z.object({
    purpose: z.string().describe("What the first 100-150 words should accomplish."),
    approach: z.string(),
    observedBasis: z.string().describe("Which supplied observed pattern this is based on."),
  }),
  sections: z.array(z.object({
    heading: z.string(),
    purpose: z.string(),
    keyArgument: z.string(),
    evidenceNeeded: z.array(z.string()),
  })).min(3),
  evidenceToCollect: z.array(z.string()),
  personalExperience: z.array(z.string()),
  counterarguments: z.array(z.string()),
  conclusion: z.object({ direction: z.string(), observedBasis: z.string() }),
  potentialWeaknesses: z.array(z.string()),
  factCheckChecklist: z.array(z.string()).describe("Claims the author must verify. Never invent statistics or sources."),
  publicationConsiderations: z.array(z.string()),
  draftGapAnalysis: z.object({
    alignments: z.array(z.string()),
    gaps: z.array(z.string()),
    suggestions: z.array(z.string()),
  }).optional().describe("Only when the user supplied a draft."),
});
export type Blueprint = z.infer<typeof BlueprintSchema>;
