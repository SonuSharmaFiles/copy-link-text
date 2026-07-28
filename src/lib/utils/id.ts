/** Generate a collision-resistant id. Prefers crypto.randomUUID when present. */
export function uid(prefix = ''): string {
  const g = globalThis as { crypto?: Crypto };
  const core =
    g.crypto && 'randomUUID' in g.crypto
      ? g.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}_${core}` : core;
}
