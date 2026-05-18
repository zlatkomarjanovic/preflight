import { framer, isFrameNode, type ImageAsset } from "framer-plugin"
import type { Finding } from "../types"
import { createFinding, layerLabel } from "./helpers"

const MAX_IMAGE_DIMENSION = 4000
const MAX_IMAGE_BYTES = 1_500_000

function imagePreviewUrl(image: ImageAsset): string {
  return image.thumbnailUrl || image.url
}

async function checkImageOnNode(
  image: ImageAsset,
  nodeId: string,
  location: string,
): Promise<Finding[]> {
  const findings: Finding[] = []
  const preview = imagePreviewUrl(image)
  const base = {
    nodeId,
    imagePreviewUrl: preview,
    location,
    category: "assets" as const,
  }

  if (!image.altText?.trim()) {
    findings.push(
      createFinding({
        ...base,
        title: "Missing alt text",
        severity: "critical",
        whyItMatters: "Screen readers and SEO need alt text for images.",
        suggestedFix: "Add alt text in the image settings for this layer.",
      }),
    )
  }

  try {
    const size = await image.measure()
    if (size.width > MAX_IMAGE_DIMENSION || size.height > MAX_IMAGE_DIMENSION) {
      findings.push(
        createFinding({
          ...base,
          title: "Image very large",
          severity: "warning",
          whyItMatters: `This image is ${size.width}×${size.height}px — larger than needed for web.`,
          suggestedFix: "Resize or lower resolution in Framer.",
        }),
      )
    }
  } catch {
    // measure() unavailable for some assets
  }

  try {
    const data = await image.getData()
    if (data.bytes.length > MAX_IMAGE_BYTES) {
      findings.push(
        createFinding({
          ...base,
          title: "Heavy image file",
          severity: "warning",
          whyItMatters: `File is ~${Math.round(data.bytes.length / 1024)}KB — may slow load times.`,
          suggestedFix: "Compress or use a smaller resolution export.",
        }),
      )
    }
  } catch {
    // getData() may fail for remote-only assets
  }

  return findings
}

export async function scanAssets(): Promise<Finding[]> {
  const findings: Finding[] = []
  const seenImageIds = new Set<string>()

  try {
    const nodesWithBg = await framer.getNodesWithAttributeSet("backgroundImage")

    for (const node of nodesWithBg) {
      if (!isFrameNode(node) || !node.backgroundImage) continue
      const image = node.backgroundImage
      if (seenImageIds.has(image.id)) continue
      seenImageIds.add(image.id)

      const location = layerLabel(node.name, node.id)
      findings.push(...(await checkImageOnNode(image, node.id, location)))
    }
  } catch {
    findings.push(
      createFinding({
        title: "Could not scan images",
        severity: "warning",
        category: "assets",
        location: "Project",
        whyItMatters: "Background images could not be loaded from the project.",
        suggestedFix: "Check permissions and run scan again.",
      }),
    )
  }

  return findings
}
