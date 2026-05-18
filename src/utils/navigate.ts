import { framer, isWebPageNode } from "framer-plugin"
import type { Finding } from "../types"

function isExternalFix(finding: Finding): boolean {
  return finding.suggestedFix.startsWith("https://")
}

export function canNavigateToFinding(finding: Finding): boolean {
  return (
    isExternalFix(finding) ||
    Boolean(
      finding.nodeId ||
        finding.pageId ||
        finding.collectionId ||
        finding.collectionItemId,
    )
  )
}

/** Jump to the layer, page, or CMS item this finding came from */
export async function goToFinding(finding: Finding): Promise<void> {
  if (isExternalFix(finding)) {
    window.open(finding.suggestedFix, "_blank", "noopener,noreferrer")
    return
  }

  if (finding.collectionItemId) {
    await framer.navigateTo(finding.collectionItemId, {
      select: true,
      zoomIntoView: false,
    })
    return
  }

  if (finding.nodeId) {
    if (finding.pageId) {
      const pageNode = await framer.getNode(finding.pageId)
      if (pageNode && isWebPageNode(pageNode)) {
        await pageNode.navigateTo({ select: false, zoomIntoView: false })
      }
    }
    await framer.navigateTo(finding.nodeId, {
      select: true,
      zoomIntoView: true,
    })
    return
  }

  if (finding.pageId) {
    const pageNode = await framer.getNode(finding.pageId)
    if (pageNode && isWebPageNode(pageNode)) {
      await pageNode.navigateTo({ select: true, zoomIntoView: false })
      return
    }
  }

  if (finding.collectionId) {
    const collections = await framer.getCollections()
    const collection = collections.find((c) => c.id === finding.collectionId)
    if (collection) {
      await collection.navigateTo()
      return
    }
  }

  throw new Error("No navigation target for this finding")
}
