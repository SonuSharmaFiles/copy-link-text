import { defineManifest } from '@crxjs/vite-plugin';
import pkg from './package.json';

/**
 * Copy Link Text — Manifest V3.
 *
 * Permissions are deliberately minimal. The extension reads links from a page
 * only when the user invokes it (popup, context menu or keyboard command), so
 * `activeTab` + `scripting` grant page access on demand — a fresh install
 * requests ZERO standing host permissions and never runs a content script in
 * the background.
 */
export default defineManifest({
  manifest_version: 3,
  name: 'Copy Link Text — Copy Any Link, Your Way',
  short_name: 'Copy Link Text',
  description:
    'Copy link text, URLs, titles, alt text, Markdown, HTML, rich text and dozens more formats from any page. Bulk-copy, filter, template & organize links.',
  version: pkg.version,
  version_name: pkg.version,
  icons: {
    16: 'icons/icon-16.png',
    32: 'icons/icon-32.png',
    48: 'icons/icon-48.png',
    128: 'icons/icon-128.png',
  },
  action: {
    default_popup: 'src/popup/index.html',
    default_title: 'Copy Link Text',
    default_icon: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
  },
  options_ui: {
    page: 'src/options/index.html',
    open_in_tab: true,
  },
  background: {
    service_worker: 'src/background/service-worker.ts',
    type: 'module',
  },
  permissions: [
    'storage',
    'unlimitedStorage',
    'activeTab',
    'scripting',
    'contextMenus',
    'tabs',
    'notifications',
    'offscreen',
  ],
  commands: {
    _execute_action: {
      suggested_key: { default: 'Alt+Shift+L', mac: 'Alt+Shift+L' },
      description: 'Open Copy Link Text',
    },
    'copy-all-links': {
      suggested_key: { default: 'Alt+Shift+K', mac: 'Alt+Shift+K' },
      description: 'Copy every link URL on the page',
    },
    'copy-all-links-markdown': {
      suggested_key: { default: 'Alt+Shift+M', mac: 'Alt+Shift+M' },
      description: 'Copy every link on the page as Markdown',
    },
    'open-library': {
      suggested_key: { default: 'Alt+Shift+H', mac: 'Alt+Shift+H' },
      description: 'Open the Link Library',
    },
    'copy-page-link': {
      description: 'Copy the current page as a link',
    },
  },
  minimum_chrome_version: '116',
});
