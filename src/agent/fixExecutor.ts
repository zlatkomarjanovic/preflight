import {
  framer,
  isFrameNode,
  isImageAsset,
  type Collection,
  type CollectionItem,
} from "framer-plugin"
import { normalizePath } from "../scanner/helpers"
import { requireFixPermission } from "../utils/permissions"

export type FixResult = { ok: true } | { ok: false; error: string }

export async function setImageAlt(
  nodeId: string,
  altText: string,
): Promise<FixResult> {
  const denied = requireFixPermission("setAttributes")
  if (denied) return denied

  try {
    const node = await framer.getNode(nodeId)
    if (!node || !isFrameNode(node) || !node.backgroundImage) {
      return { ok: false, error: "Layer has no background image" }
    }
    const image = node.backgroundImage.cloneWithAttributes({
      altText: altText.trim(),
    })
    await framer.setAttributes(nodeId, { backgroundImage: image })
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not set alt text",
    }
  }
}

export async function setLink(nodeId: string, url: string): Promise<FixResult> {
  const denied = requireFixPermission("setAttributes")
  if (denied) return denied

  try {
    await framer.setAttributes(nodeId, { link: url.trim() })
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not set link",
    }
  }
}

export async function setPageSeo(
  pageId: string,
  fields: { title?: string; description?: string },
): Promise<FixResult> {
  const denied = requireFixPermission("setLocalizationData")
  if (denied) return denied

  try {
    const pageNode = await framer.getNode(pageId)
    if (!pageNode) return { ok: false, error: "Page not found" }

    const pageName =
      "path" in pageNode && typeof pageNode.path === "string"
        ? pageNode.path
        : pageNode.name ?? "Page"

    const groups = await framer.getLocalizationGroups()
    const pageGroup = groups.find(
      (g) =>
        g.type === "page" &&
        (normalizePath(g.name) === normalizePath(pageName) ||
          g.name.toLowerCase() === pageName.toLowerCase()),
    )

    if (!pageGroup) {
      return { ok: false, error: "SEO localization group not found for page" }
    }

    const stringSources = pageGroup.sources.filter((s) => s.type === "string")
    const titleSource = stringSources[0]
    const descSource = stringSources[1]
    const locale = await framer.getDefaultLocale()

    const valuesBySource: Record<
      string,
      Record<string, { action: "set"; value: string }>
    > = {}

    if (fields.title?.trim() && titleSource) {
      valuesBySource[titleSource.id] = {
        [locale.id]: { action: "set", value: fields.title.trim() },
      }
    }
    if (fields.description?.trim() && descSource) {
      valuesBySource[descSource.id] = {
        [locale.id]: { action: "set", value: fields.description.trim() },
      }
    }

    if (Object.keys(valuesBySource).length === 0) {
      return { ok: false, error: "No SEO fields to update" }
    }

    await framer.setLocalizationData({ valuesBySource })
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not update SEO",
    }
  }
}

export async function setCmsField(
  collectionItemId: string,
  fieldName: string,
  value: string,
): Promise<FixResult> {
  const denied = requireFixPermission("CollectionItem.setAttributes")
  if (denied) return denied

  try {
    const collections = await framer.getCollections()
    let targetItem: CollectionItem | null = null
    let collection: Collection | null = null

    for (const col of collections) {
      const items = await col.getItems()
      const item = items.find((i) => i.nodeId === collectionItemId)
      if (item) {
        targetItem = item
        collection = col
        break
      }
    }

    if (!targetItem || !collection) {
      return { ok: false, error: "CMS item not found" }
    }

    const fields = await collection.getFields()
    const field = fields.find(
      (f) => f.name.toLowerCase() === fieldName.toLowerCase(),
    )
    if (!field) return { ok: false, error: `Field "${fieldName}" not found` }

    const fieldData = {
      ...(targetItem.fieldData as Record<string, unknown>),
      [field.id]: { type: field.type, value: value.trim() },
    }

    await targetItem.setAttributes({ fieldData })
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not update CMS field",
    }
  }
}

export async function setCmsImageAlt(
  collectionItemId: string,
  fieldName: string,
  altText: string,
): Promise<FixResult> {
  const denied = requireFixPermission("CollectionItem.setAttributes")
  if (denied) return denied

  try {
    const collections = await framer.getCollections()
    for (const col of collections) {
      const items = await col.getItems()
      const item = items.find((i) => i.nodeId === collectionItemId)
      if (!item) continue

      const fields = await col.getFields()
      const field = fields.find(
        (f) => f.name.toLowerCase() === fieldName.toLowerCase(),
      )
      if (!field || field.type !== "image") continue

      const entry = (item.fieldData as Record<string, unknown>)[field.id]
      const raw =
        entry && typeof entry === "object" && entry !== null && "value" in entry
          ? (entry as { value: unknown }).value
          : entry

      if (!isImageAsset(raw)) {
        return { ok: false, error: "CMS field is not an image" }
      }

      const updated = raw.cloneWithAttributes({ altText: altText.trim() })
      const fieldData = {
        ...(item.fieldData as Record<string, unknown>),
        [field.id]: { type: field.type, value: updated },
      }
      await item.setAttributes({ fieldData })
      return { ok: true }
    }
    return { ok: false, error: "CMS image field not found" }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not set CMS image alt",
    }
  }
}
