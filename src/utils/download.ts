export function downloadMarkdownReport(content: string): void {
  const date = new Date().toISOString().slice(0, 10)
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = `preflight-report-${date}.md`
  link.click()
  URL.revokeObjectURL(url)
}
