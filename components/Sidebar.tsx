import { useT } from '@/lib/i18n';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronRight, Download, FilePlus, FileText, FolderPlus, Moon, Upload } from 'lucide-react';
import { Item, mapTree, moveItem, Where, newReq, newWs, uid, useStore, useWs } from '@/lib/store';
import { exportBackup, exportPostman, importFile } from '@/lib/postman';

type Ask = { title: string; value?: string; ok: (v: string) => void };
const color: Record<string, string> = { GET: 'get', POST: 'post', DELETE: 'del' };

export default function Sidebar({ onPick }: { onPick: () => void }) {
  const { workspaces, wsId, reqId, history, set, patchWs } = useStore();
  const ws = useWs();
  const t = useT();
  const [view, setView] = useState<'collections' | 'environments' | 'history'>('collections');
  const [ask, setAsk] = useState<Ask | null>(null);
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState('');
  const pick = (id: string) => { set({ reqId: id, envEdit: '', docs: '' }); onPick(); };
  const openEnv = (id: string) => { set({ envEdit: id, docs: '' }); onPick(); };
  const add = (item: Item, parent?: string) => {
    patchWs(w => ({ items: parent ? mapTree(w.items, parent, f => f.kind === 'folder' ? { ...f, children: [...f.children, item] } : f) : [...w.items, item] }));
    if (parent) setClosed(c => ({ ...c, [parent]: false }));
    if (item.kind === 'request') pick(item.id);
  };
  const addFolder = (parent?: string) => setAsk({ title: t(parent ? 'New folder' : 'New collection'), ok: name => add({ id: uid(), kind: 'folder', name, children: [] }, parent) });
  const [drag, setDrag] = useState('');
  const [over, setOver] = useState<{ id: string; where: Where }>();
  const end = () => { setDrag(''); setOver(undefined); };
  const drop = (target?: string, where?: Where) => {
    if (drag) patchWs(w => ({ items: moveItem(w.items, drag, target, where) }));
    if (target && where === 'inside') setClosed(c => ({ ...c, [target]: false }));
    end();
  };
  const spot = (e: React.DragEvent, folder: boolean): Where => {
    const r = e.currentTarget.getBoundingClientRect(), p = (e.clientY - r.top) / r.height;
    return folder ? (p < 0.25 ? 'before' : p > 0.75 ? 'after' : 'inside') : p < 0.5 ? 'before' : 'after';
  };
  const mark: Record<Where, string> = { before: 'shadow-[inset_0_2px_0_var(--teal)]', after: 'shadow-[inset_0_-2px_0_var(--teal)]', inside: 'ring-2 ring-inset ring-teal' };
  const matches = (i: Item): boolean => i.name.toLowerCase().includes(q.toLowerCase()) || (i.kind === 'folder' && i.children.some(matches));
  const tree = (items: Item[]) => items.filter(i => !q || matches(i)).map(i => {
    const open = !!q || !closed[i.id];
    return (
      <div key={i.id}>
        <div draggable onContextMenu={e => openMenu(e, itemMenu(i))}
          onDragStart={e => { e.dataTransfer.setData('text/plain', i.id); e.dataTransfer.effectAllowed = 'move'; setDrag(i.id); }} onDragEnd={end}
          onDragOver={e => { if (!drag) return; e.preventDefault(); e.stopPropagation(); setOver({ id: i.id, where: spot(e, i.kind === 'folder') }); }}
          onDrop={e => { e.preventDefault(); e.stopPropagation(); drop(i.id, spot(e, i.kind === 'folder')); }}
          className={`group flex items-center rounded-xl ${over?.id === i.id ? mark[over.where] : ''} ${i.id === reqId ? 'bg-teal/20' : 'hover:bg-teal/10'}`}>
          <button className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-start" onClick={() => i.kind === 'request' ? pick(i.id) : setClosed({ ...closed, [i.id]: open })}>
            {i.kind === 'request' ? <b className="w-11 shrink-0 text-[11px]" style={{ color: `var(--${color[i.method] ?? 'put'})` }}>{i.method}</b> : open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            <span className="truncate">{i.name}</span>
          </button>
        </div>
        {i.kind === 'folder' && open && <div className="ms-4 border-s border-line ps-1">{tree(i.children)}</div>}
      </div>
    );
  });
  const load = async (files: FileList | null) => {
    const read: { name: string; data: any }[] = [], failed: string[] = [];
    for (const f of Array.from(files ?? [])) {
      try { read.push({ name: f.name, data: JSON.parse(await f.text()) }); } catch { failed.push(f.name); }
    }
    patchWs(w => read.reduce((next, f) => { try { return importFile(next, f.data); } catch { failed.push(f.name); return next; } }, w));
    if (failed.length) alert('Could not import: ' + failed.join(', '));
    else if (read.length) setView('collections');
  };
  // Files dropped anywhere on the page are imported.
  const [dropping, setDropping] = useState(false);
  useEffect(() => {
    const files = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');
    const move = (e: DragEvent) => { if (files(e)) { e.preventDefault(); setDropping(true); } };
    const leave = (e: DragEvent) => { if (!e.relatedTarget) setDropping(false); };
    const put = (e: DragEvent) => { if (files(e)) { e.preventDefault(); setDropping(false); load(e.dataTransfer!.files); } };
    const all = [['dragover', move], ['dragleave', leave], ['drop', put]] as const;
    all.forEach(([n, f]) => window.addEventListener(n, f));
    return () => all.forEach(([n, f]) => window.removeEventListener(n, f));
  });

  type Entry = [string, () => void, boolean?];
  const [menu, setMenu] = useState<{ x: number; y: number; list: Entry[] }>();
  const openMenu = (e: React.MouseEvent, list: Entry[]) => { e.preventDefault(); e.stopPropagation(); setMenu({ x: e.clientX, y: e.clientY, list }); };
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(undefined);
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    window.addEventListener('click', close); window.addEventListener('resize', close); window.addEventListener('keydown', key);
    return () => { window.removeEventListener('click', close); window.removeEventListener('resize', close); window.removeEventListener('keydown', key); };
  }, [menu]);
  const copy = (i: Item): Item => i.kind === 'folder' ? { ...structuredClone(i), id: uid(), children: i.children.map(copy) } : { ...structuredClone(i), id: uid() };
  const duplicate = (items: Item[], id: string): Item[] => items.flatMap(i =>
    i.id === id ? [i, { ...copy(i), name: i.name + ' copy' }] : [i.kind === 'folder' ? { ...i, children: duplicate(i.children, id) } : i]);
  const rename = (i: Item) => setAsk({ title: t('Rename'), value: i.name, ok: name => patchWs(w => ({ items: mapTree(w.items, i.id, x => ({ ...x, name })) })) });
  const remove = (i: Item) => confirm(`${t('Delete')} “${i.name}”?`) && patchWs(w => ({ items: mapTree(w.items, i.id, () => null) }));
  const docs = (id: string) => { set({ docs: id }); onPick(); };
  const itemMenu = (i: Item): Entry[] => [
    ...(i.kind === 'folder' ? [['Add request', () => add(newReq(), i.id)], ['Add folder', () => addFolder(i.id)]] as Entry[]
      : [['Open', () => pick(i.id)], ['Copy URL', () => navigator.clipboard?.writeText(i.url)]] as Entry[]),
    ['Rename', () => rename(i)],
    ['Duplicate', () => patchWs(w => ({ items: duplicate(w.items, i.id) }))],
    ['Export to Postman', () => exportPostman({ ...ws, items: [i], envs: [], globals: [] })],
    ['Documentation', () => docs(i.id)],
    ['Delete', () => remove(i), true],
  ];
  const newEnv = () => setAsk({ title: t('New environment'), ok: name => { const id = uid(); patchWs(w => ({ envs: [...w.envs, { id, name, vars: [] }], envId: id })); openEnv(id); } });
  const envMenu = (id: string): Entry[] => {
    const e = ws.envs.find(x => x.id === id);
    if (!e) return [['Open', () => openEnv(id)], ['Export to Postman', () => exportPostman({ ...ws, items: [], envs: [] })]];
    return [
      ['Open', () => openEnv(id)],
      ws.envId === id ? ['Deactivate', () => patchWs(() => ({ envId: '' }))] : ['Set active', () => patchWs(() => ({ envId: id }))],
      ['Rename', () => setAsk({ title: t('Rename'), value: e.name, ok: name => patchWs(w => ({ envs: w.envs.map(x => x.id === id ? { ...x, name } : x) })) })],
      ['Duplicate', () => patchWs(w => ({ envs: [...w.envs, { ...structuredClone(e), id: uid(), name: e.name + ' copy' }] }))],
      ['Export to Postman', () => exportPostman({ ...ws, items: [], envs: [e], globals: [] })],
      ['Delete', () => { if (!confirm(`${t('Delete')} “${e.name}”?`)) return; patchWs(w => ({ envs: w.envs.filter(x => x.id !== id), envId: w.envId === id ? '' : w.envId })); set({ envEdit: '' }); }, true],
    ];
  };
  const newSpace = () => setAsk({ title: t('New workspace'), ok: n => { const w = newWs(n); set({ workspaces: [...workspaces, w], wsId: w.id, reqId: '' }); } });
  const spaceMenu: Entry[] = [
    ['New workspace', newSpace],
    ['Rename', () => setAsk({ title: t('Rename'), value: ws.name, ok: name => patchWs(() => ({ name })) })],
    ['Duplicate', () => { const w = { ...structuredClone(ws), id: uid(), name: ws.name + ' copy', items: ws.items.map(copy) }; set({ workspaces: [...workspaces, w], wsId: w.id, reqId: '' }); }],
    ['Export to Postman', () => exportPostman(ws)],
    ['Backup', () => exportBackup(ws)],
    ...(workspaces.length > 1 ? [['Delete', () => { if (!confirm(`${t('Delete')} “${ws.name}”?`)) return; const rest = workspaces.filter(w => w.id !== wsId); set({ workspaces: rest, wsId: rest[0].id, reqId: '' }); }, true]] as Entry[] : []),
  ];
  const theme = () => { const dark = document.documentElement.classList.toggle('dark'); localStorage.setItem('theme', dark ? 'dark' : 'light'); };
  return (
    <aside className="card m-3 flex min-h-0 flex-1 flex-col gap-3 p-3 md:me-0 md:w-80 md:flex-none">
      <div className="flex gap-1">
        <select onContextMenu={e => openMenu(e, spaceMenu)} aria-label="Workspace" className="input min-w-0 flex-1 font-semibold" value={wsId} onChange={e => set({ wsId: e.target.value, reqId: '' })}>
          {workspaces.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
        </select>
        <button className="btn" onClick={() => setAsk({ title: t('New workspace'), ok: n => { const w = newWs(n); set({ workspaces: [...workspaces, w], wsId: w.id, reqId: '' }); } })}>{t('New')}</button>
        <button className="ghost" aria-label="Switch light or dark theme" onClick={theme}><Moon size={18} /></button>
      </div>
      <div className="flex flex-wrap gap-1">
        <label className="ghost cursor-pointer"><Upload size={15} />{t('Import')}<input type="file" multiple accept=".json" className="sr-only" onChange={e => { load(e.target.files); e.target.value = ''; }} /></label>
        <button className="ghost" onClick={() => exportPostman(ws)}><Download size={15} />{t('Export to Postman')}</button>
        <button className="ghost" onClick={() => exportBackup(ws)}>{t('Backup')}</button>
      </div>
      <nav className="flex gap-1 overflow-x-auto">
        {(['collections', 'environments', 'history'] as const).map(v => <button key={v} className={`tab ${view === v ? 'tab-on' : ''}`} onClick={() => setView(v)}>{t(v)}</button>)}
      </nav>
      <div className="min-h-0 flex-1 space-y-1 overflow-auto" onScroll={() => setMenu(undefined)}
        onContextMenu={e => { if ((e.target as HTMLElement).closest('input') || view === 'history') return; openMenu(e, view === 'collections' ? [['Request', () => add(newReq())], ['Collection', () => addFolder()]] : [['Environment', newEnv]]); }}>
        {view === 'collections' && <>
          <input className="input w-full" placeholder={t('Search requests')} value={q} onChange={e => setQ(e.target.value)} />
          <button className="ghost" onClick={() => add(newReq())}><FilePlus size={15} />{t('Request')}</button>
          <button className="ghost" onClick={() => addFolder()}><FolderPlus size={15} />{t('Collection')}</button>
          {tree(ws.items)}
          {drag && <div className="rounded-xl border border-dashed border-teal p-4 text-center text-muted"
            onDragOver={e => { e.preventDefault(); setOver(undefined); }} onDrop={e => { e.preventDefault(); drop(); }}>{t('Drop here to move out of collections')}</div>}
          {!ws.items.length && <p className="py-6 text-center text-muted">{t('No requests yet. Create one or import a collection.')}</p>}
        </>}
        {view === 'environments' && <>
          <button className="ghost" onClick={() => setAsk({ title: t('New environment'), ok: name => { const id = uid(); patchWs(w => ({ envs: [...w.envs, { id, name, vars: [] }], envId: id })); openEnv(id); } })}><FilePlus size={15} />{t('Environment')}</button>
          {[{ id: 'globals', name: 'Globals' }, ...ws.envs].map(e => (
            <button key={e.id} className="ghost w-full" onContextMenu={ev => openMenu(ev, envMenu(e.id))} onClick={() => openEnv(e.id)}><span className="flex-1 truncate text-start">{e.name}</span>{ws.envId === e.id && <b className="tk-str">✓ active</b>}</button>
          ))}
        </>}
        {view === 'history' && (history.length ? history.map(h => (
          <button key={h.id} className="ghost w-full" onClick={() => add({ ...newReq(h.url), method: h.method, url: h.url })}><b>{h.status}</b><span className="truncate">{h.method} {h.url}</span></button>
        )) : <p className="py-6 text-center text-muted">{t('Sent requests appear here.')}</p>)}
      </div>
      {menu && createPortal(<div role="menu" className="card fixed z-40 w-48 p-1" style={{ left: Math.min(menu.x, window.innerWidth - 200), top: Math.min(menu.y, window.innerHeight - menu.list.length * 36 - 16) }} onContextMenu={e => e.preventDefault()}>
        {menu.list.map(([label, run, danger]) => <button key={label} role="menuitem" className={`ghost w-full ${danger ? '!text-danger' : ''}`} onClick={() => { setMenu(undefined); run(); }}>{t(label as any)}</button>)}
      </div>, document.body)}
      {dropping && createPortal(<div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6">
        <div className="card border-2 border-dashed !border-teal px-10 py-8 text-lg font-bold">{t('Drop files to import')}</div>
      </div>, document.body)}
      {ask && <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
        <div className="card w-full max-w-sm space-y-3 p-5" role="dialog" aria-label={ask.title}>
          <h2 className="text-base font-bold">{ask.title}</h2>
          <input autoFocus className="input w-full" placeholder={t('Name')} value={ask.value ?? ''} onChange={e => setAsk({ ...ask, value: e.target.value })}
            onKeyDown={e => { if (e.key === 'Enter' && ask.value?.trim()) { ask.ok(ask.value.trim()); setAsk(null); } if (e.key === 'Escape') setAsk(null); }} />
          <div className="flex justify-end gap-2">
            <button className="ghost" onClick={() => setAsk(null)}>{t('Cancel')}</button>
            <button className="btn" disabled={!ask.value?.trim()} onClick={() => { ask.ok(ask.value!.trim()); setAsk(null); }}>{t('Save')}</button>
          </div>
        </div>
      </div>}
    </aside>
  );
}
