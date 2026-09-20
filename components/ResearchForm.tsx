"use client";
import Link from "next/link";
import { useState } from "react";
import type { ProgressEvent, RunCounts, StageId } from "@/lib/types";

const PUBS = ["Forbes", "Harvard Business Review", "Entrepreneur", "Fast Company", "TechCrunch", "Other"];
const STAGES: { id: StageId; label: string; idle: string }[] = [
  { id: "search", label: "Searching", idle: "Find candidate articles" },
  { id: "collect", label: "Articles found", idle: "Collect article text" },
  { id: "select", label: "Articles selected", idle: "Filter for relevance" },
  { id: "analyze", label: "Articles analyzed", idle: "Jev classifies structure" },
  { id: "patterns", label: "Pattern analysis", idle: "Count and interpret patterns" },
  { id: "blueprint", label: "Blueprint generation", idle: "Build your blueprint" },
];

type StageState = { state: "idle" | "active" | "done"; message: string };

export default function ResearchForm() {
  const [topic, setTopic] = useState("");
  const [publication, setPublication] = useState("Forbes");
  const [otherDomain, setOtherDomain] = useState("");
  const [extras, setExtras] = useState<string[]>([]);
  const [count, setCount] = useState(20);
  const [draft, setDraft] = useState("");
  const [showDraft, setShowDraft] = useState(false);

  const [running, setRunning] = useState(false);
  const [stages, setStages] = useState<Record<StageId, StageState>>(() => blank());
  const [counts, setCounts] = useState<Partial<RunCounts>>({});
  const [log, setLog] = useState<string[]>([]);
  const [runId, setRunId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function blank() {
    return Object.fromEntries(STAGES.map((s) => [s.id, { state: "idle", message: s.idle }])) as Record<StageId, StageState>;
  }

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setRunning(true); setError(null); setRunId(null); setLog([]); setCounts({}); setStages(blank());
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ topic, publication, otherPublicationDomain: otherDomain, extraPublications: extras, articleCount: count, draft }),
      });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error ?? `Request failed (${res.status})`);
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() ?? "";
        for (const line of lines) if (line.trim()) handle(JSON.parse(line) as ProgressEvent);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setRunning(false);
    }
  }

  function handle(ev: ProgressEvent) {
    if (ev.type === "stage") {
      setStages((s) => ({ ...s, [ev.stage]: { state: ev.state, message: ev.message } }));
      if (ev.counts) setCounts((c) => ({ ...c, ...ev.counts }));
    } else if (ev.type === "log") setLog((l) => [...l, ev.message]);
    else if (ev.type === "done") setRunId(ev.runId);
    else if (ev.type === "error") setError(ev.message);
  }

  const toggleExtra = (p: string) => setExtras((x) => (x.includes(p) ? x.filter((i) => i !== p) : [...x, p]));
  const started = running || runId || error || Object.values(stages).some((s) => s.state !== "idle");
  const stat = (id: StageId): string | null => {
    if (id === "collect") return counts.found != null ? String(counts.found) : null;
    if (id === "select") return counts.selected != null ? String(counts.selected) : null;
    if (id === "analyze") return counts.analyzed != null ? `${counts.analyzed}/${counts.selected ?? "?"}` : null;
    if (id === "patterns") return counts.patterns != null ? String(counts.patterns) : null;
    if (id === "blueprint") return stages.blueprint.state === "done" ? "Ready" : null;
    return null;
  };

  const input = "w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form onSubmit={start} className="space-y-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div>
          <label className="mb-1 block text-sm font-medium">1 · Topic</label>
          <input className={input} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="The future of AI decision making" />
        </div>
        <div>
          <button type="button" onClick={() => setShowDraft((v) => !v)} className="text-sm font-medium text-indigo-600 hover:underline">
            {showDraft ? "− Hide" : "+ Add"} your version-1 draft (optional)
          </button>
          {showDraft && (
            <div className="mt-2">
              <textarea className={`${input} h-40`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Paste your draft. It stays on your machine, is used to sharpen the search, and is compared with the patterns. It is never rewritten." />
            </div>
          )}
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">2 · Target publication</label>
          <select className={input} value={publication} onChange={(e) => setPublication(e.target.value)}>
            {PUBS.map((p) => <option key={p}>{p}</option>)}
          </select>
          {publication === "Other" && <input className={`${input} mt-2`} value={otherDomain} onChange={(e) => setOtherDomain(e.target.value)} placeholder="Publication domain, e.g. wired.com" />}
          <div className="mt-3">
            <p className="mb-1.5 text-xs text-zinc-500">Also include (optional, enables publication comparison):</p>
            <div className="flex flex-wrap gap-2">
              {PUBS.filter((p) => p !== "Other" && p !== publication).map((p) => (
                <label key={p} className={`cursor-pointer rounded-full border px-3 py-1 text-xs ${extras.includes(p) ? "border-indigo-500 bg-indigo-50 text-indigo-700" : "border-zinc-300 text-zinc-600"}`}>
                  <input type="checkbox" className="sr-only" checked={extras.includes(p)} onChange={() => toggleExtra(p)} />{p}
                </label>
              ))}
            </div>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">3 · Number of articles</label>
          <div className="flex gap-2">
            {[10, 20, 30, 50].map((n) => (
              <button type="button" key={n} onClick={() => setCount(n)} className={`flex-1 rounded-lg border py-2 text-sm ${count === n ? "border-indigo-600 bg-indigo-600 text-white" : "border-zinc-300 hover:bg-zinc-50"}`}>{n}</button>
            ))}
          </div>
        </div>
        <button disabled={running || (!topic.trim() && !draft.trim())} className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
          {running ? "Researching…" : "Research Articles"}
        </button>
        <p className="text-xs text-zinc-500">Only publicly accessible text is analyzed. Paywalled articles are flagged, not bypassed.</p>
      </form>

      <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-zinc-500">Research process</h2>
        {!started && <p className="text-sm text-zinc-500">Start a run and each stage will report what it is doing and how many articles it has handled.</p>}
        <ol className="space-y-4">
          {STAGES.map((s, i) => {
            const st = stages[s.id];
            const val = stat(s.id);
            return (
              <li key={s.id} className="flex gap-3">
                <div className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${st.state === "done" ? "bg-emerald-500 text-white" : st.state === "active" ? "animate-pulse bg-indigo-600 text-white" : "bg-zinc-200 text-zinc-500"}`}>
                  {st.state === "done" ? "✓" : i + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`text-sm font-medium ${st.state === "idle" ? "text-zinc-400" : ""}`}>{s.label}</span>
                    {val && <span className="text-lg font-semibold tabular-nums text-indigo-700">{val}</span>}
                  </div>
                  <p className={`truncate text-xs ${st.state === "idle" ? "text-zinc-400" : "text-zinc-600"}`}>{st.message}</p>
                </div>
              </li>
            );
          })}
        </ol>
        {log.length > 0 && <ul className="mt-4 space-y-1 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">{log.map((l, i) => <li key={i}>{l}</li>)}</ul>}
        {error && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800"><strong>Run stopped:</strong> {error}</div>}
        {runId && (
          <div className="mt-5 flex flex-wrap gap-2">
            {[["/library", "View articles"], ["/report", "Pattern report"], ["/blueprint", "Blueprint"]].map(([h, l]) => (
              <Link key={h} href={`${h}?run=${runId}`} className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100">{l} →</Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
