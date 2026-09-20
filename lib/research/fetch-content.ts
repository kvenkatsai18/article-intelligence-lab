import "server-only";
import { JSDOM } from "jsdom";
import { Readability } from "@mozilla/readability";
import type { AccessLevel } from "../types";

export const FULL_WORDS = 600;
export const MIN_ANALYZE_WORDS = 250;

export const wordCount = (s: string) => (s.trim() ? s.trim().split(/\s+/).length : 0);

export function accessFor(words: number): AccessLevel {
  return words >= FULL_WORDS ? "full" : words >= MIN_ANALYZE_WORDS ? "partial" : "snippet-only";
}

/**
 * Plain public fetch + Readability extraction. This does NOT bypass paywalls or
 * bot protection: if the page only serves a teaser, we keep the teaser and the
 * article is marked partial / snippet-only.
 */
export async function fetchReadable(url: string): Promise<{ text: string; byline?: string } | null> {
  try {
    const res = await fetch(url, {
      headers: { "user-agent": "ArticleIntelligenceLab/0.1 (editorial research)", accept: "text/html" },
      signal: AbortSignal.timeout(12000),
      redirect: "follow",
    });
    if (!res.ok) return null;
    const dom = new JSDOM(await res.text(), { url });
    const parsed = new Readability(dom.window.document).parse();
    if (!parsed?.textContent) return null;
    return { text: parsed.textContent.replace(/\n{3,}/g, "\n\n").trim(), byline: parsed.byline?.trim() || undefined };
  } catch {
    return null;
  }
}

const NON_ARTICLE = /\/(tag|tags|topic|topics|people|author|authors|video|videos|podcast|podcasts|category|search|newsletter|events?)\/?(\/|$)/i;
/** Sponsored/brand content is not editorial, so it would distort editorial patterns. */
export const isSponsored = (title: string) => /sponsor(ed)?\s+(content|post)|paid\s+(post|content)|brand\s?voice|partner\s+content|advertorial/i.test(title);

export function looksLikeArticle(url: string): boolean {
  try {
    const { pathname } = new URL(url);
    const parts = pathname.split("/").filter(Boolean);
    return parts.length >= 1 && !NON_ARTICLE.test(pathname) && pathname.length > 12;
  } catch {
    return false;
  }
}
