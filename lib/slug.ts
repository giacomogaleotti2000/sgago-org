export function nameToSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export function slugToName(slug: string, names: string[]): string | null {
  const s = decodeURIComponent(slug).toLowerCase();
  return names.find((n) => nameToSlug(n) === s) ?? null;
}
