import { getBillingApiBase } from "./config"
import type { FramerBillingUser, SubscriptionStatus } from "./types"

async function billingFetch(
  input: string,
  init?: RequestInit,
): Promise<Response> {
  try {
    return await fetch(input, init)
  } catch (err) {
    const hint =
      err instanceof TypeError
        ? "Network error — check the relay is awake (Render free tier) and redeployed with billing + CORS."
        : ""
    const message = err instanceof Error ? err.message : "Request failed"
    throw new Error(hint ? `${message}. ${hint}` : message)
  }
}

const CACHE_KEY = "preflight-pro-status"

interface CachedStatus extends SubscriptionStatus {
  framerUserId: string
  cachedAt: number
}

export function readCachedPro(framerUserId: string): SubscriptionStatus | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CachedStatus
    if (parsed.framerUserId !== framerUserId) return null
    if (Date.now() - parsed.cachedAt > 5 * 60_000) return null
    return parsed
  } catch {
    return null
  }
}

export function writeCachedPro(framerUserId: string, status: SubscriptionStatus): void {
  try {
    const payload: CachedStatus = { ...status, framerUserId, cachedAt: Date.now() }
    localStorage.setItem(CACHE_KEY, JSON.stringify(payload))
  } catch {
    // ignore
  }
}

export function clearCachedPro(): void {
  try {
    localStorage.removeItem(CACHE_KEY)
  } catch {
    // ignore
  }
}

export async function fetchSubscriptionStatus(
  user: FramerBillingUser,
): Promise<SubscriptionStatus> {
  const base = getBillingApiBase()
  if (!base) {
    return {
      pro: true,
      billingEnforced: false,
      currentPeriodEnd: null,
      customerId: null,
    }
  }

  const url = `${base}/api/billing/status?framerUserId=${encodeURIComponent(user.framerUserId)}`
  const res = await billingFetch(url)
  const data = (await res.json()) as SubscriptionStatus & { error?: string }
  if (!res.ok) {
    throw new Error(data.error ?? `Billing status failed (${res.status})`)
  }
  writeCachedPro(user.framerUserId, data)
  return data
}

export async function startCheckout(user: FramerBillingUser): Promise<string> {
  const base = getBillingApiBase()
  if (!base) throw new Error("Billing is only available with the cloud Preflight connector.")

  const res = await billingFetch(`${base}/api/billing/checkout`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      framerUserId: user.framerUserId,
      name: user.name,
    }),
  })
  const data = (await res.json()) as { url?: string; error?: string }
  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Could not start checkout")
  }
  return data.url
}

export async function openBillingPortal(user: FramerBillingUser): Promise<string> {
  const base = getBillingApiBase()
  if (!base) throw new Error("Billing portal requires the cloud Preflight connector.")

  const res = await billingFetch(`${base}/api/billing/portal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ framerUserId: user.framerUserId }),
  })
  const data = (await res.json()) as { url?: string; error?: string }
  if (!res.ok || !data.url) {
    throw new Error(data.error ?? "Could not open billing portal")
  }
  return data.url
}
