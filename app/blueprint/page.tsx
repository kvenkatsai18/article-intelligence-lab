import { resolveRun } from "@/lib/store";
import { Card, NoRun, Tag } from "@/components/ui";

export const dynamic = "force-dynamic";

const List = ({ items }: { items: string[] }) => <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 font-semibold">{children}</h2>;

export default async function BlueprintPage({ searchParams }: { searchParams: Promise<{ run?: string }> }) {
  const run = await resolveRun((await searchParams).run);
  const b = run?.blueprint;
  if (!run || !b) return <NoRun />;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Article Blueprint</h1>
          <p className="text-sm text-zinc-600">For {run.input.publication} · based on {run.aggregate?.total} analyzed articles. This is a plan, not a draft, and it does not guarantee acceptance.</p>
        </div>
        <a href={`/api/export/${run.id}`} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">Export Blueprint</a>
      </div>
      <Card><H>Working title directions <Tag kind="RECOMMENDATION" /></H><List items={b.workingTitleDirections} />
        <div className="mt-4 grid gap-4 sm:grid-cols-2"><div><h3 className="text-sm font-medium">Central thesis</h3><p className="text-sm text-zinc-700">{b.centralThesis}</p></div><div><h3 className="text-sm font-medium">Target audience</h3><p className="text-sm text-zinc-700">{b.targetAudience}</p></div></div>
        <h3 className="mt-4 text-sm font-medium">Main argument</h3><p className="text-sm text-zinc-700">{b.mainArgument}</p>
        <h3 className="mt-3 text-sm font-medium">Supporting arguments</h3><List items={b.supportingArguments} /></Card>
      <Card><H>Recommended opening (first 100–150 words)</H>
        <p className="text-sm"><b>Purpose:</b> {b.opening.purpose}</p><p className="mt-1 text-sm"><b>Approach:</b> {b.opening.approach}</p>
        <p className="mt-2 text-sm"><Tag kind="OBSERVED" /> <span className="text-zinc-600">{b.opening.observedBasis}</span></p></Card>
      {b.sections.map((s, i) => (
        <Card key={i}><H>Section {i + 1}: {s.heading}</H>
          <p className="text-sm"><b>Purpose:</b> {s.purpose}</p><p className="mt-1 text-sm"><b>Key argument:</b> {s.keyArgument}</p>
          <h3 className="mt-3 text-sm font-medium">Evidence needed</h3><List items={s.evidenceNeeded} /></Card>
      ))}
      <Card><H>Conclusion direction</H><p className="text-sm">{b.conclusion.direction}</p><p className="mt-2 text-sm"><Tag kind="OBSERVED" /> <span className="text-zinc-600">{b.conclusion.observedBasis}</span></p></Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><H>Evidence requirements</H><List items={b.evidenceToCollect} /></Card>
        <Card><H>Personal experience opportunities</H><List items={b.personalExperience} /></Card>
        <Card><H>Counterarguments to address</H><List items={b.counterarguments} /></Card>
        <Card><H>Potential weaknesses</H><List items={b.potentialWeaknesses} /></Card>
      </div>
      <Card><H>Publication considerations</H><List items={b.publicationConsiderations} /><p className="mt-2 text-xs text-zinc-500">See Publication Profiles for the source of each documented requirement.</p></Card>
      {b.draftGapAnalysis && (
        <Card><H>Your draft vs. observed patterns</H>
          <h3 className="text-sm font-medium">Aligned</h3><List items={b.draftGapAnalysis.alignments} />
          <h3 className="mt-3 text-sm font-medium">Gaps</h3><List items={b.draftGapAnalysis.gaps} />
          <h3 className="mt-3 text-sm font-medium">Suggestions</h3><List items={b.draftGapAnalysis.suggestions} /></Card>
      )}
      <Card><H>Fact-check checklist</H><ul className="space-y-1 text-sm">{b.factCheckChecklist.map((x, i) => <li key={i} className="flex gap-2"><input type="checkbox" className="mt-1" />{x}</li>)}</ul>
        <p className="mt-3 text-xs text-zinc-500">The blueprint never supplies statistics or sources. Find and verify them yourself.</p></Card>
    </div>
  );
}
