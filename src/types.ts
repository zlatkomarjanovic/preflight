export type Severity = "critical" | "warning" | "suggestion"

export type Category =
  | "all"
  | "seo"
  | "assets"
  | "accessibility"
  | "links"
  | "structure"
  | "cms"
  | "pages"
  | "speed"

export type LaunchStatus = "Launch Ready" | "Needs Review" | "Not Ready"

/** Navigation targets from live Framer project data — used by Fix */
export interface Finding {
  id: string
  title: string
  severity: Severity
  category: Exclude<Category, "all">
  location: string
  suggestedFix: string
  /** Kept for markdown export */
  whyItMatters: string
  pageId?: string
  nodeId?: string
  collectionId?: string
  collectionItemId?: string
  imagePreviewUrl?: string
}

export interface ScanResult {
  findings: Finding[]
  score: number
  status: LaunchStatus
  pagesScanned: number
  collectionsScanned: number
  scannedAt: string
  limitations: string[]
  pageSpeedUrl: string | null
  counts: {
    critical: number
    warning: number
    suggestion: number
  }
}

export interface ChecklistItem {
  id: string
  label: string
  status: "pass" | "review" | "fail"
  detail?: string
  blockerCount: number
  tipCount: number
  categories: Exclude<Category, "all">[]
}

export interface PageContext {
  id: string
  name: string
  path: string | null
}
