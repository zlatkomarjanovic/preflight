import { framer, type ProtectedMethod } from "framer-plugin"

export type PermissionDeniedResult = { ok: false; error: string }

/** Methods Preflight must check before writing to the project (Framer Plugin API v3). */
export const FIX_WRITE_METHODS = [
  "setAttributes",
  "setLocalizationData",
  "CollectionItem.setAttributes",
] as const satisfies readonly ProtectedMethod[]

export const PERMISSIONS_DOCS_URL =
  "https://www.framer.com/developers/plugins-permissions"

export const FIX_PERMISSION_HINT =
  "Ask the project owner to open Plugins → Preflight and allow Content (or Design) access so fixes can be applied."

export function canApplyFixes(): boolean {
  return framer.isAllowedTo(...FIX_WRITE_METHODS)
}

export function getMissingFixPermissions(): ProtectedMethod[] {
  return FIX_WRITE_METHODS.filter((method) => !framer.isAllowedTo(method))
}

export class PermissionError extends Error {
  readonly missing: ProtectedMethod[]

  constructor(missing: ProtectedMethod[]) {
    super(formatPermissionMessage(missing))
    this.name = "PermissionError"
    this.missing = missing
  }
}

export function formatPermissionMessage(missing: ProtectedMethod[]): string {
  if (missing.length === 0) {
    return FIX_PERMISSION_HINT
  }
  return `Preflight needs permission to edit this project (${missing.join(", ")}). ${FIX_PERMISSION_HINT}`
}

export function assertCanApplyFixes(): void {
  const missing = getMissingFixPermissions()
  if (missing.length > 0) {
    throw new PermissionError(missing)
  }
}

export function fixPermissionDeniedResult(
  method: ProtectedMethod,
): PermissionDeniedResult {
  return {
    ok: false,
    error: formatPermissionMessage([method]),
  }
}

/** Call before any protected write; returns a FixResult if denied. */
export function requireFixPermission(
  method: ProtectedMethod,
): PermissionDeniedResult | null {
  if (framer.isAllowedTo(method)) return null
  return fixPermissionDeniedResult(method)
}
