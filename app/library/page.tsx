import Link from "next/link";
import { resolveRun } from "@/lib/store";
import { Badge, Card, NoRun, runQs } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Library({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const run = await resolveRun((await searchParams).run);
  if (!run) return <NoRun />;
  const tone = { analyzed: "green", skipped: "amber", failed: "red", pending: "zinc" } as const;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Article Library</h1>
        <p className="text-sm text-zinc-600">{run.articles.length} articles for “{run.input.topic || "your draft"}” · queries: {run.queries.join(" | ")}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {run.articles.map((a) => (
          <Link key={a.id} href={`/library/${a.id}${runQs(run.id)}`}>
            <Card className="h-full transition hover:border-indigo-300">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge tone="indigo">{a.publication}</Badge>
                <Badge tone={tone[a.analysisStatus]}>{a.analysisStatus}</Badge>
                <Badge>{a.accessLevel === "full" ? "full text" : a.accessLevel === "partial" ? "partial text" : "snippet only"}</Badge>
              </div>
              <h3 className="font-semibold leading-snug">{a.title}</h3>
              <p className="mt-1 text-xs text-zinc-500">{[a.author, a.publishedDate?.slice(0, 10)].filter(Boolean).join(" · ") || "Author and date not available"}</p>
              <p className="mt-2 line-clamp-3 text-sm text-zinc-600">{a.summary}</p>
              <p className="mt-2 truncate text-xs text-indigo-600">{a.url}</p>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
