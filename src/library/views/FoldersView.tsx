import { useEffect, useMemo, useState } from 'react';
import { FolderPlus, Plus, Trash2, X } from 'lucide-react';
import { clsx } from 'clsx';
import type { Folder, HistoryEntry } from '@/types';
import { ViewHeader, Menu } from '../components/common';
import { Empty } from '@/components/ui/Empty';
import { Favicon } from '@/components/ui/Favicon';
import { DynamicIcon } from '@/components/ui/DynamicIcon';
import { useToast } from '@/components/ui/Toast';
import { useCopy } from '@/hooks/useCopy';
import { createFolder, deleteFolder, listFolders, listHistory, updateHistory } from '@/lib/db/database';
import { historyToRecord } from '@/lib/links/history';
import { normalizeText, pluralize } from '@/lib/utils/strings';

const SUGGESTED = ['Research', 'Clients', 'Shopping', 'Reading', 'Development', 'Marketing', 'Personal'];
const COLORS = ['#4f46e5', '#0ea5e9', '#14b8a6', '#f59e0b', '#f43f5e', '#8b5cf6', '#64748b'];

interface TreeNode extends Folder {
  depth: number;
}

export function FoldersView() {
  const { success } = useToast();
  const { copy } = useCopy();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [parentId, setParentId] = useState<string>('');
  const [color, setColor] = useState(COLORS[0]);

  const refresh = async () => {
    const [f, h] = await Promise.all([listFolders(), listHistory()]);
    setFolders(f);
    setEntries(h);
  };
  useEffect(() => {
    refresh();
  }, []);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) if (e.folderId) map.set(e.folderId, (map.get(e.folderId) ?? 0) + 1);
    return map;
  }, [entries]);

  const tree = useMemo(() => {
    const nodes: TreeNode[] = [];
    const walk = (parent: string | undefined, depth: number) => {
      for (const f of folders.filter((x) => (x.parentId ?? '') === (parent ?? ''))) {
        nodes.push({ ...f, depth });
        walk(f.id, depth + 1);
      }
    };
    walk(undefined, 0);
    return nodes;
  }, [folders]);

  const activeLinks = useMemo(() => entries.filter((e) => e.folderId === active), [entries, active]);

  const add = async (folderName: string) => {
    if (!folderName.trim()) return;
    await createFolder({ name: folderName.trim(), parentId: parentId || undefined, color });
    setName('');
    setParentId('');
    await refresh();
    success('Folder created', folderName.trim());
  };

  const remove = async (id: string) => {
    await deleteFolder(id);
    if (active === id) setActive(null);
    await refresh();
    success('Folder deleted');
  };

  const removeFromFolder = async (id: string) => {
    await updateHistory(id, { folderId: undefined });
    await refresh();
  };

  return (
    <div>
      <ViewHeader title="Folders" description="Group saved links into projects" icon="FolderTree" />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        {/* Folder tree + create */}
        <div className="space-y-4">
          <div className="card space-y-3 p-4">
            <div className="flex items-center gap-2">
              <FolderPlus size={16} className="text-brand-500" />
              <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">New folder</h2>
            </div>
            <div className="flex gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && add(name)}
                placeholder="Folder name"
                className="input"
              />
              <button onClick={() => add(name)} disabled={!name.trim()} className="btn-primary shrink-0 px-3">
                <Plus size={16} />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <select value={parentId} onChange={(e) => setParentId(e.target.value)} className="input py-1.5 text-xs">
                <option value="">Top level</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <div className="flex items-center gap-1.5">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    aria-label={`Color ${c}`}
                    className={clsx('h-5 w-5 rounded-full transition', color === c && 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-black')}
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {SUGGESTED.filter((s) => !folders.some((f) => f.name === s)).map((s) => (
                <button key={s} onClick={() => add(s)} className="chip transition hover:chip-active">
                  <Plus size={11} /> {s}
                </button>
              ))}
            </div>
          </div>

          <div className="card p-2">
            {tree.length === 0 ? (
              <Empty icon="FolderTree" title="No folders yet" description="Create one above or use a suggestion." />
            ) : (
              tree.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setActive(f.id)}
                  style={{ paddingLeft: 12 + f.depth * 18 }}
                  className={clsx(
                    'flex w-full items-center gap-2.5 rounded-lg py-2 pr-2 text-left transition',
                    active === f.id ? 'bg-brand-50 dark:bg-brand-500/10' : 'hover:bg-slate-100 dark:hover:bg-white/5',
                  )}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg" style={{ background: `${f.color}22`, color: f.color }}>
                    <DynamicIcon name={f.icon} size={15} />
                  </span>
                  <span className="flex-1 truncate text-[13px] font-medium text-slate-700 dark:text-slate-200">{f.name}</span>
                  <span className="chip px-1.5 py-0 text-[10px]">{counts.get(f.id) ?? 0}</span>
                  <Menu
                    trigger={<span className="rounded-md p-1 text-slate-400 hover:text-rose"><Trash2 size={13} /></span>}
                    items={[{ label: 'Delete folder', icon: 'Trash2', onClick: () => remove(f.id), danger: true }]}
                  />
                </button>
              ))
            )}
          </div>
        </div>

        {/* Active folder links */}
        <div className="card p-4">
          {active ? (
            <>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {folders.find((f) => f.id === active)?.name}
                </h2>
                <span className="text-xs text-slate-400">{pluralize(activeLinks.length, 'link')}</span>
              </div>
              {activeLinks.length === 0 ? (
                <Empty
                  icon="FolderOpen"
                  title="Empty folder"
                  description="Move links here from History → select → Move."
                />
              ) : (
                <div className="space-y-0.5">
                  {activeLinks.map((e) => (
                    <div key={e.id} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-slate-100/70 dark:hover:bg-white/5">
                      <Favicon url={e.favIconUrl} host={e.host} size={16} />
                      <button onClick={() => copy([historyToRecord(e)], e.format, { source: 'library' })} className="min-w-0 flex-1 text-left">
                        <p className="truncate text-[13px] font-medium text-slate-800 dark:text-slate-100">{normalizeText(e.text) || e.url}</p>
                        <p className="truncate text-[11px] text-slate-400">{e.host}</p>
                      </button>
                      <button onClick={() => removeFromFolder(e.id)} className="rounded-lg p-1.5 text-slate-400 opacity-0 transition hover:bg-slate-200 group-hover:opacity-100 dark:hover:bg-white/10" aria-label="Remove from folder">
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <Empty icon="MousePointerClick" title="Select a folder" description="Pick a folder to see the links inside it." />
          )}
        </div>
      </div>
    </div>
  );
}
