import type { Category, ChecklistItem, ScanResult } from "../types"

function categoryStatus(
  findings: ScanResult["findings"],
  categories: Exclude<Category, "all">[],
): ChecklistItem["status"] {
  const relevant = findings.filter((f) => categories.includes(f.category))
  if (relevant.some((f) => f.severity === "critical")) return "fail"
  if (relevant.some((f) => f.severity === "warning")) return "review"
  return "pass"
}

export function buildChecklist(result: ScanResult): ChecklistItem[] {
  const groups: {
    id: ChecklistItem["id"]
    label: string
    categories: Exclude<Category, "all">[]
  }[] = [
    { id: "seo", label: "SEO & metadata", categories: ["seo"] },
    { id: "assets", label: "Images & media", categories: ["assets"] },
    { id: "accessibility", label: "Accessibility", categories: ["accessibility"] },
    { id: "links", label: "Links", categories: ["links"] },
    { id: "structure", label: "Structure & layers", categories: ["structure", "pages"] },
    { id: "cms", label: "CMS", categories: ["cms"] },
    { id: "speed", label: "Page speed (live)", categories: ["speed"] },
  ]

  return groups.map((group) => {
    const groupFindings = result.findings.filter((f) =>
      group.categories.includes(f.category),
    )
    const tips = groupFindings.filter((f) => f.severity === "suggestion").length
    const blockers = groupFindings.filter(
      (f) => f.severity === "critical" || f.severity === "warning",
    ).length

    let detail: string | undefined
    if (blockers > 0) {
      detail = `${blockers} blocker${blockers === 1 ? "" : "s"}`
    } else if (tips > 0) {
      detail = `${tips} tip${tips === 1 ? "" : "s"}`
    }

    return {
      id: group.id,
      label: group.label,
      categories: group.categories,
      status: categoryStatus(result.findings, group.categories),
      detail,
      blockerCount: blockers,
      tipCount: tips,
    }
  })
}

export function findingsForChecklistItem(
  findings: ScanResult["findings"],
  item: ChecklistItem,
): ScanResult["findings"] {
  return findings.filter((f) => item.categories.includes(f.category))
}
