import type { ChecklistItem, Finding, LaunchStatus, ScanResult } from "../types"
import { buildChecklist } from "./checklist"

function groupBySeverity(findings: Finding[], severity: Finding["severity"]): Finding[] {
  return findings.filter((f) => f.severity === severity)
}

function formatFinding(f: Finding): string {
  return `- **${f.title}** (${f.location})\n  - Why: ${f.whyItMatters}\n  - Fix: ${f.suggestedFix}`
}

function formatChecklist(items: ChecklistItem[]): string {
  const statusLabel = { pass: "Pass", review: "Needs Review", fail: "Fail" } as const
  return items
    .map((item) => `- [${statusLabel[item.status]}] ${item.label}${item.detail ? ` — ${item.detail}` : ""}`)
    .join("\n")
}

function recommendedNextSteps(findings: Finding[], status: LaunchStatus): string[] {
  const steps: string[] = []
  const critical = groupBySeverity(findings, "critical")
  const warnings = groupBySeverity(findings, "warning")

  if (critical.length > 0) {
    steps.push(`Resolve ${critical.length} critical issue(s) before publishing.`)
  }
  if (warnings.length > 0) {
    steps.push(`Review ${warnings.length} warning(s) — many affect SEO and accessibility.`)
  }
  if (status === "Launch Ready") {
    steps.push("Run a final preview on staging, then publish.")
  } else {
    steps.push("Re-run Preflight after fixes to confirm your launch score.")
  }

  return steps
}

export function generateMarkdownReport(result: ScanResult): string {
  const checklist = buildChecklist(result)
  const critical = groupBySeverity(result.findings, "critical")
  const warnings = groupBySeverity(result.findings, "warning")
  const suggestions = groupBySeverity(result.findings, "suggestion")
  const steps = recommendedNextSteps(result.findings, result.status)

  const sections = [
    "# Preflight Launch QA Report",
    "",
    `Launch score: ${result.score}/100 (weighted by area; tips excluded)  `,
    `Status: ${result.status} — Launch Ready requires 90+ and zero criticals`,
    `Blockers: ${result.counts.critical} critical · ${result.counts.warning} warnings · ${result.counts.suggestion} tips`,
    "",
    `Pages scanned: ${result.pagesScanned} · Collections scanned: ${result.collectionsScanned}`,
    `Generated: ${new Date(result.scannedAt).toLocaleString()}`,
    "",
    "## Critical Issues",
    critical.length ? critical.map(formatFinding).join("\n\n") : "_None_",
    "",
    "## Warnings",
    warnings.length ? warnings.map(formatFinding).join("\n\n") : "_None_",
    "",
    "## Suggestions",
    suggestions.length ? suggestions.map(formatFinding).join("\n\n") : "_None_",
    "",
    "## Checklist",
    formatChecklist(checklist),
    "",
    "## Recommended Next Steps",
    steps.map((s) => `- ${s}`).join("\n"),
  ]

  if (result.limitations.length > 0) {
    sections.push(
      "",
      "## API Limitations",
      result.limitations.map((l) => `- ${l}`).join("\n"),
    )
  }

  return sections.join("\n")
}
