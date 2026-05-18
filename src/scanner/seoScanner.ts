import { framer, type LocalizationGroup } from "framer-plugin"
import type { Finding, PageContext } from "../types"
import { createFinding, normalizePath } from "./helpers"

/**
 * SEO fields come from localization groups (type: "page") — real project strings only.
 * No Page Settings API yet for OG images.
 */
export async function scanSeo(pages: PageContext[]): Promise<{
  findings: Finding[]
  limitations: string[]
}> {
  const findings: Finding[] = []
  const limitations: string[] = []

  let groups: LocalizationGroup[] = []
  try {
    groups = [...(await framer.getLocalizationGroups())]
  } catch {
    limitations.push(
      "Could not read localization data. Set titles in Page Settings manually.",
    )
    return { findings, limitations }
  }

  const pageGroups = groups.filter((g) => g.type === "page")
  const settingsGroups = groups.filter((g) => g.type === "settings")

  if (pageGroups.length === 0) {
    limitations.push(
      "Page SEO is not exposed via localization in this project. Verify titles in each page's Settings → SEO.",
    )
    return { findings, limitations }
  }

  for (const page of pages) {
    const group = findPageGroup(page, pageGroups)
    if (!group) continue

    const stringSources = group.sources.filter((s) => s.type === "string")
    if (stringSources.length === 0) continue

    const titleSource = stringSources[0]
    const descSource = stringSources[1]

    if (!titleSource?.value?.trim()) {
      findings.push(
        createFinding({
          title: "Missing page title",
          severity: "critical",
          category: "seo",
          location: page.name,
          pageId: page.id,
          whyItMatters: "Title appears in search results and browser tabs.",
          suggestedFix: "Open Page Settings → SEO and set a title.",
        }),
      )
    } else if (titleSource.value.trim().length < 10) {
      findings.push(
        createFinding({
          title: "Short page title",
          severity: "suggestion",
          category: "seo",
          location: page.name,
          pageId: page.id,
          whyItMatters: `Current title: "${titleSource.value.trim()}"`,
          suggestedFix: "Use ~50–60 characters with your main keyword.",
        }),
      )
    }

    if (descSource && !descSource.value?.trim()) {
      findings.push(
        createFinding({
          title: "Missing meta description",
          severity: "warning",
          category: "seo",
          location: page.name,
          pageId: page.id,
          whyItMatters: "Google may auto-write a snippet you do not control.",
          suggestedFix: "Add a description in Page Settings → SEO.",
        }),
      )
    } else if (descSource?.value && descSource.value.trim().length < 50) {
      findings.push(
        createFinding({
          title: "Short meta description",
          severity: "suggestion",
          category: "seo",
          location: page.name,
          pageId: page.id,
          whyItMatters: `Current: "${descSource.value.trim().slice(0, 80)}${descSource.value.length > 80 ? "…" : ""}"`,
          suggestedFix: "Aim for 120–160 characters.",
        }),
      )
    }

    const otherEmpty = stringSources
      .slice(2)
      .filter((s) => !s.value?.trim())
    if (otherEmpty.length > 0) {
      findings.push(
        createFinding({
          title: "Empty SEO field",
          severity: "warning",
          category: "seo",
          location: `${page.name}`,
          pageId: page.id,
          whyItMatters: `${otherEmpty.length} additional SEO field(s) are blank.`,
          suggestedFix: "Complete all fields in Page Settings → SEO.",
        }),
      )
    }
  }

  if (settingsGroups.length > 0) {
    const siteGroup = settingsGroups[0]
    const emptyCount = siteGroup.sources.filter(
      (s) => s.type === "string" && !s.value?.trim(),
    ).length
    if (emptyCount > 0) {
      findings.push(
        createFinding({
          title: "Site SEO defaults incomplete",
          severity: "warning",
          category: "seo",
          location: "Site settings",
          whyItMatters: `${emptyCount} site-wide SEO field(s) are empty in localization.`,
          suggestedFix: "Open Site Settings → SEO and fill defaults.",
        }),
      )
    }
  }

  limitations.push(
    "Social preview images are not readable via the Plugin API yet — check Page Settings → SEO manually.",
  )

  return { findings, limitations }
}

function findPageGroup(
  page: PageContext,
  pageGroups: LocalizationGroup[],
): LocalizationGroup | undefined {
  const pageKey = normalizePath(page.path)
  return pageGroups.find((g) => {
    const groupKey = normalizePath(g.name)
    return (
      groupKey === pageKey ||
      groupKey === normalizePath(page.name) ||
      g.name.toLowerCase() === page.name.toLowerCase()
    )
  })
}
