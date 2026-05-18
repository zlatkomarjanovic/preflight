import type { Category, Finding } from "../types"

export interface CategoryBlockers {
  category: Exclude<Category, "all">
  label: string
  critical: number
  warning: number
}

const CATEGORY_LABELS: Record<Exclude<Category, "all">, string> = {
  seo: "SEO",
  assets: "Images",
  accessibility: "Accessibility",
  links: "Links",
  structure: "Structure",
  cms: "CMS",
  pages: "Pages",
  speed: "Page speed",
}

export function summarizeBlockersByCategory(
  findings: Finding[],
): CategoryBlockers[] {
  const map = new Map<Exclude<Category, "all">, { critical: number; warning: number }>()

  for (const f of findings) {
    if (f.category === "all") continue
    if (f.severity !== "critical" && f.severity !== "warning") continue

    const entry = map.get(f.category) ?? { critical: 0, warning: 0 }
    if (f.severity === "critical") entry.critical += 1
    else entry.warning += 1
    map.set(f.category, entry)
  }

  return [...map.entries()]
    .map(([category, counts]) => ({
      category,
      label: CATEGORY_LABELS[category],
      ...counts,
    }))
    .filter((row) => row.critical > 0 || row.warning > 0)
    .sort((a, b) => b.critical + b.warning - (a.critical + a.warning))
}

export function countBlockers(findings: Finding[]): number {
  return findings.filter(
    (f) => f.severity === "critical" || f.severity === "warning",
  ).length
}

export function blockersForCategory(
  findings: Finding[],
  category: Category,
): number {
  if (category === "all") return countBlockers(findings)
  return findings.filter(
    (f) =>
      f.category === category &&
      (f.severity === "critical" || f.severity === "warning"),
  ).length
}

export function tipsForCategory(findings: Finding[], category: Category): number {
  if (category === "all") {
    return findings.filter((f) => f.severity === "suggestion").length
  }
  return findings.filter(
    (f) => f.category === category && f.severity === "suggestion",
  ).length
}
