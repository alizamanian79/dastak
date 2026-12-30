import { KV, Req } from './store';

export type Res = { status: number; statusText: string; headers: Record<string, string>; body: string; time: number; size: number };
type Vars = Record<string, string>;
export type Scope = 'env' | 'col' | 'glob' | 'local';
export type Scopes = Record<Scope, Vars>;
export type Op = [Scope, string, string | null];
export type Result = { res: Res; ops: Op[]; tests: { name: string; ok: boolean; error?: string }[]; logs: string[] };
type Ran = Omit<Result, 'res'> & { scopes: Scopes };
const merge = (s: Scopes): Vars => ({ ...s.glob, ...s.col, ...s.env, ...s.local });

// Scripts run in a Web Worker: no access to the page or localStorage, and killed after 5s.
const workerSrc = `onmessage = ({data:{code,scopes,res}}) => {
  const ops = [], tests = [], logs = [];
  const all = () => ({ ...scopes.glob, ...scopes.col, ...scopes.env, ...scopes.local });
  const str = v => v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v);
  const set = (s, k, v) => { scopes[s][k] = str(v); ops.push([s, k, str(v)]) };
  const unset = (s, k) => { delete scopes[s][k]; ops.push([s, k, null]) };
  const store = s => ({ get: k => s === 'local' ? all()[k] : scopes[s][k], has: k => k in (s === 'local' ? all() : scopes[s]),
    set: (k, v) => set(s, k, v), unset: k => unset(s, k), clear: () => Object.keys(scopes[s]).forEach(k => unset(s, k)),
    toObject: () => ({ ...(s === 'local' ? all() : scopes[s]) }), replaceIn: t => String(t).replace(/{{([^{}]+)}}/g, (m, k) => all()[k.trim()] ?? m) });
  const check = (c, m) => { if (!c) throw new Error(m) };
  const json = x => JSON.stringify(x);
  const expect = (a, not) => {
    const is = (c, m) => check(not ? !c : c, (not ? 'not: ' : '') + m);
    const c = {
      equal: b => is(a === b, a + ' !== ' + b), eql: b => is(json(a) === json(b), 'not deeply equal'),
      include: b => is(a != null && a.includes(b), 'does not include ' + b),
      property: k => is(a != null && k in Object(a), 'no property ' + k),
      a: t => is((Array.isArray(a) ? 'array' : a === null ? 'null' : typeof a) === t, 'not a ' + t),
      above: n => is(a > n, a + ' is not above ' + n), below: n => is(a < n, a + ' is not below ' + n),
      oneOf: l => is(l.includes(a), a + ' not in list'), lengthOf: n => is(a.length === n, 'length is ' + a.length),
      get ok() { is(!!a, 'not truthy'); return true }, get true() { is(a === true, 'not true'); return true },
      get false() { is(a === false, 'not false'); return true }, get empty() { is(!Object.keys(a).length, 'not empty'); return true },
      get not() { return expect(a, !not) } };
    c.an = c.a; c.contain = c.include; c.equals = c.equal; c.to = c.be = c.been = c.have = c.that = c.and = c;
    c.deep = { equal: c.eql, include: c.include, property: c.property };
    return c;
  };
  const headers = res ? res.headers : {};
  const header = k => headers[Object.keys(headers).find(h => h.toLowerCase() === String(k).toLowerCase())];
  const test = (name, fn) => { try { fn(); tests.push({name, ok: true}) } catch (e) { tests.push({name, ok: false, error: e.message}) } };
  const pm = { environment: store('env'), collectionVariables: store('col'), globals: store('glob'), variables: store('local'), expect, test,
    response: res && { code: res.status, status: res.statusText, responseTime: res.time, headers: { get: header, has: k => header(k) !== undefined },
      text: () => res.body, json: () => JSON.parse(res.body),
      to: { have: { status: s => check(res.status === s || res.statusText === s, 'status is ' + res.status), header: k => check(header(k) !== undefined, 'no header ' + k) },
        be: { get ok() { check(res.status >= 200 && res.status < 300, 'status is ' + res.status); return true }, get success() { return this.ok } } } } };
  // Old-style Postman syntax, common in exported collections.
  const postman = { setEnvironmentVariable: (k, v) => set('env', k, v), getEnvironmentVariable: k => scopes.env[k], clearEnvironmentVariable: k => unset('env', k),
    setGlobalVariable: (k, v) => set('glob', k, v), getGlobalVariable: k => scopes.glob[k], clearGlobalVariable: k => unset('glob', k),
    getResponseHeader: header, setNextRequest: () => {} };
  const legacy = {};
  const console = { log: (...a) => logs.push(a.map(x => typeof x === 'string' ? x : json(x)).join(' ')) };
  console.info = console.warn = console.error = console.log;
  for (const block of code) {
    try { new Function('pm', 'console', 'postman', 'tests', 'responseBody', 'responseCode', 'environment', 'globals', block)
      (pm, console, postman, legacy, res && res.body, res && { code: res.status }, scopes.env, scopes.glob) }
    catch (e) { logs.push('Script error: ' + e.message) }
  }
  Object.entries(legacy).forEach(([name, ok]) => tests.push({ name, ok: !!ok }));
  postMessage({ scopes, ops, tests, logs });
}`;
const runScript = (code: string[], scopes: Scopes, res?: Res) => new Promise<Ran>(resolve => {
  const none = (logs: string[]): Ran => ({ scopes, ops: [], tests: [], logs });
  if (!code.length) return resolve(none([]));
  const url = URL.createObjectURL(new Blob([workerSrc]));
  const w = new Worker(url);
  const done = (r: Ran) => { clearTimeout(t); w.terminate(); URL.revokeObjectURL(url); resolve(r); };
  const t = setTimeout(() => done(none(['Script timed out'])), 5000);
  w.onmessage = e => done(e.data);
  w.onerror = e => done(none(['Script error: ' + e.message]));
  w.postMessage({ code, scopes, res });
});

const dynamic: Record<string, () => string> = { $timestamp: () => String(Math.floor(Date.now() / 1000)), $isoTimestamp: () => new Date().toISOString(), $guid: () => crypto.randomUUID(), $randomUUID: () => crypto.randomUUID(), $randomInt: () => String(Math.floor(Math.random() * 1001)) };
const fill = (s: string, v: Vars) => s.replace(/\{\{([^{}]+)\}\}/g, (m, k) => v[k.trim()] ?? dynamic[k.trim()]?.() ?? m);
const pairs = (list: KV[], v: Vars) => list.filter(x => x.on && x.key).map(x => [fill(x.key, v), fill(x.value, v)]);
const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));

async function proxy(url: string, method: string, headers: Vars, body?: string): Promise<Res> {
  const r = await fetch('/api/proxy', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ url, method, headers, body }) });
  const data = await r.json();
  if (!r.ok) throw new Error(data.error);
  return data;
}

export async function getToken(a: Req['auth'], v: Vars) {
  const form = new URLSearchParams({ grant_type: 'client_credentials', client_id: fill(a.clientId ?? '', v), client_secret: fill(a.secret ?? '', v) });
  const res = await proxy(fill(a.tokenUrl ?? '', v), 'POST', { 'content-type': 'application/x-www-form-urlencoded' }, form.toString());
  const token = JSON.parse(res.body).access_token;
  if (!token) throw new Error('No access_token in response: ' + res.body.slice(0, 200));
  return token as string;
}

export async function send(req: Req, scripts: { pre: string[]; test: string[] }, scopes: Scopes): Promise<Result> {
  const pre = await runScript(scripts.pre, scopes);
  const v = merge(pre.scopes);
  const url = new URL(fill(req.url, v));
  pairs(req.params, v).forEach(([k, x]) => url.searchParams.append(k, x));
  const h: Vars = {};
  const a = req.auth;
  if (a.type === 'bearer' || a.type === 'oauth2') h.authorization = 'Bearer ' + fill(a.token ?? '', v);
  if (a.type === 'basic') h.authorization = 'Basic ' + b64(fill(a.user ?? '', v) + ':' + fill(a.pass ?? '', v));
  if (a.type === 'apikey' && a.key) h[fill(a.key, v).toLowerCase()] = fill(a.value ?? '', v);
  let body: string | undefined;
  if (req.bodyType === 'json') { h['content-type'] = 'application/json'; body = fill(req.body, v); }
  if (req.bodyType === 'text') { h['content-type'] = 'text/plain'; body = fill(req.body, v); }
  if (req.bodyType === 'urlencoded') { h['content-type'] = 'application/x-www-form-urlencoded'; body = new URLSearchParams(pairs(req.form, v)).toString(); }
  pairs(req.headers, v).forEach(([k, x]) => { h[k.toLowerCase()] = x; });
  const res = await proxy(url.toString(), req.method, h, body);
  const post = await runScript(scripts.test, pre.scopes, res);
  return { res, ops: [...pre.ops, ...post.ops], tests: [...pre.tests, ...post.tests], logs: [...pre.logs, ...post.logs] };
}
