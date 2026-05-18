import {
  framer,
  isFrameNode,
  isTextNode,
  isWebPageNode,
  supportsLink,
  type CanvasNode,
  type WebPageNode,
} from "framer-plugin"
import type { Finding, PageContext } from "../types"
import { createFinding, isEmptyLink, isExternalUrl, layerLabel } from "./helpers"

const HEADING_TAGS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"])

interface HeadingEntry {
  tag: string
  location: string
  nodeId: string
}

function locationFor(page: PageContext, node: CanvasNode): string {
  return `${page.name} · ${layerLabel(node.name, node.id)}`
}

function nodeFinding(
  page: PageContext,
  node: CanvasNode,
  partial: Omit<Finding, "id" | "pageId" | "nodeId" | "location"> & {
    location?: string
    imagePreviewUrl?: string
  },
): Finding {
  return createFinding({
    ...partial,
    location: partial.location ?? locationFor(page, node),
    pageId: page.id,
    nodeId: node.id,
  })
}

function pageFinding(
  page: PageContext,
  partial: Omit<Finding, "id" | "pageId" | "location"> & {
    location?: string
    nodeId?: string
  },
): Finding {
  return createFinding({
    ...partial,
    location: partial.location ?? page.name,
    pageId: page.id,
    nodeId: partial.nodeId,
  })
}

async function getTextHeadingTag(node: CanvasNode): Promise<string | null> {
  if (!isTextNode(node)) return null
  const styleTag = node.inlineTextStyle?.tag
  if (styleTag && HEADING_TAGS.has(styleTag)) return styleTag
  return null
}

async function scanPageStructure(
  page: PageContext,
  root: WebPageNode,
): Promise<Finding[]> {
  const findings: Finding[] = []
  const headings: HeadingEntry[] = []
  const linkCounts = new Map<string, { count: number; nodeId: string }>()
  let externalLinkCount = 0

  let siteHost: string | null = null
  try {
    const publishInfo = await framer.getPublishInfo()
    const url = publishInfo.staging?.url ?? publishInfo.production?.url
    if (url) siteHost = new URL(url).hostname
  } catch {
    // Unpublished projects have no host yet
  }

  for await (const node of root.walk()) {
    if (isWebPageNode(node)) continue
    // Breakpoint/variant replicas are intentional — skip layer noise
    if (node.isReplica) continue

    const opacity = "opacity" in node ? node.opacity : 1
    const isHidden = !node.visible || opacity === 0
    const skipHiddenCheck =
      isFrameNode(node) && (node.isBreakpoint || node.isVariant)

    if (isHidden && !skipHiddenCheck) {
      findings.push(
        nodeFinding(page, node, {
          title: "Hidden layer",
          severity: "suggestion",
          category: "structure",
          whyItMatters: "Hidden layers add noise and may affect export.",
          suggestedFix: "Delete the layer or show it if it should be visible.",
        }),
      )
    }

    if (isFrameNode(node)) {
      const children = await node.getChildren()
      const hasBackground =
        Boolean(node.backgroundImage) ||
        Boolean(node.backgroundColor) ||
        Boolean(node.backgroundGradient)
      if (children.length === 0 && !hasBackground) {
        findings.push(
          nodeFinding(page, node, {
            title: "Empty frame",
            severity: "suggestion",
            category: "structure",
            whyItMatters: "Empty frames are usually leftover layout shells.",
            suggestedFix: "Delete the frame or add content.",
          }),
        )
      }

      try {
        const rect = await node.getRect()
        if (rect && (rect.width === 0 || rect.height === 0)) {
          findings.push(
            nodeFinding(page, node, {
              title: "Zero-size layer",
              severity: "warning",
              category: "structure",
              whyItMatters: "This layer has no visible size on the canvas.",
              suggestedFix: "Resize the layer or remove it.",
            }),
          )
        }
      } catch {
        // getRect not available for all nodes
      }
    }

    if (isTextNode(node)) {
      const tag = await getTextHeadingTag(node)
      if (tag) {
        headings.push({
          tag,
          location: locationFor(page, node),
          nodeId: node.id,
        })
      }

      const text = await node.getText()
      if (text !== null && text.trim() === "" && node.visible) {
        findings.push(
          nodeFinding(page, node, {
            title: "Empty text",
            severity: "warning",
            category: "accessibility",
            whyItMatters: "Empty text layers show as blank space on the site.",
            suggestedFix: "Add text or delete the layer.",
          }),
        )
      }
    }

    if (supportsLink(node)) {
      const link = node.link
      if (isEmptyLink(link)) {
        findings.push(
          nodeFinding(page, node, {
            title: "Empty link",
            severity: "critical",
            category: "links",
            whyItMatters: "Visitors cannot go anywhere when the link has no URL.",
            suggestedFix: "Set a URL or page link on this layer.",
          }),
        )
      } else if (link && isExternalUrl(link, siteHost)) {
        externalLinkCount += 1
      }

      if (link && !isEmptyLink(link)) {
        const key = link.trim().toLowerCase()
        const entry = linkCounts.get(key)
        if (entry) {
          entry.count += 1
        } else {
          linkCounts.set(key, { count: 1, nodeId: node.id })
        }
      }
    }
  }

  for (const [url, { count, nodeId }] of linkCounts) {
    if (count > 1) {
      findings.push(
        pageFinding(page, {
          title: "Duplicate link",
          severity: "suggestion",
          category: "links",
          location: `${page.name} · ${count}× ${url.slice(0, 48)}${url.length > 48 ? "…" : ""}`,
          whyItMatters: "The same URL is linked multiple times on this page.",
          suggestedFix: "Consolidate links if this was not intentional.",
          nodeId,
        }),
      )
    }
  }

  if (externalLinkCount > 0) {
    findings.push(
      pageFinding(page, {
        title:
          externalLinkCount === 1
            ? "1 external link"
            : `${externalLinkCount} external links`,
        severity: "suggestion",
        category: "links",
        whyItMatters: "External URLs are fine — just verify they are correct before launch.",
        suggestedFix: "Spot-check social, footer, and outbound links on this page.",
      }),
    )
  }

  findings.push(...analyzeHeadingHierarchy(page, headings))
  return findings
}

function analyzeHeadingHierarchy(
  page: PageContext,
  headings: HeadingEntry[],
): Finding[] {
  const findings: Finding[] = []
  if (headings.length === 0) return findings

  const h1Count = headings.filter((h) => h.tag === "h1").length
  if (h1Count === 0) {
    findings.push(
      pageFinding(page, {
        title: "No H1 on page",
        severity: "warning",
        category: "accessibility",
        whyItMatters: "Each page should have one main H1 for SEO and accessibility.",
        suggestedFix: "Set your hero headline to the H1 text style.",
      }),
    )
  } else if (h1Count > 1) {
    findings.push(
      pageFinding(page, {
        title: "Multiple H1s",
        severity: "warning",
        category: "accessibility",
        whyItMatters: "More than one H1 weakens page structure.",
        suggestedFix: "Keep one H1; use H2/H3 for subheadings.",
      }),
    )
  }

  const levels = headings.map((h) => parseInt(h.tag.slice(1), 10))
  for (let i = 1; i < levels.length; i++) {
    if (levels[i] - levels[i - 1] > 1) {
      const h = headings[i]
      findings.push(
        pageFinding(page, {
          title: "Skipped heading level",
          severity: "suggestion",
          category: "accessibility",
          location: h.location,
          whyItMatters: "Heading levels should not skip (e.g. H2 → H4).",
          suggestedFix: "Use the next level down (H3 after H2).",
          nodeId: h.nodeId,
        }),
      )
      break
    }
  }

  return findings
}

export async function scanPages(): Promise<{
  findings: Finding[]
  pages: PageContext[]
}> {
  const findings: Finding[] = []
  const pages: PageContext[] = []

  let webPages: WebPageNode[] = []
  try {
    webPages = await framer.getNodesWithType("WebPageNode")
  } catch {
    return {
      findings: [
        createFinding({
          title: "Could not read pages",
          severity: "warning",
          category: "pages",
          location: "Project",
          whyItMatters: "The plugin could not access web pages in this project.",
          suggestedFix: "Re-open the plugin and try again.",
        }),
      ],
      pages: [],
    }
  }

  for (const page of webPages) {
    const pageContext: PageContext = {
      id: page.id,
      name: page.path ?? "Untitled page",
      path: page.path,
    }
    pages.push(pageContext)

    try {
      findings.push(...(await scanPageStructure(pageContext, page)))
    } catch {
      findings.push(
        pageFinding(pageContext, {
          title: "Page scan failed",
          severity: "warning",
          category: "pages",
          whyItMatters: "Some layers on this page could not be read.",
          suggestedFix: "Open the page in the editor and run scan again.",
        }),
      )
    }
  }

  if (pages.length === 0) {
    findings.push(
      createFinding({
        title: "No web pages",
        severity: "critical",
        category: "pages",
        location: "Project",
        whyItMatters: "You need at least one web page to publish.",
        suggestedFix: "Add a web page to your project.",
      }),
    )
  }

  return { findings, pages }
}
