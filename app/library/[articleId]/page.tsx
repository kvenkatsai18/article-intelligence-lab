import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveRun } from "@/lib/store";
import { Badge, Card, NoRun, runQs } from "@/components/ui";

export const dynamic = "force-dynamic";

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex justify-between gap-4 border-b border-zinc-100 py-1.5 text-sm last:border-0"><span className="text-zinc-500">{k}</span><span className="text-right font-medium capitalize">{v}</span></div>
);
const yn = (b: boolean) => (b ? "Yes" : "No");

export default async function ArticlePage({ params, searchParams }: { params: Promise<{ articleId: string }>; searchParams: Promise<{ run?: string }> }) {
  const [{ articleId }, { run: runId }] = await Promise.all([params, searchParams]);
  const run = await resolveRun(runId);
  if (!run) return <NoRun />;
  const a = run.articles.find((x) => x.id === articleId);
  if (!a) notFound();
  const an = a.analysis;
  return (
    <div className="space-y-5">
      <Link href={`/library${runQs(run.id)}`} className="text-sm text-indigo-600 hover:underline">← Back to library</Link>
      <div>
        <div className="mb-2 flex flex-wrap gap-2"><Badge tone="indigo">{a.publication}</Badge><Badge>{a.accessLevel} · {a.contentWords} accessible words</Badge></div>
        <h1 className="text-2xl font-semibold tracking-tight">{a.title}</h1>
        <p className="text-sm text-zinc-500">{[a.author, a.publishedDate?.slice(0, 10)].filter(Boolean).join(" · ")} · <a className="text-indigo-600 hover:underline" href={a.url} target="_blank" rel="noreferrer">Open original</a></p>
      </div>
      {a.analysisNote && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{a.analysisNote}</div>}
      {an ? (
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <h3 className="mb-2 font-semibold">Structure</h3>
            <Row k="Opening type" v={an.structure.openingType.replace(/-/g, " ")} />
            <Row k="Thesis location" v={an.structure.thesisLocation} />
            <Row k="Major sections" v={an.structure.majorSectionCount ?? "not detectable"} />
          </Card>
          <Card>
            <h3 className="mb-2 font-semibold">Editorial</h3>
            <Row k="Argument type" v={an.editorial.argumentType.replace(/-/g, " ")} />
            <Row k="Reader" v={an.editorial.readerOrientation} />
            <Row k="Conclusion type" v={an.editorial.conclusionType.replace(/-/g, " ")} />
            <Row k="Statistics" v={yn(an.editorial.usesStatistics)} />
            <Row k="Research citations" v={yn(an.editorial.usesResearchCitations)} />
            <Row k="Examples" v={yn(an.editorial.usesExamples)} />
            <Row k="Expert quotes" v={yn(an.editorial.usesExpertQuotes)} />
            <Row k="Personal experience" v={yn(an.editorial.usesPersonalExperience)} />
            <Row k="Actionable advice" v={yn(an.editorial.usesActionableAdvice)} />
          </Card>
          <Card>
            <h3 className="mb-2 font-semibold">Writing (high level)</h3>
            <Row k="Accessible length" v={`${a.contentWords} words`} />
            <Row k="Paragraph density" v={an.writing.paragraphDensity} />
            <Row k="Heading usage" v={an.writing.headingUsage} />
            <Row k="Uses questions" v={yn(an.writing.usesQuestions)} />
            <Row k="First person" v={an.writing.firstPerson} />
            <Row k="Technical detail" v={an.writing.technicalDetail} />
            <p className="mt-3 text-xs text-zinc-500">Confidence: {an.confidence}. {an.confidenceNote}</p>
          </Card>
        </div>
      ) : (
        <Card><p className="text-sm text-zinc-600">This article was not analyzed. Search snippet: {a.summary}</p></Card>
      )}
      <p className="text-xs text-zinc-500">Analysis is Jev’s structured, high-level reading of the accessible text only. It is not a summary of the author’s wording.</p>
    </div>
  );
}
