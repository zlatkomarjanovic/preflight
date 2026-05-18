import { framer, type ProtectedMethod } from "framer-plugin"
import { useEffect, useState } from "react"
import {
  FIX_WRITE_METHODS,
  canApplyFixes,
  getMissingFixPermissions,
} from "../utils/permissions"

export function usePreflightPermissions(): {
  canApplyFixes: boolean
  missingFixMethods: ProtectedMethod[]
} {
  const [canApply, setCanApply] = useState(canApplyFixes)
  const [missing, setMissing] = useState(getMissingFixPermissions)

  useEffect(() => {
    const sync = () => {
      setCanApply(canApplyFixes())
      setMissing(getMissingFixPermissions())
    }

    sync()
    return framer.subscribeToIsAllowedTo(...FIX_WRITE_METHODS, () => {
      sync()
    })
  }, [])

  return { canApplyFixes: canApply, missingFixMethods: missing }
}
