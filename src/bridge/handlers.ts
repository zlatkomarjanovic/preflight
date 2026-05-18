import type { Finding, ScanResult } from "../types"
import {
  setCmsField,
  setCmsImageAlt,
  setImageAlt,
  setLink,
  setPageSeo,
} from "../agent/fixExecutor"
import { FREE_HISTORY_LIMIT } from "../billing/config"
import { proRequiredMessage } from "../billing/features"
import { getProActive } from "../billing/subscriptionState"
import { getAuditHistory } from "../utils/auditHistory"
import {
  formatPermissionMessage,
  getMissingFixPermissions,
} from "../utils/permissions"
import { framer } from "framer-plugin"
import { goToFinding } from "../utils/navigate"
import { runScanFromBridge, getLatestScan } from "./scanState"

const FIX_BRIDGE_METHODS = new Set([
  "set_image_alt",
  "set_link",
  "set_page_seo",
  "set_cms_text_field",
  "set_cms_image_alt",
])

export async function handleBridgeMethod(
  method: string,
  params?: unknown,
): Promise<unknown> {
  if (FIX_BRIDGE_METHODS.has(method) && !getProActive()) {
    const message = proRequiredMessage("Claude auto-fix")
    framer.notify(message, { variant: "error" })
    return { ok: false, error: message }
  }

  if (FIX_BRIDGE_METHODS.has(method)) {
    const missing = getMissingFixPermissions()
    if (missing.length > 0) {
      const message = formatPermissionMessage(missing)
      framer.notify(message, { variant: "error" })
      return { ok: false, error: message }
    }
  }

  switch (method) {
    case "run_scan":
      return summarizeAudit(await runScanFromBridge())

    case "get_latest_audit": {
      const latest = getLatestScan()
      if (!latest) throw new Error("No audit yet. Run preflight_run_scan first.")
      return summarizeAudit(latest)
    }

    case "list_audit_history": {
      const history = getAuditHistory()
      const limit = getProActive() ? history.length : FREE_HISTORY_LIMIT
      return history.slice(0, limit).map((h) => ({
        id: h.id,
        scannedAt: h.scannedAt,
        score: h.score,
        status: h.status,
        counts: h.counts,
      }))
    }

    case "get_findings": {
      const latest = getLatestScan()
      if (!latest) throw new Error("No audit yet.")
      const p = (params ?? {}) as {
        severity?: Finding["severity"]
        category?: string
        limit?: number
      }
      let list = latest.findings
      if (p.severity) list = list.filter((f) => f.severity === p.severity)
      if (p.category) list = list.filter((f) => f.category === p.category)
      const limit = p.limit ?? 50
      return list.slice(0, limit)
    }

    case "set_image_alt": {
      const { nodeId, altText } = params as { nodeId: string; altText: string }
      return await setImageAlt(nodeId, altText)
    }

    case "set_link": {
      const { nodeId, url } = params as { nodeId: string; url: string }
      return await setLink(nodeId, url)
    }

    case "set_page_seo": {
      const { pageId, title, description } = params as {
        pageId: string
        title?: string
        description?: string
      }
      return await setPageSeo(pageId, { title, description })
    }

    case "set_cms_text_field": {
      const { collectionItemId, fieldName, value } = params as {
        collectionItemId: string
        fieldName: string
        value: string
      }
      return await setCmsField(collectionItemId, fieldName, value)
    }

    case "set_cms_image_alt": {
      const { collectionItemId, fieldName, altText } = params as {
        collectionItemId: string
        fieldName: string
        altText: string
      }
      return await setCmsImageAlt(collectionItemId, fieldName, altText)
    }

    case "navigate_to_finding": {
      const ids = params as Partial<Finding>
      await goToFinding({
        id: "bridge",
        title: "",
        severity: "suggestion",
        category: "pages",
        location: "",
        whyItMatters: "",
        suggestedFix: "",
        ...ids,
      })
      return { ok: true }
    }

    default:
      throw new Error(`Unknown bridge method: ${method}`)
  }
}

function summarizeAudit(result: ScanResult) {
  return {
    score: result.score,
    status: result.status,
    pagesScanned: result.pagesScanned,
    collectionsScanned: result.collectionsScanned,
    counts: result.counts,
    findingsCount: result.findings.length,
    findings: result.findings,
    scannedAt: result.scannedAt,
    limitations: result.limitations,
    pageSpeedUrl: result.pageSpeedUrl,
  }
}
