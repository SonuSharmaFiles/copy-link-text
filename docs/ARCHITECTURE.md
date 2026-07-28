# Architecture — Copy Link Text

## Overview

Copy Link Text is a Manifest V3 Chrome extension. It has four runtime surfaces
plus a shared library layer:

```
┌───────────────┐   ┌───────────────┐   ┌───────────────┐
│  Popup (React)│   │ Options (React)│   │ Library (React)│
└───────┬───────┘   └───────┬───────┘   └───────┬───────┘
        │                   │                   │
        └─────────┬─────────┴─────────┬─────────┘
                  │                   │
          ┌───────▼───────┐   ┌───────▼────────┐
          │  src/lib/*    │   │  Service Worker │
          │ (pure domain) │   │  (background)   │
          └───────┬───────┘   └───────┬────────┘
                  │                   │
        ┌─────────▼─────────┐ ┌───────▼────────┐
        │ IndexedDB + storage│ │ Offscreen doc  │
        │ (idb, chrome.storage)│ │ (clipboard)   │
        └────────────────────┘ └────────────────┘
```

### Design principles

1. **Pure domain core.** Everything in `src/lib` is framework-agnostic and, with
   the exception of `db` and `platform`, dependency-free. The same format
   registry, cleaner and template engine run in the service worker and in React.
2. **One `chrome.*` choke point.** `src/lib/platform/env.ts` wraps all extension
   APIs and falls back to `localStorage` + mock data when `chrome` is absent, so
   the React surfaces render in a plain browser tab for visual development.
3. **On-demand scanning.** No persistent content script. Links are read by
   injecting a self-contained function via `chrome.scripting.executeScript` only
   when the user acts — so a fresh install needs zero host permissions.
4. **Declarative registries.** Formats, filters, link kinds, template variables
   and inspector fields are data, not code paths — adding one is a one-line
   change with no call-site edits.

## Key modules

### Links (`src/lib/links`)

- **`scan.ts`** — `scanActiveTab()` injects `pageScan` (a self-contained
  function) into the active tab. `pageScan` walks `a[href]` and `img[src]`,
  respects the user's scan options, and returns minimal `RawLink[]`. The
  extension side then enriches them.
- **`model.ts`** — `enrichLink` turns a `RawLink` into a fully-classified
  `LinkRecord` (kind, domain, external/internal, download, address, ext…).
  `dedupeLinks` collapses duplicates.
- **`fileTypes.ts`** — extension → file type/category registry, used for
  file/download classification.
- **`filters.ts`** — the filter registry (`FILTERS`) + `applyFilter` /
  `filterCounts`.
- **`inspector.ts`** — `buildInspector` produces the ordered, kind-aware list of
  copyable fields for one link.

### Copy (`src/lib/copy`)

- **`formats.ts`** — the `FORMAT_DEFS` registry: one entry per format, each a
  pure `(LinkItem[]) => CopyResult` renderer. Grouped by category for the UI.
- **`clipboard.ts`** — `writeClipboard` writes rich `text/html` + `text/plain`
  via the async Clipboard API, with a legacy `execCommand` fallback.
- **`copyController.ts`** — composes clipboard + cleaning + history for the React
  surfaces (`copyItems`, `copyTemplate`, `copyRaw`).

### URL (`src/lib/url`)

- **`domain.ts`** — `parseUrl`, registrable-domain resolution (compact public
  suffix set), `displayHost`, `isSameSite`, filename/extension helpers.
- **`tracking-params.ts`** + **`cleaner.ts`** — the tracking-parameter registry
  and `cleanUrl`, which strips UTM/click-id/affiliate/session params.

### Persistence (`src/lib/db/database.ts`)

An `idb` wrapper over three object stores — `history`, `folders`, `templates` —
with indexes for time/host/folder ordering, history trimming, statistics
aggregation, and full backup/restore.

### Templates (`src/lib/templates/engine.ts`)

`{{token}}` interpolation over a per-link variable set plus page context;
ships built-in templates and a preview renderer.

## Background (`src/background`)

- **`service-worker.ts`** — builds the context menus, maps each menu id to a
  format, resolves anchor text (from `info.linkText` when present, else a DOM
  lookup), handles keyboard commands and bulk "copy all links", and routes copies
  through the offscreen document.
- **`offscreen.ts` / `.html`** — an invisible document that performs
  `execCommand('copy')` on behalf of the service worker, which cannot touch the
  clipboard directly. Required for copies on `chrome://` and Web Store pages.

## React surfaces

- **Popup** (`src/popup`) — three tabs: **Links** (scan + filter + bulk copy),
  **Page** (copy the current page via formats/templates), **Tools** (Library
  launcher + quick stats). Hosts the command palette, format sheet, inspector
  and QR modals.
- **Options** (`src/options`) — a standalone page wrapping the shared
  `SettingsPanel`.
- **Library** (`src/library`) — a full-page, hash-routed dashboard: Dashboard,
  History, Templates, Folders, QR Studio, Import/Export, Statistics, Settings.

State comes from small hooks (`useSettings`, `useHistory`, `usePageLinks`,
`useTheme`, `useCopy`, `useHashRoute`) rather than a global store; each surface
composes only what it needs.

## Build

Vite + `@crxjs/vite-plugin` reads `manifest.config.ts` and emits the MV3 bundle.
The Library and offscreen HTML pages (opened programmatically, not declared in
the manifest) are registered as extra Rollup inputs in `vite.config.ts`. Icons
are generated by a dependency-free Node PNG encoder in `scripts/gen-icons.mjs`.

## Data flow: a single copy

```
User clicks "Copy" on a link row
  → useCopy().copy(items, format)
    → copyItems()  (copyController)
      → optional cleanUrl() on each item
      → renderFormat(format, items)   (formats registry → CopyResult)
      → writeClipboard(result)        (rich text + plain)
      → addHistory(entry)             (idb, if history enabled)
    → toast feedback
```

The same `renderFormat` + history path is used by the service worker for
context-menu and keyboard copies, guaranteeing identical output everywhere.
