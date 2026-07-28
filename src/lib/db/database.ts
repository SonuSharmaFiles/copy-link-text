import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  CopyFormatId,
  Folder,
  HistoryEntry,
  LinkKind,
  Stats,
  Template,
} from '@/types';
import { uid } from '@/lib/utils/id';
import { startOfDay, WEEK_MS } from '@/lib/utils/datetime';
import { DEFAULT_TEMPLATES } from '@/lib/templates/engine';

interface LinkTextDB extends DBSchema {
  history: {
    key: string;
    value: HistoryEntry;
    indexes: { 'by-createdAt': number; 'by-host': string; 'by-folder': string };
  };
  folders: { key: string; value: Folder; indexes: { 'by-order': number } };
  templates: { key: string; value: Template };
}

const DB_NAME = 'copy-link-text';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LinkTextDB>> | null = null;

function getDb(): Promise<IDBPDatabase<LinkTextDB>> {
  if (!dbPromise) {
    dbPromise = openDB<LinkTextDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const history = db.createObjectStore('history', { keyPath: 'id' });
        history.createIndex('by-createdAt', 'createdAt');
        history.createIndex('by-host', 'host');
        history.createIndex('by-folder', 'folderId');

        const folders = db.createObjectStore('folders', { keyPath: 'id' });
        folders.createIndex('by-order', 'order');

        db.createObjectStore('templates', { keyPath: 'id' });
      },
    });
  }
  return dbPromise;
}

/* ------------------------------------------------------------------ *
 * History
 * ------------------------------------------------------------------ */

export async function addHistory(
  entry: Omit<HistoryEntry, 'id' | 'createdAt'>,
  limit = 0,
): Promise<HistoryEntry> {
  const db = await getDb();
  const record: HistoryEntry = { ...entry, id: uid('h'), createdAt: Date.now() };
  await db.put('history', record);
  if (limit > 0) await trimHistory(db, limit);
  return record;
}

/** Delete oldest non-pinned entries once the store exceeds the limit. */
async function trimHistory(db: IDBPDatabase<LinkTextDB>, limit: number): Promise<void> {
  const count = await db.count('history');
  if (count <= limit) return;
  let toRemove = count - limit;
  const tx = db.transaction('history', 'readwrite');
  let cursor = await tx.store.index('by-createdAt').openCursor(null, 'next');
  while (cursor && toRemove > 0) {
    if (!cursor.value.pinned && !cursor.value.favorite) {
      await cursor.delete();
      toRemove -= 1;
    }
    cursor = await cursor.continue();
  }
  await tx.done;
}

export async function listHistory(): Promise<HistoryEntry[]> {
  const db = await getDb();
  const all = await db.getAllFromIndex('history', 'by-createdAt');
  return all.reverse(); // newest first
}

export async function getHistory(id: string): Promise<HistoryEntry | undefined> {
  return (await getDb()).get('history', id);
}

export async function updateHistory(id: string, patch: Partial<HistoryEntry>): Promise<void> {
  const db = await getDb();
  const existing = await db.get('history', id);
  if (!existing) return;
  await db.put('history', { ...existing, ...patch, id });
}

export async function deleteHistory(id: string): Promise<void> {
  await (await getDb()).delete('history', id);
}

export async function deleteHistoryMany(ids: string[]): Promise<void> {
  const db = await getDb();
  const tx = db.transaction('history', 'readwrite');
  await Promise.all(ids.map((id) => tx.store.delete(id)));
  await tx.done;
}

export async function clearHistory(keepPinned = true): Promise<void> {
  const db = await getDb();
  if (!keepPinned) {
    await db.clear('history');
    return;
  }
  const tx = db.transaction('history', 'readwrite');
  let cursor = await tx.store.openCursor();
  while (cursor) {
    if (!cursor.value.pinned && !cursor.value.favorite) await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

/* ------------------------------------------------------------------ *
 * Folders
 * ------------------------------------------------------------------ */

export async function listFolders(): Promise<Folder[]> {
  return (await getDb()).getAllFromIndex('folders', 'by-order');
}

export async function saveFolder(folder: Folder): Promise<void> {
  await (await getDb()).put('folders', folder);
}

export async function createFolder(input: Partial<Folder> & { name: string }): Promise<Folder> {
  const folders = await listFolders();
  const folder: Folder = {
    id: uid('f'),
    name: input.name,
    parentId: input.parentId,
    color: input.color ?? '#4f46e5',
    icon: input.icon ?? 'Folder',
    createdAt: Date.now(),
    order: input.order ?? folders.length,
  };
  await saveFolder(folder);
  return folder;
}

export async function deleteFolder(id: string): Promise<void> {
  const db = await getDb();
  // Detach any history entries and child folders from the removed folder.
  const tx = db.transaction(['folders', 'history'], 'readwrite');
  await tx.objectStore('folders').delete(id);
  let child = await tx.objectStore('folders').openCursor();
  while (child) {
    if (child.value.parentId === id) await child.update({ ...child.value, parentId: undefined });
    child = await child.continue();
  }
  let entry = await tx.objectStore('history').index('by-folder').openCursor(id);
  while (entry) {
    await entry.update({ ...entry.value, folderId: undefined });
    entry = await entry.continue();
  }
  await tx.done;
}

/* ------------------------------------------------------------------ *
 * Templates
 * ------------------------------------------------------------------ */

export async function listTemplates(): Promise<Template[]> {
  const db = await getDb();
  const all = await db.getAll('templates');
  if (all.length === 0) {
    const tx = db.transaction('templates', 'readwrite');
    await Promise.all(DEFAULT_TEMPLATES.map((tpl) => tx.store.put(tpl)));
    await tx.done;
    return [...DEFAULT_TEMPLATES];
  }
  return all.sort((a, b) => a.createdAt - b.createdAt);
}

export async function saveTemplate(tpl: Template): Promise<void> {
  await (await getDb()).put('templates', tpl);
}

export async function deleteTemplate(id: string): Promise<void> {
  await (await getDb()).delete('templates', id);
}

/* ------------------------------------------------------------------ *
 * Statistics
 * ------------------------------------------------------------------ */

export async function getStats(): Promise<Stats> {
  const history = await listHistory();
  const now = Date.now();
  const todayStart = startOfDay(now);
  const weekStart = now - WEEK_MS;

  const domainCounts = new Map<string, number>();
  const formatCounts = new Map<CopyFormatId, number>();
  const kindCounts = new Map<LinkKind, number>();
  let copiedToday = 0;
  let copiedThisWeek = 0;

  for (const h of history) {
    if (h.createdAt >= todayStart) copiedToday += 1;
    if (h.createdAt >= weekStart) copiedThisWeek += 1;
    domainCounts.set(h.host, (domainCounts.get(h.host) ?? 0) + 1);
    formatCounts.set(h.format, (formatCounts.get(h.format) ?? 0) + 1);
    kindCounts.set(h.kind, (kindCounts.get(h.kind) ?? 0) + 1);
  }

  const rank = <K>(map: Map<K, number>, take: number) =>
    [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, take);

  return {
    copiedToday,
    copiedThisWeek,
    copiedTotal: history.length,
    historySize: history.length,
    topDomains: rank(domainCounts, 6).map(([host, count]) => ({ host, count })),
    topFormats: rank(formatCounts, 6).map(([format, count]) => ({ format, count })),
    topKinds: rank(kindCounts, 5).map(([kind, count]) => ({ kind, count })),
  };
}

/* ------------------------------------------------------------------ *
 * Backup & restore
 * ------------------------------------------------------------------ */

export interface Backup {
  version: number;
  app: string;
  exportedAt: number;
  history: HistoryEntry[];
  folders: Folder[];
  templates: Template[];
}

export async function exportBackup(): Promise<Backup> {
  const db = await getDb();
  const [history, folders, templates] = await Promise.all([
    db.getAll('history'),
    db.getAll('folders'),
    db.getAll('templates'),
  ]);
  return { version: DB_VERSION, app: 'copy-link-text', exportedAt: Date.now(), history, folders, templates };
}

/** Restore a backup, merging by id (a matching id is overwritten by a put). */
export async function importBackup(backup: Partial<Backup>): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(['history', 'folders', 'templates'], 'readwrite');
  await Promise.all([
    ...(backup.history ?? []).map((h) => tx.objectStore('history').put(h)),
    ...(backup.folders ?? []).map((f) => tx.objectStore('folders').put(f)),
    ...(backup.templates ?? []).map((t) => tx.objectStore('templates').put(t)),
  ]);
  await tx.done;
}
