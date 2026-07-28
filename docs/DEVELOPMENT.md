# Development — Copy Link Text

## Prerequisites

- Node.js 18+ and npm.
- Google Chrome 116+ (for MV3 offscreen documents).

## Setup

```bash
npm install
npm run icons     # generate public/icons/*.png
```

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with HMR (CRXJS). Load `dist/` unpacked. |
| `npm run build` | `tsc --noEmit` + production build → `dist/`. |
| `npm run build:nocheck` | Production build without the type-check. |
| `npm run typecheck` | Strict TypeScript check only. |
| `npm run icons` | Regenerate the PNG icon set. |
| `npm run zip` | Build + package `dist/` → `release/…zip`. |

## Loading the extension

1. `npm run build`
2. `chrome://extensions` → enable **Developer mode**
3. **Load unpacked** → select `dist/`
4. After a rebuild, click the reload icon on the extension card (or use
   `npm run dev` for automatic reloads).

## Visual development without Chrome

Because `src/lib/platform/env.ts` falls back to `localStorage` and mock scan
data when `chrome` is undefined, you can preview the UI in an ordinary browser
tab:

```bash
npm run build
npx serve dist          # or: python3 -m http.server --directory dist
# open /src/popup/index.html or /src/library/index.html#dashboard
```

The popup will render against `mockScan()` data (see `src/lib/links/scan.ts`).

## Adding a copy format

1. Add its id to `CopyFormatId` in `src/types/index.ts`.
2. Add a `FormatDef` entry to `FORMAT_DEFS` in `src/lib/copy/formats.ts` with a
   `render(items) => CopyResult`. Use the `label(i)` helper for the display text
   and the escaping helpers in `src/lib/utils/strings.ts`.
3. That's it — it appears in the popup format sheet, the command palette and the
   settings pickers automatically. Add its id to a context-menu map in
   `service-worker.ts` if you want a right-click entry.

## Adding a link filter

Add a `FilterDef` to `FILTERS` in `src/lib/links/filters.ts` with a `match`
predicate. Counts and chips update automatically.

## Adding a template variable

Add it to `TEMPLATE_VARIABLES` and to the `variables()` map in
`src/lib/templates/engine.ts`.

## Adding an icon

Icons are referenced by name via `<DynamicIcon name="…">`. Import the icon in
`src/components/ui/icons.ts` and add it to `ICON_REGISTRY` (keeping the registry
curated is what keeps the bundle small). Unregistered names fall back to a Link
glyph.

## Conventions

- **Strict TypeScript.** `noUnusedLocals`, `noUnusedParameters`,
  `noFallthroughCasesInSwitch` are on. Prefix intentionally-unused params with
  `_`.
- **Path alias.** Import from `@/…` (maps to `src/…`).
- **Types are dependency-free.** `src/types/index.ts` imports nothing at runtime
  so every context can use it.
- **Touch `chrome.*` only through `platform/env.ts`.**
- **Comments explain _why_,** not what — match the density of the surrounding
  code.

## Troubleshooting

- **Clipboard fails on some pages** — expected on `chrome://` / Web Store; the
  offscreen document handles background copies, and the popup shows a toast on
  failure.
- **Popup shows one link on a restricted page** — injection is blocked there, so
  `scanActiveTab` falls back to offering the tab itself as a copyable link.
- **Icons look wrong after edits** — rerun `npm run icons`.
- **Type error after adding a format/filter** — make sure the id union in
  `src/types/index.ts` was updated.
