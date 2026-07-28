import { useEffect, useMemo, useRef, useState } from 'react';
import { Copy, CopyPlus, Plus, Save, Trash2, Wand2 } from 'lucide-react';
import { clsx } from 'clsx';
import type { Template } from '@/types';
import { ViewHeader } from '../components/common';
import { Empty } from '@/components/ui/Empty';
import { useToast } from '@/components/ui/Toast';
import { useCopy } from '@/hooks/useCopy';
import { listTemplates, saveTemplate, deleteTemplate } from '@/lib/db/database';
import { TEMPLATE_VARIABLES, previewTemplate, DEFAULT_TEMPLATES } from '@/lib/templates/engine';
import { uid } from '@/lib/utils/id';

interface Draft {
  id: string | null;
  name: string;
  pattern: string;
  builtin: boolean;
}

const BLANK: Draft = { id: null, name: '', pattern: '', builtin: false };

export function TemplatesView() {
  const { success } = useToast();
  const { copyWithTemplate } = useCopy();
  const [templates, setTemplates] = useState<Template[]>([]);
  const [draft, setDraft] = useState<Draft>(BLANK);
  const patternRef = useRef<HTMLTextAreaElement>(null);

  const refresh = () => listTemplates().then(setTemplates);
  useEffect(() => {
    refresh();
  }, []);

  const preview = useMemo(() => (draft.pattern ? previewTemplate(draft.pattern) : ''), [draft.pattern]);

  const edit = (tpl: Template) => setDraft({ id: tpl.id, name: tpl.name, pattern: tpl.pattern, builtin: tpl.builtin });

  const insertToken = (token: string) => {
    const ta = patternRef.current;
    const insert = `{{${token}}}`;
    if (!ta) {
      setDraft((d) => ({ ...d, pattern: d.pattern + insert }));
      return;
    }
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const next = ta.value.slice(0, start) + insert + ta.value.slice(end);
    setDraft((d) => ({ ...d, pattern: next }));
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = start + insert.length;
    });
  };

  const save = async () => {
    if (!draft.name.trim() || !draft.pattern.trim()) return;
    const tpl: Template = {
      id: draft.id ?? uid('tpl'),
      name: draft.name.trim(),
      pattern: draft.pattern,
      builtin: false,
      createdAt: draft.id ? templates.find((t) => t.id === draft.id)?.createdAt ?? Date.now() : Date.now(),
    };
    await saveTemplate(tpl);
    await refresh();
    setDraft(BLANK);
    success('Template saved', tpl.name);
  };

  const duplicate = (tpl: Template) =>
    setDraft({ id: null, name: `${tpl.name} copy`, pattern: tpl.pattern, builtin: false });

  const remove = async (id: string) => {
    await deleteTemplate(id);
    await refresh();
    if (draft.id === id) setDraft(BLANK);
    success('Template deleted');
  };

  const testCopy = () =>
    copyWithTemplate(
      [{ url: 'https://example.com/article', text: 'Example article', kind: 'link' }],
      draft.pattern,
      draft.name || 'Template',
      {},
    );

  return (
    <div>
      <ViewHeader
        title="Templates"
        description="Design reusable copy formats with variables"
        icon="Braces"
        actions={
          <button onClick={() => setDraft(BLANK)} className="btn-primary px-3 py-2 text-xs">
            <Plus size={14} /> New template
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* List */}
        <div className="space-y-2">
          {templates.length === 0 && <Empty icon="Braces" title="No templates" description="Create one to get started." />}
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              className={clsx(
                'card flex items-center gap-3 p-3 transition',
                draft.id === tpl.id && 'border-brand-400 ring-2 ring-brand-500/20',
              )}
            >
              <button onClick={() => edit(tpl)} className="min-w-0 flex-1 text-left">
                <div className="flex items-center gap-2">
                  <p className="truncate text-[13px] font-semibold text-slate-800 dark:text-slate-100">{tpl.name}</p>
                  {tpl.builtin && <span className="chip px-1.5 py-0 text-[10px]">Built-in</span>}
                </div>
                <p className="truncate font-mono text-[11px] text-slate-400">{tpl.pattern}</p>
              </button>
              <button
                onClick={() => copyWithTemplate([{ url: 'https://example.com/article', text: 'Example article', kind: 'link' }], tpl.pattern, tpl.name, {})}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-brand-600 dark:hover:bg-white/10"
                aria-label="Test copy"
              >
                <Copy size={15} />
              </button>
              {tpl.builtin ? (
                <button onClick={() => duplicate(tpl)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Duplicate">
                  <CopyPlus size={15} />
                </button>
              ) : (
                <button onClick={() => remove(tpl.id)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose/10 hover:text-rose" aria-label="Delete">
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))}
          <p className="px-1 pt-1 text-[11px] text-slate-400">
            Built-in templates ({DEFAULT_TEMPLATES.length}) can be duplicated and customized.
          </p>
        </div>

        {/* Editor */}
        <div className="card space-y-4 p-4">
          <div className="flex items-center gap-2">
            <Wand2 size={16} className="text-brand-500" />
            <h2 className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {draft.id ? 'Edit template' : 'New template'}
            </h2>
          </div>

          <div>
            <label className="label mb-1 block">Name</label>
            <input
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              placeholder="e.g. Cited reference"
              className="input"
            />
          </div>

          <div>
            <label className="label mb-1 block">Pattern</label>
            <textarea
              ref={patternRef}
              value={draft.pattern}
              onChange={(e) => setDraft((d) => ({ ...d, pattern: e.target.value }))}
              placeholder="[{{text}}]({{url}})"
              rows={3}
              className="input resize-none font-mono text-[13px]"
            />
          </div>

          <div>
            <label className="label mb-1.5 block">Insert variable</label>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((v) => (
                <button key={v.token} onClick={() => insertToken(v.token)} title={v.description} className="chip transition hover:chip-active">
                  {`{{${v.token}}}`}
                </button>
              ))}
            </div>
          </div>

          {draft.pattern && (
            <div>
              <label className="label mb-1 block">Preview</label>
              <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 font-mono text-[12px] text-slate-700 dark:bg-white/5 dark:text-slate-200">
                {preview}
              </pre>
            </div>
          )}

          <div className="flex items-center gap-2 pt-1">
            <button onClick={save} disabled={!draft.name.trim() || !draft.pattern.trim()} className="btn-primary flex-1 py-2 text-sm">
              <Save size={15} /> {draft.id ? 'Update' : 'Save'} template
            </button>
            <button onClick={testCopy} disabled={!draft.pattern.trim()} className="btn-soft py-2 text-sm">
              <Copy size={15} /> Test
            </button>
            {draft.id && (
              <button onClick={() => setDraft(BLANK)} className="btn-ghost py-2 text-sm">
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
