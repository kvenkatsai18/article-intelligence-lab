import "server-only";
import { z } from "zod";
import {
  ARGUMENT_TYPES, CONCLUSION_TYPES, DraftQuerySchema, OPENING_TYPES, READER_ORIENTATIONS, THESIS_LOCATIONS,
  type ArticleAnalysis,
} from "../schemas";
import type { Article } from "../types";
import { jevEvaluate } from "./jev";
import { writerObject } from "./writer";

const MAX_CHARS = 60000; // Jev context is 32K tokens; keep well inside it

const yes = (q: string) => ({ type: "boolean" as const, instructions: q });
const pick = (q: string, options: readonly string[], desc: Record<string, string> = {}) => ({
  type: "choice" as const,
  instructions: q,
  criteria: Object.fromEntries(options.map((o) => [o, desc[o] ?? o.replace(/-/g, " ")])),
});

const QUESTIONS = {
  openingType: pick("How does the article open (its first paragraphs)?", OPENING_TYPES),
  thesisLocation: pick("Where is the central thesis stated?", THESIS_LOCATIONS),
  argumentType: pick("What kind of article is this overall?", ARGUMENT_TYPES),
  readerOrientation: pick("Which reader is the article mainly written for?", READER_ORIENTATIONS),
  conclusionType: pick("How does the article conclude?", CONCLUSION_TYPES),
  paragraphDensity: pick("Typical paragraph length.", ["short", "medium", "long"]),
  headingUsage: pick("How much are headings/subheadings used?", ["none", "few", "moderate", "heavy"]),
  firstPerson: pick("How often does the author use first person (I/we)?", ["none", "occasional", "frequent"]),
  technicalDetail: pick("Level of technical detail.", ["low", "medium", "high"]),
  usesStatistics: yes("Does the article cite statistics or numerical data?"),
  usesResearchCitations: yes("Does it reference named research, studies or reports?"),
  usesExamples: yes("Does it use concrete examples or case illustrations?"),
  usesExpertQuotes: yes("Does it include quotes from experts or named people?"),
  usesPersonalExperience: yes("Does the author draw on their own personal experience?"),
  usesActionableAdvice: yes("Does it give concrete, actionable advice for the reader?"),
  usesQuestions: yes("Does the article use rhetorical or direct questions to the reader?"),
};

/** Count headings in markdown-style text (Tavily returns markdown). null if no markup to count. */
export function countSections(text: string): number | null {
  const n = (text.match(/^#{2,3}\s+\S/gm) ?? []).length;
  return n > 0 ? n : null;
}

export async function analyzeArticle(article: Pick<Article, "title" | "publication" | "content" | "accessLevel">): Promise<ArticleAnalysis> {
  const a = await jevEvaluate(
    `Publication: ${article.publication}\nTitle: ${article.title}\n\nARTICLE TEXT:\n${article.content.slice(0, MAX_CHARS)}`,
    QUESTIONS,
  );
  const c = <T extends string>(k: string) => a[k].choice as T;
  const b = (k: string) => (a[k].probability ?? 0) >= 0.5;
  return {
    structure: {
      openingType: c("openingType"),
      thesisLocation: c("thesisLocation"),
      majorSectionCount: countSections(article.content),
    },
    editorial: {
      argumentType: c("argumentType"),
      usesStatistics: b("usesStatistics"),
      usesResearchCitations: b("usesResearchCitations"),
      usesExamples: b("usesExamples"),
      usesExpertQuotes: b("usesExpertQuotes"),
      usesPersonalExperience: b("usesPersonalExperience"),
      usesActionableAdvice: b("usesActionableAdvice"),
      readerOrientation: c("readerOrientation"),
      conclusionType: c("conclusionType"),
    },
    writing: {
      paragraphDensity: c("paragraphDensity"),
      headingUsage: c("headingUsage"),
      usesQuestions: b("usesQuestions"),
      firstPerson: c("firstPerson"),
      technicalDetail: c("technicalDetail"),
    },
    confidence: article.accessLevel === "full" ? "high" : "medium",
    confidenceNote: article.accessLevel === "full" ? "" : "Based only on the accessible portion of the article.",
  };
}

/** Analyze the user's own draft with the same questions. */
export function analyzeDraft(draft: string) {
  return analyzeArticle({ title: "User draft", publication: "User draft", content: draft, accessLevel: "full" });
}

/** Turn a pasted draft into search terms (needs a text-generating model, not Jev). */
export function extractDraftQuery(draft: string): Promise<z.infer<typeof DraftQuerySchema>> {
  return writerObject({
    schema: DraftQuerySchema,
    system: "Extract the subject of the draft for use as web search terms. Do not copy sentences.",
    prompt: draft.slice(0, 8000),
  });
}
