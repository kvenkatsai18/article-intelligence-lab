import Link from "next/link";
import type { Freq } from "@/lib/patterns/aggregate";

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-zinc-200 bg-white p-5 shadow-sm ${className}`}>{children}</div>;
}

export function Badge({ children, tone = "zinc" }: { children: React.ReactNode; tone?: "zinc" | "green" | "amber" | "red" | "indigo" }) {
  const t = { zinc: "bg-zinc-100 text-zinc-700", green: "bg-emerald-50 text-emerald-700", amber: "bg-amber-50 text-amber-800", red: "bg-red-50 text-red-700", indigo: "bg-indigo-50 text-indigo-700" }[tone];
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}

export function Tag({ kind }: { kind: "OBSERVED" | "RECOMMENDATION" | "FACT" }) {
  const tone = kind === "OBSERVED" ? "green" : kind === "RECOMMENDATION" ? "indigo" : "zinc";
  return <Badge tone={tone}>{kind}</Badge>;
}

export function Bars({ title, items, total }: { title: string; items: Freq[]; total: number }) {
  return (
    <div>
      <h4 className="mb-2 text-sm font-medium text-zinc-800">{title}</h4>
      <div className="space-y-1.5">
        {items.map((i) => (
          <div key={i.label} className="flex items-center gap-3 text-sm">
            <span className="w-40 shrink-0 truncate text-zinc-600 capitalize">{i.label.replace(/-/g, " ")}</span>
            <div className="h-2.5 flex-1 rounded-full bg-zinc-100">
              <div className="h-2.5 rounded-full bg-indigo-500" style={{ width: `${total ? (i.count / total) * 100 : 0}%` }} />
            </div>
            <span className="w-14 shrink-0 text-right tabular-nums text-zinc-500">{i.count}/{total}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NoRun() {
  return (
    <Card className="text-center">
      <p className="text-zinc-700">No completed research run yet.</p>
      <Link href="/" className="mt-3 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Start a research run</Link>
    </Card>
  );
}

export const runQs = (id: string) => `?run=${id}`;
