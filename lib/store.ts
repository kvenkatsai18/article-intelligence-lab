import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { Run } from "./types";

const DIR = path.join(process.cwd(), ".data", "runs");

export async function saveRun(run: Run) {
  await fs.mkdir(DIR, { recursive: true });
  await fs.writeFile(path.join(DIR, `${run.id}.json`), JSON.stringify(run, null, 2));
}

export async function getRun(id: string): Promise<Run | null> {
  if (!/^[\w-]+$/.test(id)) return null;
  try {
    return JSON.parse(await fs.readFile(path.join(DIR, `${id}.json`), "utf8")) as Run;
  } catch {
    return null;
  }
}

export async function listRuns(): Promise<Run[]> {
  try {
    const files = (await fs.readdir(DIR)).filter((f) => f.endsWith(".json"));
    const runs = await Promise.all(files.map((f) => getRun(f.replace(/\.json$/, ""))));
    return runs.filter((r): r is Run => !!r).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

/** The run a page should show: ?run=<id> if given, otherwise the newest complete run. */
export async function resolveRun(id?: string): Promise<Run | null> {
  if (id) return getRun(id);
  return (await listRuns()).find((r) => r.status === "complete") ?? null;
}
