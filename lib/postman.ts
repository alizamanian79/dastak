// Postman v2.1 collections, environments and globals. Unsupported fields are kept in `raw` and exported back.
import { Auth, Item, KV, Req, newReq, uid, Workspace } from './store';

const kv = (l: any[] = []): KV[] => l.map(x => ({ key: x.key ?? '', value: String(x.value ?? ''), on: !x.disabled && x.enabled !== false, initial: String(x.value ?? ''), secret: x.type === 'secret' }));
const out = (l: KV[]) => l.map(x => ({ key: x.key, value: x.value, ...(x.on ? {} : { disabled: true }) }));
const script = (events: any[] = [], listen: string) => [events.find(e => e.listen === listen)?.script?.exec ?? []].flat().join('\n');

function readAuth(a: any): Auth {
  if (!a) return { type: 'inherit' };
  const d: any = Array.isArray(a[a.type]) ? Object.fromEntries(a[a.type].map((x: any) => [x.key, x.value])) : a[a.type] ?? {};
  if (a.type === 'bearer') return { type: 'bearer', token: d.token };
  if (a.type === 'basic') return { type: 'basic', user: d.username, pass: d.password };
  if (a.type === 'apikey' && d.in !== 'query') return { type: 'apikey', key: d.key, value: d.value };
  if (a.type === 'oauth2') return { type: 'oauth2', token: d.accessToken, tokenUrl: d.accessTokenUrl, clientId: d.clientId, secret: d.clientSecret };
  return { type: 'none' };
}
function writeAuth(a: Auth, old: any) {
  if (a.type === 'inherit') return undefined;
  if (a.type === 'none') return old && JSON.stringify(readAuth(old)) === '{"type":"none"}' ? old : { type: 'noauth' };
  const d = a.type === 'bearer' ? { token: a.token } : a.type === 'basic' ? { username: a.user, password: a.pass }
    : a.type === 'apikey' ? { key: a.key, value: a.value } : { accessToken: a.token, accessTokenUrl: a.tokenUrl, clientId: a.clientId, clientSecret: a.secret, grant_type: 'client_credentials' };
  return { type: a.type, [a.type]: Object.entries(d).map(([key, value]) => ({ key, value: value ?? '', type: 'string' })) };
}
const text = (d: any): string => (typeof d === 'string' ? d : d?.content ?? '');
function readItem(x: any): Item {
  if (x.item) { const { item, ...raw } = x; return { id: uid(), kind: 'folder', name: x.name ?? x.info?.name, children: item.map(readItem), raw, description: text(x.description ?? x.info?.description) }; }
  const q = typeof x.request === 'string' ? { url: x.request } : x.request ?? {};
  const full: string = typeof q.url === 'string' ? q.url : q.url?.raw ?? '';
  const i = full.indexOf('?');
  const params = q.url?.query ? kv(q.url.query) : i < 0 ? [] : full.slice(i + 1).split('&').map(p => { const [key, ...v] = p.split('='); return { key, value: v.join('='), on: true }; });
  const b = q.body;
  return {
    ...newReq(x.name), raw: x, description: text(q.description), method: q.method ?? 'GET', url: i < 0 ? full : full.slice(0, i), params,
    headers: Array.isArray(q.header) ? kv(q.header) : [], auth: readAuth(q.auth),
    bodyType: b?.mode === 'urlencoded' ? 'urlencoded' : b?.mode === 'raw' ? (b.options?.raw?.language === 'json' || /^\s*[[{]/.test(b.raw) ? 'json' : 'text') : 'none',
    body: b?.raw ?? '', form: kv(b?.urlencoded), pre: script(x.event, 'prerequest'), test: script(x.event, 'test'),
  };
}
const events = (old: any[] = [], pre: string, test: string) => [
  ...old.filter(e => !['prerequest', 'test'].includes(e.listen)),
  ...([['prerequest', pre], ['test', test]] as const).filter(([, s]) => s).map(([listen, s]) => ({ listen, script: { type: 'text/javascript', exec: s.split('\n') } })),
];
function writeItem(i: Item): any {
  if (i.kind === 'folder') { const { info, ...raw } = i.raw ?? {}; return { ...raw, name: i.name, description: i.description, item: i.children.map(writeItem) }; }
  const old = typeof i.raw?.request === 'object' ? i.raw.request : {};
  const on = i.params.filter(p => p.on && p.key).map(p => `${p.key}=${p.value}`).join('&');
  const body = i.bodyType === 'urlencoded' ? { mode: 'urlencoded', urlencoded: out(i.form) }
    : i.bodyType === 'none' ? (['formdata', 'file', 'graphql'].includes(old.body?.mode) ? old.body : undefined)
    : { mode: 'raw', raw: i.body, options: { raw: { language: i.bodyType } } };
  return { ...i.raw, name: i.name, event: events(i.raw?.event, i.pre, i.test), request: {
    ...old, description: i.description, method: i.method, header: out(i.headers), auth: writeAuth(i.auth, old.auth), body,
    url: { raw: on ? `${i.url}?${on}` : i.url, host: [i.url], query: out(i.params), variable: old.url?.variable },
  } };
}

// Applies what a request inherits from its collection and folders: auth, variables and scripts.
export function resolve(items: Item[], id: string, up: any[] = []): { req: Req; run: Req; scripts: { pre: string[]; test: string[] }; vars: Record<string, string> } | undefined {
  for (const i of items) {
    if (i.kind === 'folder') { const r = resolve(i.children, id, [...up, i.raw ?? {}]); if (r) return r; continue; }
    if (i.id !== id) continue;
    const parentAuth = [...up].reverse().find(r => r.auth)?.auth;
    const join = (listen: string, own: string) => [...up.map(r => script(r.event, listen)), own].filter(s => s.trim());
    let url = i.url;
    for (const v of i.raw?.request?.url?.variable ?? []) url = url.replace(`/:${v.key}`, `/${v.value ?? ''}`);
    const auth = i.auth.type === 'inherit' ? (parentAuth ? readAuth(parentAuth) : { type: 'none' as const }) : i.auth;
    return { req: i, run: { ...i, url, auth }, scripts: { pre: join('prerequest', i.pre), test: join('test', i.test) },
      vars: Object.fromEntries(up.flatMap(r => kv(r.variable)).filter(v => v.on).map(v => [v.key, v.value])) };
  }
}

export function importFile(ws: Workspace, data: any): Workspace {
  if (data.info && Array.isArray(data.item)) return { ...ws, items: [...ws.items, readItem(data)] };
  if (Array.isArray(data.values)) {
    if (data._postman_variable_scope === 'globals') return { ...ws, globals: kv(data.values) };
    const env = { id: uid(), name: data.name ?? 'Environment', vars: kv(data.values) };
    return { ...ws, envs: [...ws.envs, env], envId: ws.envId || env.id };
  }
  if (Array.isArray(data.items) && Array.isArray(data.envs))
    return { ...ws, items: [...ws.items, ...data.items], envs: [...ws.envs, ...data.envs], globals: data.globals ?? ws.globals, description: ws.description || data.description };
  throw new Error('Unsupported file');
}
function download(name: string, data: unknown) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = name; a.click();
}
const values = (l: KV[] = []) => l.map(v => ({ key: v.key, value: v.initial ?? v.value, type: v.secret ? 'secret' : 'default', enabled: v.on }));
export function exportPostman(ws: Workspace) {
  const loose = ws.items.filter(i => i.kind === 'request');
  const cols = [...ws.items.filter(i => i.kind === 'folder'), ...(loose.length ? [{ id: '', kind: 'folder' as const, name: ws.name, children: loose }] : [])];
  cols.forEach(c => {
    const { name, item, description, ...rest } = writeItem(c);
    download(`${name}.postman_collection.json`, { ...rest, info: { ...(c.kind === 'folder' ? c.raw?.info : {}), name, description: description ?? (c.kind === 'folder' && c.id ? '' : ws.description), schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' }, item });
  });
  ws.envs.forEach(e => download(`${e.name}.postman_environment.json`, { name: e.name, values: values(e.vars), _postman_variable_scope: 'environment' }));
  if (ws.globals?.length) download('globals.postman_globals.json', { name: 'Globals', values: values(ws.globals), _postman_variable_scope: 'globals' });
}
export const exportBackup = (ws: Workspace) => download(`${ws.name}.backup.json`, ws);
