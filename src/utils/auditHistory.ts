import type { ScanResult } from "../types"

import { FREE_HISTORY_LIMIT } from "../billing/config"

const STORAGE_KEY = "preflight-audit-history"
const PRO_MAX_ENTRIES = 25

export interface AuditHistoryEntry {
  id: string
  scannedAt: string
  score: number
  status: ScanResult["status"]
  pagesScanned: number
  collectionsScanned: number
  counts: ScanResult["counts"]
  result: ScanResult
}

function load(): AuditHistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as AuditHistoryEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function save(entries: AuditHistoryEntry[], maxEntries: number): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, maxEntries)))
  } catch {
    // ignore quota
  }
}

export function getAuditHistory(): AuditHistoryEntry[] {
  return load()
}

export function appendAuditHistory(
  result: ScanResult,
  isPro = false,
): AuditHistoryEntry {
  const maxEntries = isPro ? PRO_MAX_ENTRIES : FREE_HISTORY_LIMIT
  const entry: AuditHistoryEntry = {
    id: `audit-${Date.now()}`,
    scannedAt: result.scannedAt,
    score: result.score,
    status: result.status,
    pagesScanned: result.pagesScanned,
    collectionsScanned: result.collectionsScanned,
    counts: result.counts,
    result,
  }

  const next = [entry, ...load().filter((e) => e.scannedAt !== result.scannedAt)]
  save(next, maxEntries)
  return entry
}

export function getAuditEntry(id: string): AuditHistoryEntry | undefined {
  return load().find((e) => e.id === id)
}

export function clearAuditHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // ignore
  }
}
