import { useEffect, useState } from "react"
import type { Category, ChecklistItem, Finding } from "../types"
import { findingsForChecklistItem } from "../utils/checklist"
import { FindingCard } from "./FindingCard"

interface ChecklistProps {
  items: ChecklistItem[]
  /** Full scan — used for expand priority */
  findings: Finding[]
  /** Filtered list — used for cards shown when a chip is active */
  displayFindings: Finding[]
  filterCategory: Category
}

const statusIcon: Record<ChecklistItem["status"], string> = {
  pass: "✓",
  review: "!",
  fail: "✕",
}

export function Checklist({
  items,
  findings,
  displayFindings,
  filterCategory,
}: ChecklistProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  useEffect(() => {
    const firstWithBlockers = items.find((item) => item.blockerCount > 0)
    const firstWithIssues =
      firstWithBlockers ??
      items.find((item) => findingsForChecklistItem(findings, item).length > 0)
    setExpandedId(firstWithIssues?.id ?? null)
  }, [items, findings])

  const visibleItems =
    filterCategory === "all"
      ? items
      : items.filter((item) => item.categories.includes(filterCategory))

  if (visibleItems.length === 0) {
    return (
      <p className="issues-empty">
        {filterCategory === "all"
          ? "No categories to show."
          : "No issues in this filter."}
      </p>
    )
  }

  return (
    <div className="issue-groups" aria-label="Issues by area">
      {visibleItems.map((item) => {
        const groupFindings = findingsForChecklistItem(displayFindings, item)
        const isOpen = expandedId === item.id
        const count = groupFindings.length
        const showBlockerBadge = item.blockerCount > 0

        return (
          <section key={item.id} className={`issue-group status-${item.status}`}>
            <button
              type="button"
              className="issue-group-header"
              aria-expanded={isOpen}
              onClick={() => setExpandedId(isOpen ? null : item.id)}
            >
              <span className={`issue-group-icon status-${item.status}`} aria-hidden>
                {statusIcon[item.status]}
              </span>
              <span className="issue-group-label">
                {item.label}
                {item.detail ? (
                  <span className="issue-group-detail">{item.detail}</span>
                ) : null}
              </span>
              <span
                className={`issue-group-count${showBlockerBadge ? " has-blockers" : ""}`}
              >
                {showBlockerBadge ? item.blockerCount : count}
              </span>
              <span className={`issue-group-chevron${isOpen ? " open" : ""}`} aria-hidden>
                ›
              </span>
            </button>

            {isOpen ? (
              <ul className="issue-group-list">
                {count === 0 ? (
                  <li className="issue-group-none">All clear in this area.</li>
                ) : (
                  groupFindings.map((finding) => (
                    <li key={finding.id}>
                      <FindingCard finding={finding} />
                    </li>
                  ))
                )}
              </ul>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}
