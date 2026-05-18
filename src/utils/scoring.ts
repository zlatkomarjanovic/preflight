import type { Category, Finding, LaunchStatus, Severity } from "../types"

/**
 * Launch scoring model
 * --------------------
 * 1. Each checklist area gets 0–100 from its critical/warning counts (suggestions ignored).
 * 2. Overall score = weighted average (SEO, images, a11y, links, CMS, speed matter most).
 * 3. Hard caps apply when many blockers exist — you cannot score 98/100 with 17 critical issues.
 * 4. Status uses both score and blocker counts (Launch Ready requires zero criticals).
 */

export const SCORE_CATEGORIES: {
  id: string
  label: string
  weight: number
  categories: Exclude<Category, "all">[]
}[] = [
  { id: "seo", label: "SEO", weight: 0.18, categories: ["seo"] },
  { id: "assets", label: "Images", weight: 0.18, categories: ["assets"] },
  {
    id: "accessibility",
    label: "Accessibility",
    weight: 0.16,
    categories: ["accessibility"],
  },
  { id: "links", label: "Links", weight: 0.12, categories: ["links"] },
  {
    id: "structure",
    label: "Structure",
    weight: 0.08,
    categories: ["structure", "pages"],
  },
  { id: "cms", label: "CMS", weight: 0.14, categories: ["cms"] },
  { id: "speed", label: "Speed", weight: 0.14, categories: ["speed"] },
]

const CRITICAL_POINTS_EACH = 12
const WARNING_POINTS_EACH = 4
const MAX_CRITICAL_DEDUCTION = 85
const MAX_WARNING_DEDUCTION = 30

export function countBySeverity(findings: Finding[]): Record<Severity, number> {
  return findings.reduce(
    (acc, f) => {
      acc[f.severity] += 1
      return acc
    },
    { critical: 0, warning: 0, suggestion: 0 },
  )
}

/** Area score from blocker counts only */
export function scoreCategoryFindings(findings: Finding[]): number {
  const critical = findings.filter((f) => f.severity === "critical").length
  const warning = findings.filter((f) => f.severity === "warning").length

  const criticalDeduction = Math.min(
    MAX_CRITICAL_DEDUCTION,
    critical * CRITICAL_POINTS_EACH,
  )
  const warningDeduction = Math.min(
    MAX_WARNING_DEDUCTION,
    warning * WARNING_POINTS_EACH,
  )

  return Math.max(0, 100 - criticalDeduction - warningDeduction)
}

export function calculateScore(findings: Finding[]): number {
  let weighted = 0

  for (const area of SCORE_CATEGORIES) {
    const areaFindings = findings.filter((f) =>
      area.categories.includes(f.category),
    )
    const areaScore =
      areaFindings.length === 0 ? 100 : scoreCategoryFindings(areaFindings)
    weighted += areaScore * area.weight
  }

  let score = Math.round(weighted)
  const counts = countBySeverity(findings)

  // Reality caps: many blockers cannot produce a “great” launch score
  if (counts.critical >= 20) score = Math.min(score, 35)
  else if (counts.critical >= 15) score = Math.min(score, 45)
  else if (counts.critical >= 10) score = Math.min(score, 55)
  else if (counts.critical >= 5) score = Math.min(score, 65)
  else if (counts.critical >= 1) score = Math.min(score, 82)

  if (counts.warning >= 25) score = Math.min(score, 60)
  else if (counts.warning >= 15) score = Math.min(score, 72)
  else if (counts.warning >= 8) score = Math.min(score, 80)

  return Math.max(0, Math.min(100, score))
}

export function getLaunchStatus(
  score: number,
  counts: Record<Severity, number>,
): LaunchStatus {
  if (counts.critical > 0) {
    if (counts.critical >= 10 || score < 50) return "Not Ready"
    return "Needs Review"
  }

  if (score >= 90 && counts.warning <= 3) return "Launch Ready"
  if (score >= 70) return "Needs Review"
  return "Not Ready"
}

export function getCategoryScores(
  findings: Finding[],
): { id: string; label: string; score: number }[] {
  return SCORE_CATEGORIES.map((area) => {
    const areaFindings = findings.filter((f) =>
      area.categories.includes(f.category),
    )
    return {
      id: area.id,
      label: area.label,
      score:
        areaFindings.length === 0 ? 100 : scoreCategoryFindings(areaFindings),
    }
  })
}

function findingsForFilter(
  findings: Finding[],
  filter: Category,
): Finding[] {
  if (filter === "all") return findings
  return findings.filter((f) => f.category === filter)
}

function statusForCategoryScore(
  score: number,
  counts: Record<Severity, number>,
): LaunchStatus {
  if (counts.critical > 0) {
    return counts.critical >= 5 || score < 50 ? "Not Ready" : "Needs Review"
  }
  if (score >= 90 && counts.warning <= 2) return "Launch Ready"
  if (score >= 70) return "Needs Review"
  return "Not Ready"
}

/** Score + status for the active filter chip */
export function getScoreForFilter(
  findings: Finding[],
  filter: Category,
): {
  score: number
  status: LaunchStatus
  counts: Record<Severity, number>
} {
  const scoped = findingsForFilter(findings, filter)
  const counts = countBySeverity(scoped)

  if (filter === "all") {
    const score = calculateScore(findings)
    return { score, status: getLaunchStatus(score, counts), counts }
  }

  const score = scoreCategoryFindings(scoped)

  return { score, status: statusForCategoryScore(score, counts), counts }
}
