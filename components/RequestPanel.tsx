import Loading from './Loading';
import { useT } from '@/lib/i18n';
import { useState } from 'react';
import { FileText, Sparkles } from 'lucide-react';
import { Auth, Env, findReq, KV, mapTree, Req, uid, useStore, useWs } from '@/lib/store';
import { getToken, Op, Result, send } from '@/lib/runner';
import { resolve } from '@/lib/postman';
import Code, { beautify, highlight, VarLookup } from './Code';
import KVTable from './KVTable';

const tabs = ['params', 'auth', 'headers', 'body', 'pre-request', 'tests'] as const;
const fields: Record<Auth['type'], (keyof Auth)[]> = { none: [], inherit: [], bearer: ['token'], basic: ['user', 'pass'], apikey: ['key', 'value'], oauth2: ['tokenUrl', 'clientId', 'secret', 'token'] };

export default function RequestPanel() {
  const { reqId, history, set, patchWs } = useStore();
  const ws = useWs();
  const t = useT();
  const found = resolve(ws.items, reqId);
  const req = found?.req;
  const [tab, setTab] = useState<(typeof tabs)[number]>('params');
  const [out, setOut] = useState<{ id: string; r?: Result; error?: string }>();
  const [busy, setBusy] = useState(false);
  if (!req) return <main className="card m-3 flex flex-1 items-center justify-center p-8 text-center text-muted">{t('Pick a request from the sidebar, create one, or import your Postman files.')}</main>;

  const up = (p: Partial<Req>) => patchWs(w => ({ items: mapTree(w.items, req.id, i => ({ ...i, ...p } as Req)) }));
  const env = ws.envs.find(e => e.id === ws.envId);
  const active = (l: { key: string; value: string; on: boolean }[] = []) => Object.fromEntries(l.filter(v => v.on).map(v => [v.key, v.value]));
  const vars: Record<string, string> = { ...active(ws.globals), ...found!.vars, ...active(env?.vars) };
  const top = ws.items.find(i => i.kind === 'folder' && findReq(i.children, reqId));
  const saveOps = (ops: Op[]) => ops.length && patchWs(w => {
    const apply = (rows: KV[], scope: Op[0]) => ops.filter(o => o[0] === scope).reduce((l, [, key, value]) =>
      value === null ? l.filter(r => r.key !== key)
        : l.some(r => r.key === key) ? l.map(r => r.key === key ? { ...r, value, on: true } : r)
        : [...l, { key, value, on: true }], rows);
    let { envs, envId, items } = w;
    const colOps = ops.some(o => o[0] === 'col');
    // With no active environment, create one so environment.set is never lost or shadowed.
    if (ops.some(o => o[0] === 'env' || (o[0] === 'col' && !top)) && !envs.some(e => e.id === envId)) {
      envId = uid(); envs = [...envs, { id: envId, name: 'Environment', vars: [] }];
    }
    envs = envs.map(e => e.id === envId ? { ...e, vars: apply(top ? e.vars : apply(e.vars, 'col'), 'env') } : e);
    if (top && colOps) items = items.map(i => {
      if (i.id !== top.id || i.kind !== 'folder') return i;
      const old: any[] = i.raw?.variable ?? [];
      const rows = apply(old.map(v => ({ key: v.key, value: String(v.value ?? ''), on: !v.disabled })), 'col');
      return { ...i, raw: { ...i.raw, variable: rows.map(r => ({ key: r.key, value: r.value, ...(r.on ? {} : { disabled: true }) })) } };
    });
    return { envs, envId, items, globals: apply(w.globals ?? [], 'glob') };
  });
  const lookup = (name: string) => {
    for (const [source, list] of [[env?.name, env?.vars], ['Collection', Object.entries(found!.vars).map(([key, value]) => ({ key, value, on: true }))], ['Globals', ws.globals]] as [string, KV[] | undefined][]) {
      const v = list?.find(x => x.on && x.key === name);
      if (v) return { value: v.secret ? '••••••' : v.value, source };
    }
  };
  const format = () => { try { up({ body: beautify(req.body) }); } catch (e: any) { alert('Could not fix this JSON: ' + e.message); } };
  const run = async () => {
    setBusy(true); setOut(undefined);
    try {
      const r = await send(found!.run, found!.scripts, { env: active(env?.vars), col: found!.vars, glob: active(ws.globals), local: {} });
      saveOps(r.ops);
      setOut({ id: req.id, r });
      set({ history: [{ id: uid(), method: req.method, url: req.url, status: r.res.status }, ...history].slice(0, 50) });
    } catch (e: any) { setOut({ id: req.id, error: e.message }); }
    setBusy(false);
  };
  const token = async () => {
    try { up({ auth: { ...req.auth, token: await getToken(req.auth, vars) } }); }
    catch (e: any) { alert(e.message); }
  };
  const shown = out?.id === req.id ? out : undefined;
  let pretty = shown?.r?.res.body ?? '';
  try { JSON.parse(pretty); pretty = beautify(pretty); } catch {}
  const code = 'input h-48 w-full font-mono text-[13px]';

  return (
    <VarLookup.Provider value={lookup}>
    <main className="enter flex min-w-0 flex-1 flex-col gap-3 overflow-auto p-3">
      <section className="card space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <input aria-label="Request name" className="min-w-0 flex-1 bg-transparent text-lg font-bold" value={req.name} onChange={e => up({ name: e.target.value })} />
          <span className="rounded-full border border-line px-3 py-1 text-muted">{env?.name ?? t('No environment')}</span>
          <button className="ghost" onClick={() => set({ docs: req.id })}><FileText size={15} /><span>{t('Documentation')}</span></button>
        </div>
        <div dir="ltr" className="flex flex-wrap gap-2">
          <select className="input font-bold" value={req.method} onChange={e => up({ method: e.target.value })}>
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'].map(m => <option key={m}>{m}</option>)}
          </select>
          <Code line className="url-field field min-w-[12rem] flex-1" placeholder="https://api.example.com or {{baseUrl}}/path" value={req.url} onChange={url => up({ url })} onEnter={() => !busy && run()} />
          <button className="btn send w-full sm:w-auto" disabled={busy || !req.url} onClick={run}>{busy && <span className="spin" />}<span>{busy ? t('Sending…') : t('Send')}</span></button>
        </div>
        <nav className="flex flex-wrap gap-1">{tabs.map(x => <button key={x} className={`tab ${tab === x ? 'tab-on' : ''}`} onClick={() => setTab(x)}>{t(x === 'tests' ? 'post-response' : x)}</button>)}</nav>
      {tab === 'params' && <KVTable rows={req.params} onChange={params => up({ params })} />}
      {tab === 'headers' && <KVTable rows={req.headers} onChange={headers => up({ headers })} />}
      {tab === 'auth' && <div className="flex max-w-lg flex-col gap-2">
        <select className="input" value={req.auth.type} onChange={e => up({ auth: { ...req.auth, type: e.target.value as Auth['type'] } })}>
          {Object.keys(fields).map(t => <option key={t}>{t}</option>)}
        </select>
        {fields[req.auth.type].map(f => f === 'pass' || f === 'secret'
          ? <input key={f} type="password" className="input" placeholder={f} value={req.auth[f] ?? ''} onChange={e => up({ auth: { ...req.auth, [f]: e.target.value } })} />
          : <Code line key={f} className="field" placeholder={f} value={req.auth[f] ?? ''} onChange={v => up({ auth: { ...req.auth, [f]: v } })} />)}
        {req.auth.type === 'oauth2' && <button className="btn" onClick={token}>{t('Get access token')}</button>}
      </div>}
      {tab === 'body' && <>
        <select className="input w-48" value={req.bodyType} onChange={e => up({ bodyType: e.target.value as Req['bodyType'] })}>
          {['none', 'json', 'text', 'urlencoded'].map(t => <option key={t}>{t}</option>)}
        </select>
        {req.bodyType === 'urlencoded' ? <KVTable rows={req.form} onChange={form => up({ form })} /> : req.bodyType !== 'none' && <>
          {req.bodyType === 'json' && <button className="ghost beautify" onClick={format}><Sparkles size={15} />{t('Beautify and fix JSON')}</button>}
          <Code className="field" lang={req.bodyType === 'json' ? 'json' : 'var'} value={req.body} onChange={body => up({ body })} />
        </>}
      </>}
      {tab === 'pre-request' && <Code className="field" lang="js" placeholder="pm.environment.set('now', Date.now());" value={req.pre} onChange={pre => up({ pre })} />}
      {tab === 'tests' && <Code className="field" lang="js" placeholder="pm.environment.set('token', pm.response.json().access_token);" value={req.test} onChange={test => up({ test })} />}
      </section>
      <section key={shown?.r?.res.time} className="card enter p-4">
        {busy && <Loading label={t('Waiting for the response…')} />}
        {!busy && !shown && <p className="py-6 text-center text-muted">{t('Press Send to see the response.')}</p>}
        {shown?.error && <p className="text-danger">{t('Request failed:')} <bdi>{shown.error}</bdi></p>}
        {shown?.r && <>
          <p className="font-semibold text-ink">{shown.r.res.status} {shown.r.res.statusText}, {shown.r.res.time} ms, {shown.r.res.size} B</p>
          {shown.r.logs.filter(l => l.startsWith('Script')).map((l, i) => <p key={i} className="text-danger">{l}</p>)}
          {shown.r.tests.map((t, i) => <p key={i} className={t.ok ? 'text-ink' : 'text-danger'}>{t.ok ? 'PASS' : 'FAIL'} {t.name} {t.error}</p>)}
          <pre className="mt-2 max-h-96 overflow-auto rounded border border-line bg-field p-3">{pretty.length < 200000 ? highlight(pretty, 'json') : pretty}</pre>
          <details><summary>{t('Response headers')}</summary><pre className="overflow-auto">{JSON.stringify(shown.r.res.headers, null, 2)}</pre></details>
          {shown.r.logs.length > 0 && <pre className="overflow-auto border-t pt-2">{shown.r.logs.join('\n')}</pre>}
        </>}
      </section>
    </main>
    </VarLookup.Provider>
  );
}
