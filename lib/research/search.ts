import "server-only";
import { tavily } from "@tavily/core";

export interface SearchHit {
  title: string;
  url: string;
  snippet: string;
  score: number;
  publishedDate?: string;
  rawContent?: string;
}

/** Swap this interface to use Brave, Exa, etc. without touching the pipeline. */
export interface SearchProvider {
  name: string;
  search(query: string, opts: { domain: string; maxResults: number }): Promise<SearchHit[]>;
}

export const tavilyProvider: SearchProvider = {
  name: "Tavily",
  async search(query, { domain, maxResults }) {
    const apiKey = process.env.TAVILY_API_KEY;
    if (!apiKey) throw new Error("TAVILY_API_KEY is not set. Add it to .env.local (see .env.example).");
    const client = tavily({ apiKey });
    const res = await client.search(query, {
      searchDepth: "basic",
      maxResults,
      includeDomains: [domain],
      includeDomainsMode: "restrict",
      includeRawContent: "markdown",
    });
    return res.results.map((r) => ({
      title: r.title,
      url: r.url,
      snippet: r.content,
      score: r.score,
      publishedDate: r.publishedDate || undefined,
      rawContent: r.rawContent || undefined,
    }));
  },
};
