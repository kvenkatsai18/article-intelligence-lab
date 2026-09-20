import type { Article } from "../types";

/**
 * Deterministic pattern counting. These numbers are computed in code from Jev's
 * per-article structured labels, so every "N of M" the UI shows is verifiable.
 */

export interface Freq { label: string; count: number }
export interface Slice {
  total: number;
  opening: Freq[];
  thesis: Freq[];
  argument: Freq[];
  conclusion: Freq[];
  reader: Freq[];
  evidence: Freq[];
  writing: { paragraphDensity: Freq[]; headingUsage: Freq[]; firstPerson: Freq[]; technicalDetail: Freq[]; usesQuestions: number };
  sections: { median: number; min: number; max: number; histogram: Freq[] };
  medianWords: number;
}
export interface Aggregate extends Slice {
  byPublication: Record<string, Slice>;
  /** Publications with enough analyzed articles for a fair comparison. */
  comparablePublications: string[];
}

export const MIN_FOR_COMPARISON = 3;

function tally(values: string[]): Freq[] {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
}
function median(nums: number[]): number {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}
function bucket(n: number): string {
  if (n <= 3) return "1–3 sections";
  if (n <= 5) return "4–5 sections";
  if (n <= 7) return "6–7 sections";
  return "8+ sections";
}

function slice(articles: Article[]): Slice {
  const a = articles.flatMap((x) => (x.analysis ? [{ x, an: x.analysis }] : []));
  const ed = a.map((i) => i.an.editorial);
  const count = (pred: (e: (typeof ed)[number]) => boolean) => ed.filter(pred).length;
  const secs = a.flatMap((i) => (i.an.structure.majorSectionCount == null ? [] : [i.an.structure.majorSectionCount]));
  return {
    total: a.length,
    opening: tally(a.map((i) => i.an.structure.openingType)),
    thesis: tally(a.map((i) => i.an.structure.thesisLocation)),
    argument: tally(ed.map((e) => e.argumentType)),
    conclusion: tally(ed.map((e) => e.conclusionType)),
    reader: tally(ed.map((e) => e.readerOrientation)),
    evidence: [
      { label: "Statistics / data", count: count((e) => e.usesStatistics) },
      { label: "Research citations", count: count((e) => e.usesResearchCitations) },
      { label: "Examples", count: count((e) => e.usesExamples) },
      { label: "Expert quotes", count: count((e) => e.usesExpertQuotes) },
      { label: "Personal experience", count: count((e) => e.usesPersonalExperience) },
      { label: "Actionable advice", count: count((e) => e.usesActionableAdvice) },
    ],
    writing: {
      paragraphDensity: tally(a.map((i) => i.an.writing.paragraphDensity)),
      headingUsage: tally(a.map((i) => i.an.writing.headingUsage)),
      firstPerson: tally(a.map((i) => i.an.writing.firstPerson)),
      technicalDetail: tally(a.map((i) => i.an.writing.technicalDetail)),
      usesQuestions: a.filter((i) => i.an.writing.usesQuestions).length,
    },
    sections: {
      median: median(secs),
      min: secs.length ? Math.min(...secs) : 0,
      max: secs.length ? Math.max(...secs) : 0,
      histogram: tally(secs.map(bucket)),
    },
    // Accessible words only — may under-count articles we could only partly read.
    medianWords: median(a.filter((i) => i.x.accessLevel === "full").map((i) => i.x.contentWords)),
  };
}

export function aggregate(articles: Article[]): Aggregate {
  const analyzed = articles.filter((a) => a.analysis);
  const pubs = [...new Set(analyzed.map((a) => a.publication))];
  const byPublication: Record<string, Slice> = {};
  for (const p of pubs) byPublication[p] = slice(analyzed.filter((a) => a.publication === p));
  return {
    ...slice(analyzed),
    byPublication,
    comparablePublications: pubs.filter((p) => byPublication[p].total >= MIN_FOR_COMPARISON),
  };
}
