import { framer } from "framer-plugin"
import { PRO_PRICE_LABEL } from "./config"

export function proRequiredMessage(feature: string): string {
  return `${feature} is included in Preflight Pro (${PRO_PRICE_LABEL}). Tap Upgrade in the plugin header.`
}

export function notifyProRequired(feature: string): void {
  framer.notify(proRequiredMessage(feature), { variant: "error" })
}
