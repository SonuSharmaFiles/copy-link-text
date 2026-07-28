# Release Checklist — Copy Link Text

## 1. Pre-flight

- [ ] `npm install` completes cleanly.
- [ ] `npm run typecheck` passes with no errors.
- [ ] `npm run build` succeeds; no chunk-size warnings beyond expected vendor
      bundles.
- [ ] Bump `version` in `package.json` (the manifest reads it automatically).
- [ ] Update the "Last updated" date in `PRIVACY.md` if the policy changed.

## 2. Regenerate assets

- [ ] `npm run icons` — icons present in `public/icons/` (16/32/48/128/256).

## 3. Manual smoke test (load unpacked)

Load `dist/` via `chrome://extensions` → Developer mode → **Load unpacked**.

**Popup**
- [ ] Opens on a normal page and lists the page's links with correct counts.
- [ ] Filter chips (internal/external/image/pdf/download/email/phone) work.
- [ ] Search narrows the list.
- [ ] One-click copy pastes in the default format.
- [ ] "More formats" sheet copies in any chosen format.
- [ ] Select multiple → bulk copy works.
- [ ] Link Inspector opens and each field copies.
- [ ] Page tab copies the current page; templates work; QR modal renders.
- [ ] Tools tab opens each Library view.
- [ ] `⌘K` command palette searches formats/links/actions.

**Context menu**
- [ ] Right-click a link → every "Copy …" item copies correctly (verify the
      anchor **text** copies, not just the URL).
- [ ] Right-click an image → image URL / alt / markdown / html.
- [ ] Right-click a page → "Copy All Link URLs" and Markdown variants.
- [ ] "Generate QR Code…" opens the Library QR view with the URL prefilled.

**Shortcuts**
- [ ] `Alt+Shift+L`, `Alt+Shift+K`, `Alt+Shift+M`, `Alt+Shift+H` all fire.

**Restricted pages**
- [ ] On `chrome://extensions` the popup falls back gracefully (offers the tab
      as a single copyable link; no crash).

**Library**
- [ ] History records copies; search, filters, select, export (all 6 formats),
      delete, move-to-folder, pin, favorite all work.
- [ ] Templates: create/edit/duplicate/delete + live preview + test copy.
- [ ] Folders: create (incl. nested), assign, remove, delete.
- [ ] QR Studio: styling + copy/PNG/SVG.
- [ ] Import: paste + upload (txt/csv/json) → save to history.
- [ ] Backup → download JSON → restore round-trips.
- [ ] Statistics render with data.

**Settings**
- [ ] Theme (auto/light/dark) + high contrast apply live.
- [ ] Default format + quick formats persist.
- [ ] Scanning toggles change what the popup lists.
- [ ] History enable/limit/clear behave.

**Theming & a11y**
- [ ] Dark mode and light mode both look correct.
- [ ] Keyboard navigation reaches all controls; focus rings visible.

## 4. Package

- [ ] `npm run zip` → `release/copy-link-text-<version>.zip`.
- [ ] Unzip and confirm `manifest.json`, `icons/`, and `src/**` HTML are present.

## 5. Chrome Web Store submission

- [ ] Upload the zip to the Developer Dashboard.
- [ ] Paste description from `STORE_LISTING.md`.
- [ ] Upload screenshots (1280×800) and a 128px icon.
- [ ] Complete the privacy/data-use form (no data collected/transmitted).
- [ ] Add permission justifications from `STORE_LISTING.md`.
- [ ] Set category **Productivity** and a support/contact email.
- [ ] Submit for review.

## 6. Post-publish

- [ ] Tag the release in version control.
- [ ] Archive the uploaded zip.
