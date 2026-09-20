import { FIELD_LABELS, PROFILES, type PublicationProfile } from "@/lib/profiles";
import { Card } from "@/components/ui";

export default function Profiles() {
  return (
    <div className="space-y-5">
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold tracking-tight">Publication Profiles</h1>
        <p className="text-sm text-zinc-600">Requirements come from each publication’s own published pages, linked next to every entry. “Not verified” means the source did not state it; nothing is guessed. Policies change: check the source before you submit.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {PROFILES.map((p) => (
          <Card key={p.name}>
            <h2 className="font-semibold">{p.name}</h2>
            <p className="mb-3 text-xs text-amber-700">{p.program}</p>
            <dl className="space-y-2.5 text-sm">
              {(Object.keys(FIELD_LABELS) as (keyof PublicationProfile["fields"])[]).map((k) => {
                const f = p.fields[k];
                return (
                  <div key={k}>
                    <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">{FIELD_LABELS[k]}</dt>
                    <dd className={f.value ? "text-zinc-800" : "text-zinc-400"}>
                      {f.value ?? "Not verified"}
                      {f.sourceUrl && <> <a href={f.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-indigo-600 hover:underline">source ↗</a></>}
                    </dd>
                  </div>
                );
              })}
            </dl>
          </Card>
        ))}
      </div>
    </div>
  );
}
