import type { Category, LaunchStatus } from "../types"

interface ScoreCardProps {
  score: number
  status: LaunchStatus
  filter: Category
  filterLabel: string
  critical: number
  warning: number
}

const statusClass: Record<LaunchStatus, string> = {
  "Launch Ready": "status-ready",
  "Needs Review": "status-review",
  "Not Ready": "status-fail",
}

export function ScoreCard({
  score,
  status,
  filter,
  filterLabel,
  critical,
  warning,
}: ScoreCardProps) {
  const blockers = critical + warning

  return (
    <div className="score-hero">
      <div className="score-row">
        <span className="score-num">{score}</span>
        <span className="score-denom">/100</span>
        <span className={`score-badge ${statusClass[status]}`}>{status}</span>
      </div>
      {filter !== "all" ? (
        <p className="score-context">{filterLabel}</p>
      ) : null}
      {blockers > 0 ? (
        <p className="score-blockers">
          {critical > 0 ? `${critical} critical` : null}
          {critical > 0 && warning > 0 ? " · " : null}
          {warning > 0 ? `${warning} warnings` : null}
        </p>
      ) : null}
    </div>
  )
}
