/** Claude MCP — cloud relay (Name + URL) or local stdio fallback */

export const NPM_PACKAGE = "@zlatkomarjanovicorg2000/preflight-mcp-server@latest"

export const MCP_PUBLIC_URL = import.meta.env.VITE_MCP_PUBLIC_URL as string | undefined

export function usesCloudRelay(): boolean {
  return Boolean(MCP_PUBLIC_URL?.trim())
}

const PRODUCTION_STDIO_CONFIG = {
  mcpServers: {
    preflight: {
      command: "npx",
      args: ["-y", NPM_PACKAGE],
    },
  },
} as const

export function getMcpConfigJson(): string {
  const localPath = import.meta.env.VITE_MCP_SERVER_PATH as string | undefined
  if (import.meta.env.DEV && localPath?.trim()) {
    return JSON.stringify(
      {
        mcpServers: {
          preflight: {
            command: "node",
            args: [localPath.trim().replace(/\\/g, "/")],
          },
        },
      },
      null,
      2,
    )
  }
  return JSON.stringify(PRODUCTION_STDIO_CONFIG, null, 2)
}

export type DesktopPlatform = "win" | "mac" | "linux"

export function getDesktopPlatform(): DesktopPlatform {
  const ua = navigator.userAgent.toLowerCase()
  if (ua.includes("win")) return "win"
  if (ua.includes("mac")) return "mac"
  return "linux"
}

export function getDesktopConfigFilePath(): string {
  const platform = getDesktopPlatform()
  if (platform === "win") return "%APPDATA%\\Claude\\claude_desktop_config.json"
  if (platform === "mac") {
    return "~/Library/Application Support/Claude/claude_desktop_config.json"
  }
  return "~/.config/Claude/claude_desktop_config.json"
}

export function getDesktopConfigFolderPath(): string {
  const platform = getDesktopPlatform()
  if (platform === "win") return "%APPDATA%\\Claude"
  if (platform === "mac") return "~/Library/Application Support/Claude"
  return "~/.config/Claude"
}

export function getOpenConfigFolderInstructions(): string {
  const platform = getDesktopPlatform()
  if (platform === "win") {
    return "Win+R → paste path → Enter. Or paste into File Explorer’s address bar."
  }
  if (platform === "mac") {
    return "Finder → Go → Go to Folder (⌘⇧G) → paste path → Enter."
  }
  return "Paste the path into your file manager’s location bar."
}

export function createSessionId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 16)
}

export type CloudConnectorFields = {
  name: string
  url: string
}

export function getCloudConnectorFields(sessionId: string): CloudConnectorFields | null {
  const base = MCP_PUBLIC_URL?.trim().replace(/\/$/, "")
  if (!base) return null
  const root = base.replace(/\/mcp\/?$/, "")
  return {
    name: "Preflight",
    url: `${root}/mcp?session=${encodeURIComponent(sessionId)}`,
  }
}
