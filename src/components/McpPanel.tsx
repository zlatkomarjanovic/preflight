import { framer } from "framer-plugin"
import { useEffect, useMemo, useRef, useState } from "react"
import {
  getBridgeStatus,
  onBridgeStatusChange,
  startBridgeClient,
  type BridgeStatus,
} from "../bridge/client"
import { PluginLogo } from "./PluginLogo"
import {
  createSessionId,
  getCloudConnectorFields,
  getDesktopConfigFilePath,
  getDesktopConfigFolderPath,
  getMcpConfigJson,
  getOpenConfigFolderInstructions,
  usesCloudRelay,
} from "../utils/mcpConfig"

interface McpPanelProps {
  canApplyFixes?: boolean
  isPro?: boolean
}

function linkedLabel(status: BridgeStatus, cloudMode: boolean): string {
  if (status === "connected") {
    return cloudMode ? "Claude linked to this project" : "Claude linked (local)"
  }
  if (status === "connecting") {
    return cloudMode ? "Connecting to Preflight cloud…" : "Connecting…"
  }
  return cloudMode ? "Connect Claude" : "Connect Claude (local MCP)"
}

export function McpPanel({ canApplyFixes = true, isPro = false }: McpPanelProps) {
  const [bridgeStatus, setBridgeStatus] = useState(getBridgeStatus)
  const [copied, setCopied] = useState(false)
  const [pathCopied, setPathCopied] = useState(false)
  const [sessionId] = useState(createSessionId)

  const cloud = useMemo(() => getCloudConnectorFields(sessionId), [sessionId])
  const cloudMode = usesCloudRelay()
  const configJson = useMemo(() => getMcpConfigJson(), [])
  const configFolderPath = useMemo(() => getDesktopConfigFolderPath(), [])
  const configFilePath = useMemo(() => getDesktopConfigFilePath(), [])
  const openFolderHelp = useMemo(() => getOpenConfigFolderInstructions(), [])

  const isLinked = bridgeStatus === "connected"
  const panelRef = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    if (bridgeStatus === "connected" && panelRef.current) {
      panelRef.current.open = false
    }
  }, [bridgeStatus])

  useEffect(() => {
    const stopBridge = startBridgeClient(sessionId)
    const unsub = onBridgeStatusChange(setBridgeStatus)
    return () => {
      unsub()
      stopBridge()
    }
  }, [sessionId])

  async function copyText(value: string, label: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value)
      framer.notify(`Copied ${label}`)
    } catch {
      framer.notify("Could not copy", { variant: "error" })
    }
  }

  async function copyConfig(): Promise<void> {
    try {
      await navigator.clipboard.writeText(configJson)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
      framer.notify("Copied. Paste into Claude → Developer → Edit Config, then restart Claude.")
    } catch {
      framer.notify("Could not copy", { variant: "error" })
    }
  }

  async function copyConfigPath(): Promise<void> {
    try {
      await navigator.clipboard.writeText(configFolderPath)
      setPathCopied(true)
      setTimeout(() => setPathCopied(false), 2500)
      framer.notify(`Path copied. ${openFolderHelp}`)
    } catch {
      framer.notify("Could not copy path", { variant: "error" })
    }
  }

  return (
    <details
      ref={panelRef}
      className="mcp-panel mcp-panel-accordion preflight-details"
      defaultOpen={!isLinked}
    >
      <summary>
        <PluginLogo size={16} />
        <span className="mcp-panel-summary-text">{linkedLabel(bridgeStatus, cloudMode)}</span>
        <span className={`mcp-status-dot mcp-status-dot-summary mcp-status-${bridgeStatus}`} />
      </summary>

      <div className="mcp-panel-body">
        {cloudMode && cloud ? (
          <>
            <p className="mcp-panel-lead">
              Claude → Settings → Connectors → Add custom connector. Paste Name and URL (OAuth
              empty). Keep Preflight open in Framer.
            </p>

            <div className="mcp-quick-fields">
              <button
                type="button"
                className="mcp-quick-row"
                onClick={() => void copyText(cloud.name, "Name")}
              >
                <span className="mcp-quick-label">Name</span>
                <span className="mcp-quick-value">{cloud.name}</span>
                <span className="mcp-quick-action">Copy</span>
              </button>
              <button
                type="button"
                className="mcp-quick-row"
                onClick={() => void copyText(cloud.url, "URL")}
              >
                <span className="mcp-quick-label">URL</span>
                <span className="mcp-quick-value">{cloud.url}</span>
                <span className="mcp-quick-action">Copy</span>
              </button>
            </div>

            <p className="mcp-field-hint">OAuth Client ID and Secret: leave empty.</p>
          </>
        ) : (
          <>
            <p className="mcp-panel-lead">
              Copy config → Claude Developer → Edit Config → restart.
            </p>

            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={() => void copyConfig()}
            >
              {copied ? "Copied" : "Copy Claude config"}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-block"
              onClick={() => void copyConfigPath()}
            >
              {pathCopied ? "Path copied" : "Copy config folder path"}
            </button>
            <p className="mcp-field-hint">
              {configFilePath}
              <br />
              {openFolderHelp}
            </p>

            <details className="mcp-snippet-details preflight-details">
              <summary>Config JSON</summary>
              <pre className="mcp-config-pre">{configJson}</pre>
            </details>
          </>
        )}

        {!canApplyFixes ? (
          <p className="mcp-field-hint mcp-field-hint-warn">
            Claude can run scans, but cannot apply fixes until Framer grants this plugin edit
            access.
          </p>
        ) : !isPro ? (
          <p className="mcp-field-hint mcp-field-hint-warn">
            Claude can run scans on free. Auto-fix requires Preflight Pro.
          </p>
        ) : null}
      </div>
    </details>
  )
}
