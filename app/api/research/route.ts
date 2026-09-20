import { runResearch } from "@/lib/research/run";
import type { ProgressEvent, ResearchInput } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 800;

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<ResearchInput>;
  const topic = (body.topic ?? "").trim();
  const draft = (body.draft ?? "").trim() || undefined;
  if (!topic && !draft) return Response.json({ error: "Enter a topic or paste a draft." }, { status: 400 });
  const count = [10, 20, 30, 50].includes(Number(body.articleCount)) ? Number(body.articleCount) : 20;

  const input: ResearchInput = {
    topic,
    publication: body.publication || "Forbes",
    otherPublicationDomain: body.otherPublicationDomain,
    extraPublications: Array.isArray(body.extraPublications) ? body.extraPublications.slice(0, 4) : [],
    articleCount: count,
    draft,
  };

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const emit = (e: ProgressEvent) => { if (open) try { controller.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { open = false; } };
      await runResearch(input, emit);
      controller.close();
    },
    cancel() { /* client left; the run still finishes and saves */ },
  });
  return new Response(stream, { headers: { "content-type": "application/x-ndjson", "cache-control": "no-store" } });
}
