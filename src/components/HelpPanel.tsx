import { PERMISSIONS_DOCS_URL } from "../utils/permissions"

export function HelpPanel() {
  return (
    <details className="help-panel preflight-details">
      <summary>Help &amp; troubleshooting</summary>
      <div className="help-panel-body">
        <section>
          <h3>Scan your project</h3>
          <p>
            Tap <strong>Scan</strong> to audit pages, SEO, images, links, CMS, and (when
            published) mobile PageSpeed. Results are read from your live Framer project —
            nothing is sent to Preflight servers except optional PageSpeed checks.
          </p>
        </section>
        <section>
          <h3>Permissions</h3>
          <p>
            Scans work for all collaborators. Applying fixes (via Claude or future in-plugin
            actions) needs <strong>Content</strong> or <strong>Design</strong> access. If you
            see “read-only mode”, ask the project owner to reopen Preflight and approve edit
            permissions.
          </p>
          <a
            href={PERMISSIONS_DOCS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="help-panel-link"
          >
            Framer plugin permissions
          </a>
        </section>
        <section>
          <h3>Connect Claude (optional)</h3>
          <p>
            Copy the connector <strong>Name</strong> and <strong>URL</strong> into Claude →
            Settings → Connectors. Keep this plugin open in Framer while Claude runs scans or
            fixes. OAuth fields can stay empty.
          </p>
        </section>
        <section>
          <h3>PageSpeed</h3>
          <p>
            Publish your site first so Preflight can read your staging or production URL.
            PageSpeed calls Google&apos;s public API from your browser; no API key is required.
          </p>
        </section>
        <section>
          <h3>Common issues</h3>
          <ul>
            <li>
              <strong>Claude not linked</strong> — Confirm the status dot shows “Linked to this
              project” and the plugin stays open.
            </li>
            <li>
              <strong>Fixes fail</strong> — Check read-only banner; grant Content access in
              Framer.
            </li>
            <li>
              <strong>Slow first connect</strong> — Cloud relay may take up to ~30s to wake on
              free hosting.
            </li>
          </ul>
        </section>
      </div>
    </details>
  )
}
