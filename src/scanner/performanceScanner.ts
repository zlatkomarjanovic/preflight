import { framer } from "framer-plugin"
import type { Finding } from "../types"
import { createFinding } from "./helpers"

/** Google PageSpeed Insights API v5 — https://developers.google.com/speed/docs/insights/rest/v5/pagespeedapi/runpagespeed */
const PSI_ENDPOINT =
  "https://www.googleapis.com/pagespeedonline/v5/runPagespeed"

interface PsiAudit {
  id: string
  title: string
  description?: string
  score: number | null
  displayValue?: string
  numericValue?: number
}

interface PsiResponse {
  lighthouseResult?: {
    categories?: Record<
      string,
      { id: string; title: string; score: number | null }
    >
    audits?: Record<string, PsiAudit>
  }
  error?: { message: string }
}

const LH_CATEGORIES = [
  { id: "performance", label: "Performance" },
  { id: "accessibility", label: "Accessibility (live)" },
  { id: "best-practices", label: "Best practices" },
  { id: "seo", label: "SEO (live)" },
] as const

function scoreSeverity(score100: number): Finding["severity"] {
  if (score100 < 50) return "critical"
  if (score100 < 90) return "warning"
  return "suggestion"
}

function formatScore(score: number | null | undefined): number {
  if (score === null || score === undefined) return 0
  return Math.round(score * 100)
}

function pageSpeedReportUrl(siteUrl: string): string {
  return `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(siteUrl)}`
}

export async function scanPageSpeed(options?: {
  isPro?: boolean
  skipApi?: boolean
}): Promise<{
  findings: Finding[]
  limitations: string[]
  scannedUrl: string | null
}> {
  const findings: Finding[] = []
  const limitations: string[] = []
  let scannedUrl: string | null = null

  let publishUrl: string | null = null
  try {
    const info = await framer.getPublishInfo()
    publishUrl = info.staging?.url ?? info.production?.url ?? null
  } catch {
    // Unpublished projects have no public URL yet
  }

  if (!publishUrl) {
    limitations.push("Publish your site to run a live PageSpeed check.")
    findings.push(
      createFinding({
        title: "Publish to scan speed",
        severity: "suggestion",
        category: "speed",
        location: "Publish",
        whyItMatters: "PageSpeed needs your public staging or production URL.",
        suggestedFix: "Publish the site, then run Scan again.",
      }),
    )
    return { findings, limitations, scannedUrl }
  }

  scannedUrl = publishUrl

  if (options?.skipApi) {
    limitations.push(
      `PageSpeed limit reached on free plan. Upgrade to Preflight Pro for unlimited live speed checks.`,
    )
    findings.push(
      createFinding({
        title: "PageSpeed (Pro)",
        severity: "suggestion",
        category: "speed",
        location: publishUrl,
        whyItMatters: "Live PageSpeed is included with Preflight Pro.",
        suggestedFix: pageSpeedReportUrl(publishUrl),
      }),
    )
    return { findings, limitations, scannedUrl }
  }

  const params = new URLSearchParams({
    url: publishUrl,
    strategy: "mobile",
  })
  for (const cat of LH_CATEGORIES) {
    params.append("category", cat.id)
  }

  const buildKey = import.meta.env.VITE_PAGESPEED_API_KEY as string | undefined
  if (buildKey?.trim()) params.set("key", buildKey.trim())

  let data: PsiResponse
  try {
    const res = await fetch(`${PSI_ENDPOINT}?${params.toString()}`)
    data = (await res.json()) as PsiResponse
    if (!res.ok) {
      const msg = data.error?.message ?? `HTTP ${res.status}`
      findings.push(
        createFinding({
          title: "Open PageSpeed report",
          severity: "suggestion",
          category: "speed",
          location: publishUrl,
          whyItMatters: `API: ${msg}. View the full Lighthouse report in your browser.`,
          suggestedFix: pageSpeedReportUrl(publishUrl),
        }),
      )
      return { findings, limitations, scannedUrl }
    }
  } catch (err) {
    findings.push(
      createFinding({
        title: "Open PageSpeed report",
        severity: "suggestion",
        category: "speed",
        location: publishUrl,
        whyItMatters:
          err instanceof Error ? err.message : "Could not reach PageSpeed API.",
        suggestedFix: pageSpeedReportUrl(publishUrl),
      }),
    )
    return { findings, limitations, scannedUrl }
  }

  const lh = data.lighthouseResult
  if (!lh?.categories) {
    limitations.push("Unexpected PageSpeed response.")
    return { findings, limitations, scannedUrl }
  }

  for (const cat of LH_CATEGORIES) {
    const entry = lh.categories[cat.id]
    if (!entry) continue
    const score100 = formatScore(entry.score)
    findings.push(
      createFinding({
        title: `${cat.label} ${score100}`,
        severity: scoreSeverity(score100),
        category: "speed",
        location: "Mobile",
        whyItMatters:
          score100 >= 90
            ? "Good live score for this category."
            : "Improve this on the published site before launch.",
        suggestedFix:
          score100 >= 90
            ? "No action needed."
            : "See the top fixes listed below (largest savings first).",
      }),
    )
  }

  const audits = lh.audits ?? {}
  const opportunities = Object.values(audits)
    .filter((a) => a.score !== null && a.score < 0.9 && (a.numericValue ?? 0) > 0)
    .sort((a, b) => (b.numericValue ?? 0) - (a.numericValue ?? 0))
    .slice(0, 8)

  for (const audit of opportunities) {
    const savings =
      audit.numericValue !== undefined
        ? `~${(audit.numericValue / 1000).toFixed(1)}s`
        : audit.displayValue

    findings.push(
      createFinding({
        title: audit.title,
        severity: "warning",
        category: "speed",
        location: savings ?? "Live site",
        whyItMatters: stripHtml(audit.description ?? "Lighthouse opportunity."),
        suggestedFix: "Fix on the live site, then re-scan.",
      }),
    )
  }

  return { findings, limitations, scannedUrl }
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()
}
