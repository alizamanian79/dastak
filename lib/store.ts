import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type KV = { key: string; value: string; on: boolean; initial?: string; secret?: boolean };
export type Auth = { type: 'none' | 'inherit' | 'bearer' | 'basic' | 'apikey' | 'oauth2'; token?: string; user?: string; pass?: string; key?: string; value?: string; tokenUrl?: string; clientId?: string; secret?: string };
export type Req = { id: string; kind: 'request'; name: string; method: string; url: string; params: KV[]; headers: KV[]; auth: Auth; bodyType: 'none' | 'json' | 'text' | 'urlencoded'; body: string; form: KV[]; pre: string; test: string; raw?: any; description?: string; docTitle?: string };
export type Folder = { id: string; kind: 'folder'; name: string; children: Item[]; raw?: any; description?: string; docTitle?: string };
export type Item = Req | Folder;
export type Env = { id: string; name: string; vars: KV[] };
export type Workspace = { id: string; name: string; items: Item[]; envs: Env[]; envId: string; globals?: KV[]; description?: string; docTitle?: string };

export const uid = () => Math.random().toString(36).slice(2, 10);
export const newReq = (name = 'New request'): Req => ({ id: uid(), kind: 'request', name, method: 'GET', url: '', params: [], headers: [], auth: { type: 'none' }, bodyType: 'none', body: '', form: [], pre: '', test: '' });
export const newWs = (name: string): Workspace => ({ id: uid(), name, items: [], envs: [], envId: '' });

export const mapTree = (items: Item[], id: string, fn: (i: Item) => Item | null): Item[] =>
  items.flatMap(i => {
    if (i.id === id) { const r = fn(i); return r ? [r] : []; }
    return [i.kind === 'folder' ? { ...i, children: mapTree(i.children, id, fn) } : i];
  });
const findItem = (items: Item[], id: string): Item | undefined => {
  for (const i of items) {
    const r = i.id === id ? i : i.kind === 'folder' ? findItem(i.children, id) : undefined;
    if (r) return r;
  }
};
export type Where = 'before' | 'after' | 'inside';
// Drag and drop: move an item next to, or into, another one. No target means the end of the root.
export const moveItem = (items: Item[], id: string, target?: string, where: Where = 'inside'): Item[] => {
  const item = findItem(items, id);
  if (!item || id === target || (target && item.kind === 'folder' && findItem(item.children, target))) return items;
  const rest = mapTree(items, id, () => null);
  if (!target) return [...rest, item];
  const put = (l: Item[]): Item[] => l.flatMap(i => {
    if (i.id === target) return where === 'before' ? [item, i] : where === 'after' ? [i, item] : i.kind === 'folder' ? [{ ...i, children: [...i.children, item] }] : [i, item];
    return [i.kind === 'folder' ? { ...i, children: put(i.children) } : i];
  });
  return put(rest);
};
export const findReq = (items: Item[], id: string): Req | undefined => {
  for (const i of items) {
    const r = i.kind === 'request' ? (i.id === id ? i : undefined) : findReq(i.children, id);
    if (r) return r;
  }
};

type State = {
  workspaces: Workspace[]; wsId: string; reqId: string; envEdit: string; docs: string; lang: 'en' | 'fa';
  history: { id: string; method: string; url: string; status: number }[];
  set: (p: Partial<State>) => void;
  patchWs: (fn: (w: Workspace) => Partial<Workspace>) => void;
};
const first = newWs('My Workspace');
const sample = { ...newReq('Sample request'), url: 'https://jsonplaceholder.typicode.com/todos/1', test: "pm.test('status is 200', () => pm.response.to.have.status(200));" };
first.items = [sample];

// Keep data saved under the app's previous name.
try { const old = localStorage.getItem('api-client'); if (old && !localStorage.getItem('dastak')) localStorage.setItem('dastak', old); } catch {}

export const useStore = create<State>()(persist(set => ({
  workspaces: [first], wsId: first.id, reqId: sample.id, envEdit: '', docs: '', lang: 'en', history: [],
  set: p => set(p),
  patchWs: fn => set(s => ({ workspaces: s.workspaces.map(w => w.id === s.wsId ? { ...w, ...fn(w) } : w) })),
}), { name: 'dastak' }));
export const useWs = () => useStore(s => s.workspaces.find(w => w.id === s.wsId)!);
