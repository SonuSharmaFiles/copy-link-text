# Copy Link Text

**Copy any link exactly the way you want.**

Instantly copy link text, URLs, titles, alt text, Markdown, HTML, rich text and
**35+ other formats** from any webpage — one click, one keystroke, or one
right-click. Bulk-copy every link on a page, filter by type, template your own
formats, and organize everything in a beautiful, private, local-first library.

A premium, Apple-inspired Chrome extension built with Manifest V3, React,
TypeScript and TailwindCSS. No accounts. No servers. No tracking.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-4f46e5)
![React 18](https://img.shields.io/badge/React-18-4f46e5)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-4f46e5)
![License MIT](https://img.shields.io/badge/License-MIT-4f46e5)

---

## ✨ Highlights

- **The link toolkit you'll never outgrow** — 35+ copy formats spanning text,
  markup, wiki/tracker, data, image and social/chat syntaxes.
- **Reads the whole page** — scans every link, image, email and phone number on
  demand (no background content script, zero standing host permissions).
- **Bulk everything** — filter by internal / external / image / PDF / download /
  email / phone, multi-select, and copy or export in a single action.
- **Link Inspector** — see anchor text, destination, domain, protocol, `rel`,
  `target`, `download`, dimensions and more, and copy any field individually.
- **Custom templates** — build reusable formats with `{{text}}`, `{{url}}`,
  `{{domain}}`, `{{pageTitle}}`, `{{date}}` and a dozen more variables.
- **QR studio** — turn any link into a styled, scannable QR (SVG + PNG).
- **Local-first library** — searchable history, folders, tags, favorites,
  pins, statistics, import/export and full backup — all in IndexedDB.
- **Command palette** — a Raycast-style `⌘K` launcher for formats, links and
  navigation.
- **Premium UI** — glassmorphism, soft shadows, smooth Framer Motion
  animations, full dark mode, high-contrast mode and complete keyboard access.

## 🚀 Install (development)

```bash
npm install
npm run icons      # generate the PNG icon set into public/icons
npm run build      # type-check + production build → dist/
```

Then load it in Chrome:

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right)
3. Click **Load unpacked** and select the **`dist/`** folder

To iterate with hot-reload during development:

```bash
npm run dev
```

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Alt+Shift+L` | Open the popup |
| `Alt+Shift+K` | Copy every link URL on the page |
| `Alt+Shift+M` | Copy every link as Markdown |
| `Alt+Shift+H` | Open the Link Library |
| `⌘K` / `Ctrl+K` | Command palette (in the popup) |

Customize any of these at `chrome://extensions/shortcuts`.

## 🧩 How it works

Copy Link Text never runs a persistent content script. When you invoke it — via
the popup, a context-menu item, or a keyboard command — it uses `activeTab` +
`scripting` to inject a one-shot scanner that reads links from the page and
returns them for formatting. A fresh install therefore requests **zero standing
host permissions**.

Clipboard writes from the popup use the async Clipboard API; writes triggered
from the background (context menus, shortcuts) go through a tiny **offscreen
document** so copying works even on `chrome://` and Web Store pages.

## 📚 Format catalog

**Text** · Link Text · URL · Text + URL · Title · Plain
**URL parts** · Domain · Hostname · Clean URL · Path
**Markup** · Markdown · HTML · Rich Text · BBCode · Textile · AsciiDoc · Org · reStructuredText · LaTeX
**Wiki & trackers** · MediaWiki · DokuWiki · Jira
**Data** · CSV · JSON · YAML · XML
**Images** · Image Markdown · Image HTML · Alt Text · Filename
**Social & chat** · Slack · Discord · Telegram · WhatsApp · Reddit · LinkedIn · Twitter/X · Email

## 🗂 Project structure

```
src/
├── background/      service worker + offscreen clipboard bridge
├── components/      shared React components (LinkRow, Inspector, palette, QR, UI kit)
├── hooks/           React hooks (settings, theme, history, page scan, copy)
├── lib/
│   ├── copy/        clipboard, format registry, copy controller
│   ├── links/       page scanner, model/enrichment, classification, filters, inspector
│   ├── url/         parsing, domain, tracking-param cleaner
│   ├── templates/   template engine + variables
│   ├── qr/          QR generation (SVG + PNG)
│   ├── db/          IndexedDB (history, folders, templates, stats, backup)
│   ├── export/      TXT/CSV/JSON/Markdown/HTML/PDF exporters
│   ├── import/      TXT/CSV/JSON importers
│   ├── settings/    settings store + defaults
│   ├── platform/    chrome.* abstraction (with browser-preview fallback)
│   └── utils/       strings, datetime, id, files
├── popup/           toolbar popup (Links / Page / Tools)
├── options/         standalone settings page
├── library/         full-page dashboard (history, templates, folders, QR, stats…)
├── styles/          Tailwind entry + design-system classes
└── types/           shared, dependency-free domain types
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) and
[`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) for details.

## 🔐 Privacy

Everything stays on your device. No analytics, no accounts, no network calls to
any first-party server. See [`PRIVACY.md`](PRIVACY.md).

## 📦 Packaging for the Chrome Web Store

```bash
npm run zip        # build + package dist/ → release/copy-link-text-<version>.zip
```

See [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) and
[`STORE_LISTING.md`](STORE_LISTING.md).

## 📝 License

MIT © 2026 Copy Link Text — see [`LICENSE`](LICENSE).
