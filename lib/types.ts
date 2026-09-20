import type { ArticleAnalysis, Blueprint, PatternInterpretation } from "./schemas";
import type { Aggregate } from "./patterns/aggregate";

export type AccessLevel = "full" | "partial" | "snippet-only";
export type AnalysisStatus = "pending" | "analyzed" | "skipped" | "failed";

export interface Article {
  id: string;
  title: string;
  publication: string;
  author?: string;
  url: string;
  publishedDate?: string;
  /** Text available to the system. May be truncated or only a snippet. */
  content: string;
  contentWords: number;
  accessLevel: AccessLevel;
  summary: string;
  /** Where the article was discovered (search provider). */
  source: string;
  analysisStatus: AnalysisStatus;
  analysisNote?: string;
  analysis?: ArticleAnalysis;
}

export interface ResearchInput {
  topic: string;
  publication: string;
  otherPublicationDomain?: string;
  extraPublications: string[];
  articleCount: number;
  draft?: string;
}

export interface RunCounts {
  found: number;
  selected: number;
  analyzed: number;
  skipped: number;
  patterns: number;
}

export interface Run {
  id: string;
  createdAt: string;
  input: ResearchInput;
  queries: string[];
  articles: Article[];
  draftAnalysis?: ArticleAnalysis;
  aggregate?: Aggregate;
  interpretation?: PatternInterpretation;
  blueprint?: Blueprint;
  counts: RunCounts;
  status: "running" | "complete" | "failed";
  error?: string;
}

export type StageId = "search" | "collect" | "select" | "analyze" | "patterns" | "blueprint";

export type ProgressEvent =
  | { type: "stage"; stage: StageId; state: "active" | "done"; message: string; counts?: Partial<RunCounts> }
  | { type: "log"; message: string }
  | { type: "done"; runId: string }
  | { type: "error"; message: string };
