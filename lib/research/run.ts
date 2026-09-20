import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { Article, ProgressEvent, ResearchInput, Run } from "../types";
import { analyzeArticle, analyzeDraft, extractDraftQuery } from "../ai/analyze-article";
import { interpretPatterns } from "../ai/analyze-patterns";
import { buildBlueprint } from "../ai/build-blueprint";
import { aggregate } from "../patterns/aggregate";
import { saveRun } from "../store";
import { cleanDomain, findPublication, publicationFromUrl } from "./publications";
import { tavilyProvider, type SearchHit } from "./search";
import { accessFor, fetchReadable, isSponsored, looksLikeArticle, MIN_ANALYZE_WORDS, wordCount } from "./fetch-content";

/** Only the publication's editorial site: no subdomains like store./shop., and no other hosts. */
function onDomain(url: string, domain: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return host === domain;
  } catch {
    return false;
  }
}

type Emit = (e: ProgressEvent) => void;
const CONCURRENCY = 4;

async function pool<T>(items: T[], n: number, fn: (item: T) => Promise<void>) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) await fn(items[i++]);
  }));
}

export async function runResearch(input: ResearchInput, emit: Emit): Promise<Run> {
  const run: Run = {
    id: randomUUID().slice(0, 8),
    createdAt: new Date().toISOString(),
    input,
    queries: [],
    articles: [],
    counts: { found: 0, selected: 0, analyzed: 0, skipped: 0, patterns: 0 },
    status: "running",
  };

  try {
    // ---- 1. SEARCH -------------------------------------------------------
    const targetDomain = findPublication(input.publication)?.domain ?? cleanDomain(input.otherPublicationDomain ?? "");
    if (!targetDomain) throw new Error("Choose a publication (or enter a domain for “Other”).");
    const targets = [
      { name: input.publication === "Other" ? publicationFromUrl("https://" + targetDomain) : input.publication, domain: targetDomain, primary: true },
      ...input.extraPublications
        .map((n) => findPublication(n))
        .filter((p): p is NonNullable<typeof p> => !!p && p.domain !== targetDomain)
        .map((p) => ({ name: p.name, domain: p.domain, primary: false })),
    ];

    let subject = input.topic;
    let terms: string[] = [];
    if (input.draft) {
      emit({ type: "stage", stage: "search", state: "active", message: "Reading your draft to find the right search terms…" });
      const q = await extractDraftQuery(input.draft);
      subject = input.topic || q.topic;
      terms = q.keyTerms;
    }
    const queries = [subject, ...(terms.length ? [`${subject} ${terms.slice(0, 3).join(" ")}`] : []), `${subject} analysis and lessons`];
    run.queries = queries;

    const hits = new Map<string, SearchHit & { publication: string; primary: boolean }>();
    for (const t of targets) {
      emit({ type: "stage", stage: "search", state: "active", message: `Searching ${t.name} for “${subject}” articles…` });
      const qs = t.primary ? queries : queries.slice(0, 2);
      const results = await Promise.all(qs.map((q) =>
        tavilyProvider.search(q, { domain: t.domain, maxResults: Math.min(20, Math.max(10, input.articleCount)) }).catch((e) => {
          emit({ type: "log", message: `Search failed for ${t.name}: ${e instanceof Error ? e.message : e}` });
          if (String(e?.message ?? e).includes("TAVILY_API_KEY")) throw e;
          return [] as SearchHit[];
        })));
      for (const h of results.flat()) {
        if (!onDomain(h.url, t.domain) || !looksLikeArticle(h.url) || isSponsored(h.title) || hits.has(h.url)) continue;
        hits.set(h.url, { ...h, publication: t.name, primary: t.primary });
      }
    }
    run.counts.found = hits.size;
    emit({ type: "stage", stage: "search", state: "done", message: `Search finished across ${targets.length} publication(s).`, counts: { found: hits.size } });
    if (!hits.size) throw new Error("No articles were found. Try a broader topic or a different publication.");

    // ---- 2. COLLECT (get article text) ---------------------------------
    emit({ type: "stage", stage: "collect", state: "active", message: `Collecting article text for ${hits.size} candidates…` });
    const candidates: Article[] = [];
    await pool([...hits.values()], 6, async (h) => {
      let text = h.rawContent ?? "";
      let author: string | undefined;
      if (wordCount(text) < 600) {
        const fetched = await fetchReadable(h.url);
        if (fetched && wordCount(fetched.text) > wordCount(text)) { text = fetched.text; author = fetched.byline; }
      }
      if (!text) text = h.snippet;
      const words = wordCount(text);
      candidates.push({
        id: createHash("sha1").update(h.url).digest("hex").slice(0, 10),
        title: h.title,
        publication: h.publication,
        author,
        url: h.url,
        publishedDate: h.publishedDate,
        content: text,
        contentWords: words,
        accessLevel: accessFor(words),
        summary: h.snippet.slice(0, 280),
        source: `${tavilyProvider.name} search`,
        analysisStatus: "pending",
      });
    });
    const accessible = candidates.filter((c) => c.accessLevel !== "snippet-only").length;
    emit({ type: "stage", stage: "collect", state: "done", message: `${accessible} of ${candidates.length} articles have enough accessible text to analyze; the rest are paywalled or blocked.`, counts: { found: candidates.length } });

    // ---- 3. SELECT ---------------------------------------------------------
    emit({ type: "stage", stage: "select", state: "active", message: "Filtering for relevance, recency and substantial content…" });
    const rank = (a: Article) => (a.accessLevel === "full" ? 2 : a.accessLevel === "partial" ? 1 : 0);
    const meta = (a: Article) => hits.get(a.url)!;
    const sorted = [...candidates].sort((a, b) => rank(b) - rank(a) || meta(b).score - meta(a).score || (b.publishedDate ?? "").localeCompare(a.publishedDate ?? ""));
    const N = input.articleCount;
    const others = targets.filter((t) => !t.primary);
    const primaryQuota = others.length ? Math.ceil(N * 0.6) : N;
    const chosen: Article[] = [];
    const take = (list: Article[], k: number) => { for (const a of list) if (k > 0 && !chosen.includes(a)) { chosen.push(a); k--; } };
    take(sorted.filter((a) => meta(a).primary), primaryQuota);
    for (const o of others) take(sorted.filter((a) => a.publication === o.name), Math.ceil((N - primaryQuota) / others.length));
    take(sorted, N - chosen.length); // fill any shortfall
    run.articles = chosen.slice(0, N);
    run.counts.selected = run.articles.length;
    emit({ type: "stage", stage: "select", state: "done", message: run.articles.length < N ? `Only ${run.articles.length} suitable articles were available (you asked for ${N}).` : `Selected ${run.articles.length} articles.`, counts: { selected: run.articles.length } });

    // ---- 4. ANALYZE (Jev, per article) ---------------------------------
    emit({ type: "stage", stage: "analyze", state: "active", message: "Jev is classifying each article’s structure…", counts: { analyzed: 0 } });
    if (input.draft) run.draftAnalysis = await analyzeDraft(input.draft);
    let doneCount = 0;
    await pool(run.articles, CONCURRENCY, async (a) => {
      if (a.contentWords < MIN_ANALYZE_WORDS) {
        a.analysisStatus = "skipped";
        a.analysisNote = "Only a short snippet was accessible (likely paywalled or blocked), so structure could not be analyzed. It is excluded from pattern counts.";
        run.counts.skipped++;
      } else {
        try {
          a.analysis = await analyzeArticle(a);
          a.analysisStatus = "analyzed";
          a.analysisNote = a.accessLevel === "partial" ? "Based only on the accessible portion of the article." : undefined;
          run.counts.analyzed++;
        } catch (e) {
          a.analysisStatus = "failed";
          a.analysisNote = e instanceof Error ? e.message : "Analysis failed.";
          // Account-level problems affect every article: stop and show the real cause.
          if (/AI_GATEWAY_API_KEY|credit card|api key|unauthorized|forbidden|insufficient|billing|quota/i.test(a.analysisNote)) throw new Error(`Jev (AI Gateway) request failed: ${a.analysisNote}`);
          run.counts.skipped++;
        }
      }
      doneCount++;
      emit({ type: "stage", stage: "analyze", state: "active", message: `Analyzed ${doneCount}/${run.articles.length}: ${a.title.slice(0, 70)}`, counts: { analyzed: run.counts.analyzed, skipped: run.counts.skipped } });
    });
    emit({ type: "stage", stage: "analyze", state: "done", message: `${run.counts.analyzed} analyzed, ${run.counts.skipped} skipped for insufficient accessible text.`, counts: { analyzed: run.counts.analyzed, skipped: run.counts.skipped } });
    const failed = run.articles.find((a) => a.analysisStatus === "failed");
    if (run.counts.analyzed < 3 && failed) throw new Error(`Jev analysis failed: ${failed.analysisNote}`);
    if (run.counts.analyzed < 3) throw new Error(`Only ${run.counts.analyzed} article(s) had enough accessible text to analyze, which is too few to find patterns. Try another publication, more articles, or a broader topic.`);

    // ---- 5. PATTERNS ------------------------------------------------------
    emit({ type: "stage", stage: "patterns", state: "active", message: "Counting patterns in code, then asking the writer model to interpret them…" });
    run.aggregate = aggregate(run.articles);
    run.interpretation = await interpretPatterns({ topic: subject, targetPublication: targets[0].name, aggregate: run.aggregate, draftAnalysis: run.draftAnalysis });
    run.counts.patterns = run.interpretation.patterns.length;
    emit({ type: "stage", stage: "patterns", state: "done", message: `${run.counts.patterns} patterns identified.`, counts: { patterns: run.counts.patterns } });

    // ---- 6. BLUEPRINT ------------------------------------------------------
    emit({ type: "stage", stage: "blueprint", state: "active", message: "The writer model is building an original blueprint for your topic…" });
    run.blueprint = await buildBlueprint({ topic: subject, publication: targets[0].name, aggregate: run.aggregate, interpretation: run.interpretation, draftAnalysis: run.draftAnalysis });
    emit({ type: "stage", stage: "blueprint", state: "done", message: "Blueprint ready." });

    run.status = "complete";
    await saveRun(run);
    emit({ type: "done", runId: run.id });
  } catch (e) {
    run.status = "failed";
    run.error = e instanceof Error ? e.message : String(e);
    await saveRun(run).catch(() => {});
    emit({ type: "error", message: run.error });
  }
  return run;
}
