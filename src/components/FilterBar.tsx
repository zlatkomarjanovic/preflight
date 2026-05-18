import type { Category } from "../types"

export interface FilterOption {
  id: Category
  label: string
  /** Critical + warning in this category */
  count: number
  tipCount?: number
}

interface FilterBarProps {
  options: FilterOption[]
  active: Category
  onSelect: (category: Category) => void
}

export function FilterBar({ options, active, onSelect }: FilterBarProps) {
  return (
    <div className="filter-bar">
      {options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`filter-chip${active === opt.id ? " active" : ""}`}
          onClick={() => onSelect(opt.id)}
        >
          {opt.label}
          {opt.count > 0 ? (
            <span className="filter-count filter-count-blocker">{opt.count}</span>
          ) : opt.tipCount && opt.tipCount > 0 ? (
            <span className="filter-count filter-count-tip">{opt.tipCount}</span>
          ) : null}
        </button>
      ))}
    </div>
  )
}
