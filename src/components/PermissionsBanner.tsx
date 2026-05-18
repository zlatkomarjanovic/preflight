import {
  FIX_PERMISSION_HINT,
  PERMISSIONS_DOCS_URL,
} from "../utils/permissions"

interface PermissionsBannerProps {
  missingMethods: string[]
}

export function PermissionsBanner({ missingMethods }: PermissionsBannerProps) {
  return (
    <div className="permissions-banner" role="status">
      <p className="permissions-banner-title">Read-only mode</p>
      <p className="permissions-banner-body">
        Scans still work. Claude and Preflight cannot apply fixes until Framer grants
        edit access.
        {missingMethods.length > 0 ? (
          <>
            {" "}
            Missing: <code>{missingMethods.join(", ")}</code>.
          </>
        ) : null}{" "}
        {FIX_PERMISSION_HINT}
      </p>
      <a
        className="permissions-banner-link"
        href={PERMISSIONS_DOCS_URL}
        target="_blank"
        rel="noopener noreferrer"
      >
        Plugin permissions in Framer
      </a>
    </div>
  )
}
