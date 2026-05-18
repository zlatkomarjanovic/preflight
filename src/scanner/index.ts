import type { ScanResult } from "../types"
import { calculateScore, countBySeverity, getLaunchStatus } from "../utils/scoring"
import { resetFindingCounter } from "./helpers"
import { scanAssets } from "./assetScanner"
import { scanCms } from "./cmsScanner"
import { scanPages } from "./pageScanner"
import { canRunPageSpeed, recordPageSpeedRun } from "../billing/usage"
import { scanPageSpeed } from "./performanceScanner"
import { scanSeo } from "./seoScanner"

export async function runFullScan(options?: { isPro?: boolean }): Promise<ScanResult> {
  const isPro = options?.isPro ?? false
  resetFindingCounter()

  const limitations: string[] = []
  const allFindings: ScanResult["findings"] = []

  const { findings: pageFindings, pages } = await scanPages()
  allFindings.push(...pageFindings)

  const { findings: seoFindings, limitations: seoLimits } = await scanSeo(pages)
  allFindings.push(...seoFindings)
  limitations.push(...seoLimits)

  const assetFindings = await scanAssets()
  allFindings.push(...assetFindings)

  const {
    findings: cmsFindings,
    collectionsScanned,
    limitations: cmsLimits,
  } = await scanCms()
  allFindings.push(...cmsFindings)
  limitations.push(...cmsLimits)

  const pageSpeedAllowed = canRunPageSpeed(isPro)
  const {
    findings: speedFindings,
    limitations: speedLimits,
    scannedUrl: pageSpeedUrl,
  } = await scanPageSpeed({
    isPro,
    skipApi: !pageSpeedAllowed,
  })
  if (pageSpeedAllowed && pageSpeedUrl) {
    recordPageSpeedRun(isPro)
  }
  allFindings.push(...speedFindings)
  limitations.push(...speedLimits)

  const counts = countBySeverity(allFindings)
  const score = calculateScore(allFindings)
  const status = getLaunchStatus(score, counts)

  return {
    findings: allFindings,
    score,
    status,
    pagesScanned: pages.length,
    collectionsScanned,
    scannedAt: new Date().toISOString(),
    limitations: [...new Set(limitations)],
    pageSpeedUrl,
    counts,
  }
}
