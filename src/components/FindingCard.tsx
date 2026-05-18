import { framer } from "framer-plugin"
import type { Finding } from "../types"
import { canNavigateToFinding, goToFinding } from "../utils/navigate"

interface FindingCardProps {
  finding: Finding
}

export function FindingCard({ finding }: FindingCardProps) {
  const showFix = canNavigateToFinding(finding)
  const fixLabel = finding.suggestedFix.startsWith("https://") ? "Open" : "Fix"

  async function handleFix() {
    try {
      await goToFinding(finding)
    } catch {
      framer.notify("Could not open this item in the editor", { variant: "error" })
    }
  }

  return (
    <article className={`issue severity-${finding.severity}`}>
      <div className="issue-row">
        <IssueMain finding={finding} />
        <div className="issue-aside">
          <span className={`issue-pill severity-${finding.severity}`}>
            {finding.severity}
          </span>
          {showFix ? (
            <button type="button" className="btn-fix" onClick={() => void handleFix()}>
              {fixLabel}
            </button>
          ) : null}
        </div>
      </div>
    </article>
  )
}

function IssueMain({ finding }: { finding: Finding }) {
  return (
    <div className="issue-main">
      {finding.imagePreviewUrl ? (
        <img
          className="issue-thumb"
          src={finding.imagePreviewUrl}
          alt=""
          loading="lazy"
        />
      ) : null}
      <div className="issue-copy">
        <p className="issue-title">{finding.title}</p>
        <p className="issue-location">{finding.location}</p>
        <p className="issue-fix">
          {finding.suggestedFix.startsWith("https://")
            ? "Open full report in browser"
            : finding.suggestedFix}
        </p>
      </div>
    </div>
  )
}
