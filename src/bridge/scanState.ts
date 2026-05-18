import type { ScanResult } from "../types"

let latest: ScanResult | null = null
let onScanRequest: (() => Promise<ScanResult>) | null = null
let onScanComplete: ((result: ScanResult) => void) | null = null

export function setLatestScan(result: ScanResult | null): void {
  latest = result
}

export function getLatestScan(): ScanResult | null {
  return latest
}

export function registerScanRunner(runner: () => Promise<ScanResult>): void {
  onScanRequest = runner
}

export function registerScanCompleteListener(
  listener: (result: ScanResult) => void,
): void {
  onScanComplete = listener
}

export async function runScanFromBridge(): Promise<ScanResult> {
  if (!onScanRequest) {
    throw new Error("Scan runner not registered")
  }
  const result = await onScanRequest()
  latest = result
  onScanComplete?.(result)
  return result
}
