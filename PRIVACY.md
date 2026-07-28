# Privacy Policy — Copy Link Text

_Last updated: 2026-07-19_

Copy Link Text is built to be **private by design**. Your data never leaves your
computer.

## What the extension stores

All of the following is stored **locally on your device** using Chrome's
`storage.local` and IndexedDB. None of it is transmitted anywhere.

- **Copy history** — the links you copy (text, URL, host, format, timestamp),
  only when history is enabled (it can be disabled in Settings).
- **Folders, tags, favorites and pins** you create to organize links.
- **Custom templates** you define.
- **Settings** — your theme, default format, scanning options and preferences.

## What the extension does **not** do

- ❌ No accounts, sign-in or cloud sync.
- ❌ No analytics, telemetry or usage tracking.
- ❌ No first-party servers — the extension makes **no network requests** to any
  server operated by us.
- ❌ No selling or sharing of data. There is nobody to share it with.

## Page access

Copy Link Text reads links from a web page **only when you invoke it** — by
opening the popup, clicking one of its context-menu items, or pressing one of
its keyboard shortcuts. It does this using the `activeTab` and `scripting`
permissions, which grant temporary access to the current tab at the moment you
act. The extension does **not** run a background content script and requests
**no standing access** to any website.

## Optional third-party requests you may trigger

- **Favicons.** To show site icons next to links, the extension may load
  favicons from `https://www.google.com/s2/favicons`. You can turn favicons off
  in Settings, in which case no such request is made.

The extension makes no other outbound requests.

## Permissions and why they're needed

| Permission | Why |
| --- | --- |
| `activeTab` + `scripting` | Read links from the current tab when you invoke the extension. |
| `contextMenus` | Add the right-click "Copy Link Text" menu. |
| `storage` + `unlimitedStorage` | Save your history, folders, templates and settings locally. |
| `tabs` | Read the active tab's URL/title and open the Library page. |
| `notifications` | Confirm copies made from menus and shortcuts. |
| `offscreen` | Write to the clipboard from the background (menus/shortcuts). |

## Your control

- Disable history at any time in **Settings → History**.
- Clear history (keeping pinned/favorite items) with one click.
- Export or delete all your data from **Library → Import / Export**.
- Uninstalling the extension removes all locally stored data.

## Contact

Questions about this policy can be raised through the extension's support
channel on its Chrome Web Store listing.
