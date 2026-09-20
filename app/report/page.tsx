import { resolveRun } from "@/lib/store";
import { Bars, Card, NoRun, Tag } from "@/components/ui";
import { MIN_FOR_COMPARISON } from "@/lib/patterns/aggregate";

export const dynamic = "force-dynamic";

export default async function Report({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const run = await resolveRun((await searchParams).run);
  if (!run?.aggregate || !run.interpretation) return <NoRun />;
  const a = run.aggregate;
  const t = a.total;
  const insights = (dim: string) => run.interpretation!.patterns.filter((p) => p.dimension === dim);
  const Insights = ({ dim }: { dim: string }) => (
    <div className="mt-4 space-y-3">
      {insights(dim).map((p) => (
        <div key={p.title} className="rounded-lg bg-zinc-50 p-3 text-sm">
          <p className="font-medium">{p.title}</p>
          <p className="mt-1"><Tag kind="OBSERVED" /> <span className="text-zinc-700">{p.observed}</span></p>
          <p className="mt-1"><Tag kind="RECOMMENDATION" /> <span className="text-zinc-700">{p.recommendation}</span></p>
        </div>
      ))}
    </div>
  );
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Editorial Pattern Report</h1>
        <p className="text-sm text-zinc-600">Based on {t} analyzed articles ({run.counts.skipped} skipped for insufficient accessible text). Counts are computed in code; interpretations are written by Jev. Patterns describe published articles and do not guarantee acceptance.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><h2 className="mb-3 font-semibold">Opening patterns</h2><Bars title="Opening type" items={a.opening} total={t} /><div className="mt-4"><Bars title="Where the thesis appears" items={a.thesis} total={t} /></div><Insights dim="opening" /></Card>
        <Card><h2 className="mb-3 font-semibold">Structure patterns</h2>
          <p className="mb-3 text-sm text-zinc-600">Median {a.sections.median} major sections (range {a.sections.min}–{a.sections.max}); median {a.medianWords || "n/a"} words among fully accessible articles.</p>
          <Bars title="Section count" items={a.sections.histogram} total={t} /><div className="mt-4"><Bars title="Argument type" items={a.argument} total={t} /></div>
          <div className="mt-4"><Bars title="Heading usage" items={a.writing.headingUsage} total={t} /></div><Insights dim="structure" /><Insights dim="argument" /></Card>
        <Card><h2 className="mb-3 font-semibold">Evidence patterns</h2><Bars title="Articles using…" items={a.evidence} total={t} /><Insights dim="evidence" /></Card>
        <Card><h2 className="mb-3 font-semibold">Conclusion patterns</h2><Bars title="Conclusion type" items={a.conclusion} total={t} /><Insights dim="conclusion" /></Card>
      </div>
      <Card>
        <h2 className="mb-1 font-semibold">Publication differences</h2>
        <p className="mb-3 text-sm text-zinc-600">Descriptive only. Publications are not ranked, and nothing here says one is easier to get into.</p>
        {a.comparablePublications.length < 2 ? (
          <p className="text-sm text-zinc-500">Not enough data to compare. A comparison needs at least {MIN_FOR_COMPARISON} analyzed articles from two or more publications. Re-run with “Also include” publications selected.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b text-zinc-500"><th className="py-2 pr-4">Publication</th><th className="pr-4">Analyzed</th><th className="pr-4">Most common opening</th><th className="pr-4">Most common conclusion</th><th className="pr-4">Median sections</th><th>Uses stats</th></tr></thead>
              <tbody>{a.comparablePublications.map((p) => { const s = a.byPublication[p]; return (
                <tr key={p} className="border-b border-zinc-100"><td className="py-2 pr-4 font-medium">{p}</td><td className="pr-4">{s.total}</td>
                  <td className="pr-4 capitalize">{s.opening[0]?.label.replace(/-/g, " ")} ({s.opening[0]?.count}/{s.total})</td>
                  <td className="pr-4 capitalize">{s.conclusion[0]?.label.replace(/-/g, " ")} ({s.conclusion[0]?.count}/{s.total})</td>
                  <td className="pr-4">{s.sections.median}</td><td>{s.evidence[0].count}/{s.total}</td></tr>); })}</tbody>
            </table>
          </div>
        )}
        {run.interpretation.publicationDifferences.length > 0 && (
          <ul className="mt-4 space-y-2 text-sm">{run.interpretation.publicationDifferences.map((d, i) => <li key={i}><Tag kind="OBSERVED" /> {d}</li>)}</ul>
        )}
      </Card>
      {run.interpretation.caveats.length > 0 && (
        <Card><h2 className="mb-2 font-semibold">Caveats</h2><ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">{run.interpretation.caveats.map((c, i) => <li key={i}>{c}</li>)}</ul></Card>
      )}
    </div>
  );
}
