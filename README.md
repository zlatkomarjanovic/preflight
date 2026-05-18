# Preflight

Launch QA for Framer sites: scan pages, SEO, assets, links, CMS, and mobile PageSpeed before you ship.

## Features

- One-click project scan with severity scoring and checklist
- Jump to layers, pages, and CMS items from findings
- Optional Claude integration via MCP (scans and automated fixes)
- Respects Framer plugin permissions (`isAllowedTo` before any write)

## Setup (development)

```bash
npm install
npm run dev
```

Open the plugin in Framer from the development URL shown in the terminal.

## Usage

1. Open **Preflight** in your Framer project.
2. Grant **Content** or **Design** permission when Framer prompts (required for fixes; scans work without it).
3. Tap **Scan** to run the audit.
4. Use category filters and **Fix** to navigate to issues.
5. (Optional) Connect Claude using the **Name** and **URL** in the Connect panel.

## Claude MCP (optional)

Production builds use the hosted relay. Copy the connector fields into Claude → Settings → Connectors. Keep Preflight open in Framer while Claude is connected.

Local development without the relay: copy the `claude_desktop_config.json` snippet from the plugin UI.

## Troubleshooting

| Issue | What to do |
| --- | --- |
| “Read-only mode” | Ask the project owner to grant Content/Design access to the plugin. |
| PageSpeed skipped | Publish the site so a public URL exists. |
| Claude not linked | Status must show “Linked to this project”; keep the plugin open. |
| Permission console warnings | Update to the latest Preflight build; writes always check `isAllowedTo` first. |

## Preflight Pro ($9/month)

Free: unlimited scans, checklist, navigate to findings, last 3 audits, 3 PageSpeed checks/month.

Pro (via Stripe): unlimited exports, full audit history, unlimited PageSpeed, Claude auto-fix.

Setup Stripe on the relay — see [mcp-server/STRIPE_SETUP.md](../mcp-server/STRIPE_SETUP.md).

## Privacy

- Scans read project data through the Framer Plugin API in your browser.
- PageSpeed (when published) calls Google’s PageSpeed Insights API with your public site URL.
- Claude integration routes tool calls through your configured MCP endpoint only when you connect it.

## Package

```bash
npm run build
npm run pack
```

Submit the generated package in the [Framer Creators Dashboard](https://www.framer.com/creators/).

## Marketplace listing (copy for review)

**Short description:** Launch QA for Framer — scan SEO, assets, links, CMS, and PageSpeed before you publish.

**Long description:** Preflight runs a structured pre-launch audit on your real Framer project: missing alt text, broken headings, SEO gaps, CMS issues, and live mobile PageSpeed when published. Filter by category, jump to layers, export a markdown report, and optionally connect Claude to re-run scans or apply fixes. Scans work for all collaborators; automated fixes require Content/Design permission and use Framer’s official `isAllowedTo` checks.

**Authentication:** Optional Claude MCP connector (user-provided). No Preflight account required.

**Thumbnail:** Use the plugin UI after a scan (score + checklist) or the bundled `public/icon.svg` on a neutral background.
