import { framer } from "framer-plugin"
import type { BridgeMessage, BridgeRequest, BridgeResponse } from "./protocol"
import { getBridgeUrl } from "./protocol"
import { handleBridgeMethod } from "./handlers"

export type BridgeStatus = "disconnected" | "connecting" | "connected"

let socket: WebSocket | null = null
let status: BridgeStatus = "disconnected"
let activeSessionId = ""
const listeners = new Set<(s: BridgeStatus) => void>()

export function getBridgeStatus(): BridgeStatus {
  return status
}

export function onBridgeStatusChange(cb: (s: BridgeStatus) => void): () => void {
  listeners.add(cb)
  cb(status)
  return () => listeners.delete(cb)
}

async function sendBridgeRegister(): Promise<void> {
  let framerUserId = ""
  try {
    const user = await framer.getCurrentUser()
    framerUserId = user.id
  } catch {
    // User may be unavailable in some contexts
  }

  socket?.send(
    JSON.stringify({
      type: "register",
      plugin: "preflight",
      version: "1.0.0",
      framerUserId,
    }),
  )
}

function setStatus(next: BridgeStatus): void {
  status = next
  listeners.forEach((cb) => cb(next))
}

export function connectFramerBridge(sessionId: string): void {
  if (!sessionId) return

  if (
    activeSessionId === sessionId &&
    (socket?.readyState === WebSocket.OPEN || socket?.readyState === WebSocket.CONNECTING)
  ) {
    return
  }

  if (socket) {
    socket.close()
    socket = null
  }

  activeSessionId = sessionId
  setStatus("connecting")

  try {
    socket = new WebSocket(getBridgeUrl(sessionId))
  } catch {
    setStatus("disconnected")
    return
  }

  socket.onopen = () => {
    setStatus("connected")
    void sendBridgeRegister()
  }

  socket.onclose = () => {
    setStatus("disconnected")
    socket = null
    scheduleReconnect()
  }

  socket.onerror = () => {
    setStatus("disconnected")
  }

  socket.onmessage = async (event) => {
    let msg: BridgeMessage
    try {
      msg = JSON.parse(String(event.data)) as BridgeMessage
    } catch {
      return
    }

    if (msg.type !== "request") return

    const req = msg as BridgeRequest
    let response: BridgeResponse

    try {
      const result = await handleBridgeMethod(req.method, req.params)
      response = { type: "response", id: req.id, ok: true, result }
    } catch (err) {
      response = {
        type: "response",
        id: req.id,
        ok: false,
        error: err instanceof Error ? err.message : "Bridge handler failed",
      }
    }

    socket?.send(JSON.stringify(response))
  }
}

export function disconnectFramerBridge(): void {
  socket?.close()
  socket = null
  activeSessionId = ""
  setStatus("disconnected")
}

let reconnectTimer: ReturnType<typeof setTimeout> | null = null

function scheduleReconnect(): void {
  if (reconnectTimer || !activeSessionId) return
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null
    connectFramerBridge(activeSessionId)
  }, 3000)
}

/** Start bridge client and keep reconnecting while plugin is open */
export function startBridgeClient(sessionId: string): () => void {
  connectFramerBridge(sessionId)
  const interval = setInterval(() => {
    if (status === "disconnected" && activeSessionId) connectFramerBridge(activeSessionId)
  }, 5000)

  return () => {
    clearInterval(interval)
    if (reconnectTimer) clearTimeout(reconnectTimer)
    disconnectFramerBridge()
  }
}
