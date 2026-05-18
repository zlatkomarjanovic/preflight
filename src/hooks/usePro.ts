import { framer } from "framer-plugin"
import { useCallback, useEffect, useState } from "react"
import {
  clearCachedPro,
  fetchSubscriptionStatus,
  openBillingPortal,
  readCachedPro,
  startCheckout,
} from "../billing/api"
import type { FramerBillingUser, SubscriptionStatus } from "../billing/types"

export function usePro() {
  const [user, setUser] = useState<FramerBillingUser | null>(null)
  const [status, setStatus] = useState<SubscriptionStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [billingBusy, setBillingBusy] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const current = await framer.getCurrentUser()
      const billingUser: FramerBillingUser = {
        framerUserId: current.id,
        name: current.name,
      }
      setUser(billingUser)

      const cached = readCachedPro(billingUser.framerUserId)
      if (cached) setStatus(cached)

      const next = await fetchSubscriptionStatus(billingUser)
      setStatus(next)
    } catch {
      setStatus((prev) =>
        prev ?? {
          pro: false,
          billingEnforced: true,
          currentPeriodEnd: null,
          customerId: null,
        },
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const isPro = status?.pro ?? false
  const billingAvailable = Boolean(status?.billingEnforced)

  const upgrade = useCallback(async () => {
    if (!user) return
    setBillingBusy(true)
    try {
      const url = await startCheckout(user)
      window.open(url, "_blank", "noopener,noreferrer")
      framer.notify("Complete checkout in your browser, then click Refresh here.")
    } catch (err) {
      framer.notify(err instanceof Error ? err.message : "Checkout failed", {
        variant: "error",
      })
    } finally {
      setBillingBusy(false)
    }
  }, [user])

  const manage = useCallback(async () => {
    if (!user) return
    setBillingBusy(true)
    try {
      const url = await openBillingPortal(user)
      window.open(url, "_blank", "noopener,noreferrer")
    } catch (err) {
      framer.notify(err instanceof Error ? err.message : "Could not open portal", {
        variant: "error",
      })
    } finally {
      setBillingBusy(false)
    }
  }, [user])

  const forceRefresh = useCallback(async () => {
    if (user) clearCachedPro()
    await refresh()
    framer.notify("Subscription status updated")
  }, [refresh, user])

  return {
    user,
    status,
    loading,
    isPro,
    billingAvailable,
    billingBusy,
    upgrade,
    manage,
    refresh: forceRefresh,
  }
}
