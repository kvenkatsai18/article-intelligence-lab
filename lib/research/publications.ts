export interface PublicationDef { name: string; domain: string }

export const PUBLICATIONS: PublicationDef[] = [
  { name: "Forbes", domain: "forbes.com" },
  { name: "Harvard Business Review", domain: "hbr.org" },
  { name: "Entrepreneur", domain: "entrepreneur.com" },
  { name: "Fast Company", domain: "fastcompany.com" },
  { name: "TechCrunch", domain: "techcrunch.com" },
];

export function findPublication(name: string) {
  return PUBLICATIONS.find((p) => p.name === name);
}

export function publicationFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const known = PUBLICATIONS.find((p) => host === p.domain || host.endsWith("." + p.domain));
    return known?.name ?? host;
  } catch {
    return "Unknown";
  }
}

export function cleanDomain(input: string): string {
  return input.trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
}
