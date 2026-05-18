import { PRO_PRICE_LABEL } from "../billing/config"

interface ProPanelProps {
  isPro: boolean
  loading: boolean
  billingAvailable: boolean
  billingBusy: boolean
  currentPeriodEnd: string | null
  onUpgrade: () => void
  onManage: () => void
  onRefresh: () => void
}

export function ProPanel({
  isPro,
  loading,
  billingAvailable,
  billingBusy,
  currentPeriodEnd,
  onUpgrade,
  onManage,
  onRefresh,
}: ProPanelProps) {
  if (!billingAvailable) return null

  if (loading) {
    return (
      <div className="pro-panel pro-panel-loading">
        <span>Checking subscription…</span>
      </div>
    )
  }

  if (isPro) {
    return (
      <div className="pro-panel pro-panel-active">
        <span className="pro-badge">Pro</span>
        <span className="pro-panel-meta">
          {currentPeriodEnd
            ? `Renews ${new Date(currentPeriodEnd).toLocaleDateString()}`
            : "Active subscription"}
        </span>
        <button type="button" className="btn btn-ghost btn-pro-action" onClick={onManage}>
          Manage
        </button>
        <button type="button" className="btn btn-ghost btn-pro-action" onClick={onRefresh}>
          Refresh
        </button>
      </div>
    )
  }

  return (
    <div className="pro-panel">
      <div className="pro-panel-copy">
        <p className="pro-panel-title">Preflight Pro — {PRO_PRICE_LABEL}</p>
        <p className="pro-panel-lead">
          Unlimited exports, full audit history, PageSpeed, and Claude auto-fix.
        </p>
      </div>
      <button
        type="button"
        className="btn btn-primary btn-pro-upgrade"
        disabled={billingBusy}
        onClick={onUpgrade}
      >
        {billingBusy ? "Opening…" : "Upgrade"}
      </button>
      <button type="button" className="btn btn-ghost btn-pro-action" onClick={onRefresh}>
        Refresh
      </button>
    </div>
  )
}
