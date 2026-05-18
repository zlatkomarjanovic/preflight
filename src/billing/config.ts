import { MCP_PUBLIC_URL, usesCloudRelay } from "../utils/mcpConfig"

export const PRO_PRICE_LABEL = "$9/month"

export const FREE_HISTORY_LIMIT = 3

export function getBillingApiBase(): string | null {
  const base = MCP_PUBLIC_URL?.trim()
  if (!usesCloudRelay() || !base) return null
  return base.replace(/\/$/, "")
}
