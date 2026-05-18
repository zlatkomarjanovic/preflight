import { framer } from "framer-plugin"
import { useCallback, useEffect, useMemo, useState } from "react"
import { Checklist } from "./components/Checklist"
import { FilterBar, type FilterOption } from "./components/FilterBar"
import { McpPanel } from "./components/McpPanel"
import { HelpPanel } from "./components/HelpPanel"
import { PluginLogo } from "./components/PluginLogo"
import { PermissionsBanner } from "./components/PermissionsBanner"
import { ScoreCard } from "./components/ScoreCard"
import { notifyProRequired } from "./billing/features"
import { setProActive } from "./billing/subscriptionState"
import { usePreflightPermissions } from "./hooks/usePreflightPermissions"
import { usePro } from "./hooks/usePro"
import { ProPanel } from "./components/ProPanel"
import { runFullScan } from "./scanner"
import type { Category, ScanResult } from "./types"
import { blockersForCategory, tipsForCategory } from "./utils/blockers"
import { buildChecklist } from "./utils/checklist"
import { downloadMarkdownReport } from "./utils/download"
import { generateMarkdownReport } from "./utils/report"
import {
  registerScanCompleteListener,
  registerScanRunner,
  setLatestScan,
} from "./bridge/scanState"
import { appendAuditHistory } from "./utils/auditHistory"
import { getScoreForFilter } from "./utils/scoring"
import "./App.css"

framer.showUI({
  position: "top right",
  width: 360,
  height: 500,
  resizable: true,
  minWidth: 300,
  minHeight: 360,
})

type ScanPhase = "idle" | "scanning" | "done" | "error"

const FILTER_LABELS: Record<Category, string> = {
  all: "All",
  seo: "SEO",
  assets: "Assets",
  accessibility: "Accessibility",
  links: "Links",
  structure: "Structure",
  cms: "CMS",
  pages: "Pages",
  speed: "Speed",
}

export function App() {
  const { canApplyFixes, missingFixMethods } = usePreflightPermissions()
  const {
    isPro,
    loading: proLoading,
    billingAvailable,
    billingBusy,
    status: proStatus,
    upgrade,
    manage,
    refresh: refreshPro,
  } = usePro()
  const [phase, setPhase] = useState<ScanPhase>("idle")
  const [result, setResult] = useState<ScanResult | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [activeFilter, setActiveFilter] = useState<Category>("all")
  const [copyState, setCopyState] = useState<"idle" | "copied">("idle")

  useEffect(() => {
    setProActive(isPro)
  }, [isPro])

  const runScan = useCallback(async () => {
    setPhase("scanning")
    setErrorMessage(null)
    setActiveFilter("all")

    try {
      const scanResult = await runFullScan({ isPro })
      appendAuditHistory(scanResult, isPro)
      setLatestScan(scanResult)
      setResult(scanResult)
      setPhase("done")
      return scanResult
    } catch (err) {
      setPhase("error")
      setErrorMessage(err instanceof Error ? err.message : "Scan failed.")
      throw err
    }
  }, [isPro])

  useEffect(() => {
    registerScanRunner(runScan)
    registerScanCompleteListener((scanResult) => {
      setResult(scanResult)
      setPhase("done")
    })
  }, [runScan])

  const copyReport = useCallback(async () => {
    if (!result) return
    if (!isPro) {
      notifyProRequired("Exporting reports")
      return
    }
    try {
      await navigator.clipboard.writeText(generateMarkdownReport(result))
      setCopyState("copied")
      framer.notify("Report copied")
      setTimeout(() => setCopyState("idle"), 2000)
    } catch {
      framer.notify("Could not copy", { variant: "error" })
    }
  }, [result, isPro])

  const downloadReport = useCallback(() => {
    if (!result) return
    if (!isPro) {
      notifyProRequired("Exporting reports")
      return
    }
    downloadMarkdownReport(generateMarkdownReport(result))
    framer.notify("Markdown file downloaded")
  }, [result])

  const filteredFindings = useMemo(() => {
    if (!result) return []
    if (activeFilter === "all") return result.findings
    return result.findings.filter((f) => f.category === activeFilter)
  }, [result, activeFilter])

  const filterOptions = useMemo((): FilterOption[] => {
    const findings = result?.findings ?? []

    return (Object.keys(FILTER_LABELS) as Category[]).map((id) => ({
      id,
      label: FILTER_LABELS[id],
      count: blockersForCategory(findings, id),
      tipCount: tipsForCategory(findings, id),
    }))
  }, [result])

  const checklist = useMemo(
    () => (result ? buildChecklist(result) : []),
    [result],
  )

  const displayScore = useMemo(() => {
    if (!result) return null
    return getScoreForFilter(result.findings, activeFilter)
  }, [result, activeFilter])

  return (
    <div className="preflight">
      <header className="header">
        <div className="header-brand">
          <PluginLogo size={20} className="header-logo" />
          <div className="header-brand-text">
            <h1 className="header-title">Preflight</h1>
            <p className="header-tagline">Launch QA for your site</p>
          </div>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => void copyReport()}
            disabled={!result || phase === "scanning" || !isPro}
            title={!isPro ? "Preflight Pro required" : undefined}
          >
            {copyState === "copied" ? "Copied" : isPro ? "Copy" : "Copy (Pro)"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={downloadReport}
            disabled={!result || phase === "scanning" || !isPro}
            title={!isPro ? "Preflight Pro required" : undefined}
          >
            {isPro ? "Download MD" : "Export (Pro)"}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-scan"
            onClick={() => void runScan()}
            disabled={phase === "scanning"}
          >
            {phase === "scanning" ? "Scanning…" : "Scan"}
          </button>
        </div>
      </header>

      <main className="main">
        <div className="main-scroll">
        {!canApplyFixes ? (
          <PermissionsBanner missingMethods={missingFixMethods} />
        ) : null}
        <McpPanel canApplyFixes={canApplyFixes} isPro={isPro} />

        {phase === "idle" && <EmptyState />}

        {phase === "scanning" && (
          <div className="state-panel">
            <div className="spinner" aria-hidden />
            <p>Scanning your project…</p>
          </div>
        )}

        {phase === "error" && (
          <div className="state-panel state-error">
            <p>{errorMessage}</p>
            <p className="state-hint">Use Scan above to try again.</p>
          </div>
        )}

        {phase === "done" && result && (
          <>
            <FilterBar
              options={filterOptions}
              active={activeFilter}
              onSelect={setActiveFilter}
            />

            {displayScore ? (
              <ScoreCard
                score={displayScore.score}
                status={displayScore.status}
                filter={activeFilter}
                filterLabel={FILTER_LABELS[activeFilter]}
                critical={displayScore.counts.critical}
                warning={displayScore.counts.warning}
              />
            ) : null}

            <Checklist
              items={checklist}
              findings={result.findings}
              filterCategory={activeFilter}
              displayFindings={filteredFindings}
            />

            {result.limitations.length > 0 ? (
              <details className="api-notes preflight-details">
                <summary>What Preflight can’t check yet</summary>
                <ul>
                  {result.limitations.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </details>
            ) : null}
          </>
        )}

        <HelpPanel />
        </div>

        <footer className="main-footer">
          <ProPanel
            isPro={isPro}
            loading={proLoading}
            billingAvailable={billingAvailable}
            billingBusy={billingBusy}
            currentPeriodEnd={proStatus?.currentPeriodEnd ?? null}
            onUpgrade={() => void upgrade()}
            onManage={() => void manage()}
            onRefresh={() => void refreshPro()}
          />
        </footer>
      </main>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="state-panel state-panel-hero">
      <PluginLogo size={40} className="state-hero-logo" />
      <p className="state-lead">Run a launch check on your real project data.</p>
      <p className="state-hint">Tap Scan in the header to start.</p>
    </div>
  )
}
