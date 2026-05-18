import { framer, isImageAsset, type Collection, type Field } from "framer-plugin"
import type { Finding } from "../types"
import { createFinding } from "./helpers"

function isEmptyFieldValue(value: unknown): boolean {
  if (value === null || value === undefined) return true
  if (typeof value === "string") return value.trim() === ""
  if (typeof value === "boolean") return false
  if (typeof value === "number") return false
  if (isImageAsset(value)) return false
  return false
}

function getFieldValue(
  fieldData: Record<string, unknown>,
  fieldId: string,
): unknown {
  const entry = fieldData[fieldId]
  if (entry && typeof entry === "object" && entry !== null && "value" in entry) {
    return (entry as { value: unknown }).value
  }
  return entry
}

export async function scanCms(): Promise<{
  findings: Finding[]
  collectionsScanned: number
  limitations: string[]
}> {
  const findings: Finding[] = []
  const limitations: string[] = []
  let collectionsScanned = 0

  let collections: Collection[] = []
  try {
    collections = [...(await framer.getCollections())]
  } catch {
    limitations.push("CMS collections could not be loaded.")
    return { findings, collectionsScanned, limitations }
  }

  if (collections.length === 0) {
    return { findings, collectionsScanned: 0, limitations }
  }

  for (const collection of collections) {
    collectionsScanned += 1
    let fields: Field[] = []
    let items: Awaited<ReturnType<Collection["getItems"]>> = []

    try {
      fields = [...(await collection.getFields())]
      items = await collection.getItems()
    } catch {
      findings.push(
        createFinding({
          title: "CMS scan failed",
          severity: "warning",
          category: "cms",
          location: collection.name,
          collectionId: collection.id,
          whyItMatters: `Could not read items in "${collection.name}".`,
          suggestedFix: "Open this collection and try again.",
        }),
      )
      continue
    }

    const requiredFields = fields.filter(
      (f) => f.required && f.type !== "divider" && f.type !== "unsupported",
    )

    if (items.length === 0) {
      findings.push(
        createFinding({
          title: "Empty collection",
          severity: "warning",
          category: "cms",
          location: collection.name,
          collectionId: collection.id,
          whyItMatters: `"${collection.name}" has no published items.`,
          suggestedFix: "Add items or remove unused collections.",
        }),
      )
      continue
    }

    const draftCount = items.filter((item) => item.draft).length
    if (draftCount > 0) {
      findings.push(
        createFinding({
          title: `${draftCount} draft item${draftCount > 1 ? "s" : ""}`,
          severity: "suggestion",
          category: "cms",
          location: collection.name,
          collectionId: collection.id,
          whyItMatters: "Drafts do not publish to your live site.",
          suggestedFix: "Publish or delete drafts before launch.",
        }),
      )
    }

    for (const item of items) {
      const missingRequired: string[] = []

      for (const field of requiredFields) {
        const value = getFieldValue(item.fieldData as Record<string, unknown>, field.id)
        if (isEmptyFieldValue(value)) missingRequired.push(field.name)
      }

      if (missingRequired.length > 0) {
        findings.push(
          createFinding({
            title: "Missing required fields",
            severity: "critical",
            category: "cms",
            location: `${collection.name} / ${item.slug}`,
            collectionId: collection.id,
            collectionItemId: item.nodeId,
            whyItMatters: `Empty: ${missingRequired.join(", ")}`,
            suggestedFix: "Fill required fields on this CMS item.",
          }),
        )
      }

      for (const field of fields) {
        if (field.type !== "image") continue
        const value = getFieldValue(item.fieldData as Record<string, unknown>, field.id)
        if (isImageAsset(value) && !value.altText?.trim()) {
          findings.push(
            createFinding({
              title: "CMS image missing alt",
              severity: "warning",
              category: "cms",
              location: `${collection.name} / ${item.slug}`,
              collectionId: collection.id,
              collectionItemId: item.nodeId,
              imagePreviewUrl: value.thumbnailUrl || value.url,
              whyItMatters: `Field "${field.name}" has no alt text.`,
              suggestedFix: "Add alt text on this image field.",
            }),
          )
        }
      }
    }

    if (requiredFields.length > 0) {
      const fillRate = computeFillRate(items, requiredFields)
      if (fillRate < 80) {
        findings.push(
          createFinding({
            title: "Low field completeness",
            severity: "warning",
            category: "cms",
            location: collection.name,
            collectionId: collection.id,
            whyItMatters: `~${Math.round(fillRate)}% of required fields filled across items.`,
            suggestedFix: "Complete required fields for all items.",
          }),
        )
      }
    }
  }

  return { findings, collectionsScanned, limitations }
}

function computeFillRate(
  items: Awaited<ReturnType<Collection["getItems"]>>,
  requiredFields: Field[],
): number {
  if (items.length === 0 || requiredFields.length === 0) return 100

  let filled = 0
  let total = 0

  for (const item of items) {
    for (const field of requiredFields) {
      total += 1
      const value = getFieldValue(item.fieldData as Record<string, unknown>, field.id)
      if (!isEmptyFieldValue(value)) filled += 1
    }
  }

  return (filled / total) * 100
}
