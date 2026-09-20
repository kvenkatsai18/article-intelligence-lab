import { blueprintToMarkdown } from "@/lib/export";
import { getRun } from "@/lib/store";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const run = await getRun(id);
  if (!run?.blueprint) return new Response("Not found", { status: 404 });
  return new Response(blueprintToMarkdown(run), {
    headers: { "content-type": "text/markdown; charset=utf-8", "content-disposition": `attachment; filename="blueprint-${id}.md"` },
  });
}
