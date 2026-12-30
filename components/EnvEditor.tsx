import { useT } from '@/lib/i18n';
import { useState } from 'react';
import { Eye, EyeOff, Trash2 } from 'lucide-react';
import { KV, useStore, useWs } from '@/lib/store';
import Code from './Code';

export default function EnvEditor() {
  const { envEdit, set, patchWs } = useStore();
  const ws = useWs();
  const t = useT();
  const [show, setShow] = useState(false);
  const env = ws.envs.find(e => e.id === envEdit);
  if (!env && envEdit !== 'globals') return null;
  const rows = env ? env.vars : ws.globals ?? [];
  const save = (vars: KV[]) => patchWs(w => env ? { envs: w.envs.map(e => e.id === env.id ? { ...e, vars } : e) } : { globals: vars });
  const all = [...rows, { key: '', value: '', on: true } as KV]; // trailing blank row, as in Postman
  const edit = (i: number, p: Partial<KV>) => save(all.map((r, j) => j === i ? { ...r, ...p } : r).filter((r, j) => j < rows.length || j === i));
  const cell = (i: number, r: KV, field: 'initial' | 'value', label: string) => r.secret && !show
    ? <input type="password" aria-label={label} className="input w-full" value={r[field] ?? ''} onChange={e => edit(i, { [field]: e.target.value })} />
    : <Code line className="field" placeholder={label} value={r[field] ?? ''} onChange={v => edit(i, { [field]: v })} />;
  return (
    <main className="card enter m-3 flex min-w-0 flex-1 flex-col gap-3 overflow-auto p-4">
      <div className="flex flex-wrap items-center gap-2">
        {env ? <input aria-label="Environment name" className="min-w-0 flex-1 bg-transparent text-lg font-bold" value={env.name} onChange={e => patchWs(w => ({ envs: w.envs.map(x => x.id === env.id ? { ...x, name: e.target.value } : x) }))} />
          : <h2 className="flex-1 text-lg font-bold">{t('Globals')}</h2>}
        <button className="ghost" onClick={() => setShow(!show)}>{show ? <EyeOff size={15} /> : <Eye size={15} />}<span>{t('Secrets')}</span></button>
        <button className="ghost" onClick={() => save(rows.map(r => ({ ...r, initial: r.value })))}>{t('Persist all')}</button>
        <button className="ghost" onClick={() => save(rows.map(r => ({ ...r, value: r.initial ?? r.value })))}>{t('Reset all')}</button>
        {env && <>
          <button className="ghost" onClick={() => patchWs(() => ({ envId: env.id }))}>{ws.envId === env.id ? '✓ Active' : t('Set active')}</button>
          <button className="ghost" aria-label="Delete environment" onClick={() => { if (!confirm(`Delete “${env.name}”?`)) return; patchWs(w => ({ envs: w.envs.filter(e => e.id !== env.id), envId: w.envId === env.id ? '' : w.envId })); set({ envEdit: '' }); }}><Trash2 size={15} /></button>
        </>}
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="env-row font-semibold text-muted"><span /><span>{t('Variable')}</span><span>{t('Type')}</span><span>{t('Initial value')}</span><span>{t('Current value')}</span><span /></div>
          {all.map((r, i) => (
            <div key={i} className="env-row">
              <input type="checkbox" aria-label="Enabled" className="accent-teal" checked={r.on} onChange={e => edit(i, { on: e.target.checked })} />
              <input aria-label="Variable" className="input w-full" placeholder="Add new variable" value={r.key} onChange={e => edit(i, { key: e.target.value })} />
              <select aria-label="Type" className="input" value={r.secret ? 'secret' : 'default'} onChange={e => edit(i, { secret: e.target.value === 'secret' })}><option>default</option><option>secret</option></select>
              {cell(i, r, 'initial', 'Initial value')}
              {cell(i, r, 'value', 'Current value')}
              {i < rows.length ? <button className="ghost" aria-label="Remove" onClick={() => save(rows.filter((_, j) => j !== i))}><Trash2 size={14} /></button> : <span />}
            </div>
          ))}
        </div>
      </div>
      <p className="text-muted">Requests use the current value. Export to Postman writes the initial value when there is one.</p>
    </main>
  );
}
