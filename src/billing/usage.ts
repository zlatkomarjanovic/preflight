const PAGESPEED_KEY = "preflight-pagespeed-usage"

interface UsageMonth {
  month: string
  count: number
}

function currentMonthKey(): string {
  const now = new Date()
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`
}

function load(): UsageMonth {
  try {
    const raw = localStorage.getItem(PAGESPEED_KEY)
    if (!raw) return { month: currentMonthKey(), count: 0 }
    const parsed = JSON.parse(raw) as UsageMonth
    if (parsed.month !== currentMonthKey()) return { month: currentMonthKey(), count: 0 }
    return parsed
  } catch {
    return { month: currentMonthKey(), count: 0 }
  }
}

function save(usage: UsageMonth): void {
  try {
    localStorage.setItem(PAGESPEED_KEY, JSON.stringify(usage))
  } catch {
    // ignore
  }
}

export const FREE_PAGESPEED_PER_MONTH = 3

export function getPageSpeedUsageThisMonth(): number {
  return load().count
}

export function canRunPageSpeed(isPro: boolean): boolean {
  if (isPro) return true
  return getPageSpeedUsageThisMonth() < FREE_PAGESPEED_PER_MONTH
}

export function recordPageSpeedRun(isPro: boolean): void {
  if (isPro) return
  const usage = load()
  save({ month: usage.month, count: usage.count + 1 })
}
