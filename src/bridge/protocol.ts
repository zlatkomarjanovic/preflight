/** Must stay in sync with mcp-server/src/protocol.ts */

export const BRIDGE_PORT = 3847

export type BridgeRequest = {
  type: "request"
  id: string
  method: string
  params?: unknown
}

export type BridgeResponse = {
  type: "response"
  id: string
  ok: boolean
  result?: unknown
  error?: string
}

export type BridgeRegister = {
  type: "register"
  plugin: "preflight"
  version: string
}

export type BridgeMessage = BridgeRequest | BridgeResponse | BridgeRegister

export function getBridgeUrl(sessionId: string): string {
  const publicBase = import.meta.env.VITE_MCP_PUBLIC_URL as string | undefined
  if (publicBase?.trim()) {
    const base = new URL(publicBase.trim())
    base.protocol = base.protocol === "https:" ? "wss:" : "ws:"
    if (!base.pathname.endsWith("/bridge")) {
      base.pathname = base.pathname.replace(/\/?$/, "") + "/bridge"
    }
    base.search = `session=${encodeURIComponent(sessionId)}`
    return base.toString()
  }
  return `ws://127.0.0.1:${BRIDGE_PORT}`
}
