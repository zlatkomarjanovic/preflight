import type { Finding } from "../types"

let findingCounter = 0

export function resetFindingCounter(): void {
  findingCounter = 0
}

export function createFinding(
  partial: Omit<Finding, "id">,
): Finding {
  findingCounter += 1
  return {
    id: `finding-${findingCounter}`,
    ...partial,
  }
}

export function normalizePath(path: string | null | undefined): string {
  if (!path) return "index"
  const trimmed = path.replace(/^\/+|\/+$/g, "").toLowerCase()
  return trimmed || "index"
}

export function isExternalUrl(link: string, siteHost?: string | null): boolean {
  const value = link.trim()
  if (!value.startsWith("http://") && !value.startsWith("https://")) return false
  if (!siteHost) return true
  try {
    const url = new URL(value)
    const host = siteHost.replace(/^www\./, "")
    return url.hostname.replace(/^www\./, "") !== host
  } catch {
    return true
  }
}

export function isEmptyLink(link: string | null | undefined): boolean {
  if (link == null) return false
  const trimmed = link.trim()
  return trimmed === "" || trimmed === "#"
}

export function layerLabel(name: string | null, id: string): string {
  return name?.trim() ? `"${name}"` : `Layer ${id.slice(0, 8)}`
}
