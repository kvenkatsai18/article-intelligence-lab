import Link from "next/link";
import ResearchForm from "@/components/ResearchForm";
import { listRuns } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Home() {
  const runs = (await listRuns()).filter((r) => r.status === "complete").slice(0, 5);
  return (
    <div className="space-y-8">
      <div className="max-w-2xl">
        <h1 className="text-3xl font-semibold tracking-tight">Understand how publications structure articles.</h1>
        <p className="mt-2 text-zinc-600">Give a topic (and optionally a draft). We research published articles, analyze their editorial patterns with Jev, and build an original blueprint for your piece.</p>
      </div>
      <ResearchForm />
      {runs.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">Previous runs</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {runs.map((r) => (
              <Link key={r.id} href={`/report?run=${r.id}`} className="rounded-lg border border-zinc-200 bg-white p-3 text-sm hover:border-indigo-300">
                <div className="font-medium">{r.input.topic || "Draft-based run"}</div>
                <div className="text-xs text-zinc-500">{r.input.publication} · {r.counts.analyzed} analyzed · {new Date(r.createdAt).toLocaleString()}</div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
