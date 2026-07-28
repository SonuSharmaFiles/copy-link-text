/** String escaping & small text helpers shared across copy formats. */

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape a value destined for an HTML attribute (quotes + angle brackets). */
export function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Escape Markdown link text so brackets/backslashes don't break the link. */
export function escapeMarkdown(value: string): string {
  return value.replace(/([\\[\]])/g, '\\$1');
}

/**
 * Markdown URLs containing spaces or parentheses must be wrapped in angle
 * brackets to stay valid.
 */
export function markdownUrl(url: string): string {
  return /[ ()]/.test(url) ? `<${url}>` : url;
}

/** Quote a CSV field per RFC 4180 when it contains a comma, quote or newline. */
export function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/** Produce a safe double-quoted YAML scalar. */
export function yamlString(value: string): string {
  if (value === '') return '""';
  if (/^[\w./:@-]+$/.test(value) && !/^[-?:,[\]{}#&*!|>'"%@`]/.test(value)) {
    return value;
  }
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/** Collapse internal whitespace and trim — used to sanitize anchor text. */
export function normalizeText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value;
  return `${value.slice(0, Math.max(0, max - 1)).trimEnd()}…`;
}

/** Middle-truncate a long URL so both ends stay legible. */
export function truncateMiddle(value: string, max: number): string {
  if (value.length <= max) return value;
  const half = Math.floor((max - 1) / 2);
  return `${value.slice(0, half)}…${value.slice(value.length - half)}`;
}

/** Title-case a slug or hyphenated token for display. */
export function titleCase(value: string): string {
  return value
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count.toLocaleString()} ${count === 1 ? singular : plural}`;
}
