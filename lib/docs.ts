import { Item, Req, Workspace } from './store';
const sensitive = /pass|secret|token|authorization|cookie|api[-_]?key/i;
const mask = (k: string, v: string) => sensitive.test(k) && !v.includes('{{') ? '••••••' : v;
const maskBody = (b: string) => b.replace(/("([^"]*)"\s*:\s*)"((?:\\.|[^"\\])*)"/g, (_, head, k, v) => `${head}"${mask(k, v)}"`);
const L = { en: { toc: 'Contents', auth: 'Authentication', params: 'Query parameters', headers: 'Headers', body: 'Request body' }, fa: { toc: 'فهرست', auth: 'احراز هویت', params: 'پارامترها', headers: 'هدرها', body: 'بدنه‌ی درخواست' } };
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
type Block = { h: number; title: string; desc: string; req?: Req };
const titleOf = (x: { docTitle?: string; name: string }) => x.docTitle?.trim() || x.name;
const walk = (items: Item[], h: number): Block[] => items.flatMap(i => i.kind === 'folder'
  ? [{ h, title: titleOf(i), desc: i.description ?? '' }, ...walk(i.children, Math.min(h + 1, 5))]
  : [{ h, title: titleOf(i), desc: i.description ?? '', req: i }]);
const sections = (r: Req, l: typeof L.en) => {
  const table = (rows: Req['params']) => rows.filter(x => x.on && x.key).map(x => [x.key, mask(x.key, x.value)]);
  const rows = r.bodyType === 'urlencoded' ? table(r.form) : [];
  return { params: table(r.params), headers: table(r.headers), body: r.bodyType === 'none' ? '' : rows.length ? rows.map(x => x.join('=')).join('\n') : maskBody(r.body), auth: ['none', 'inherit'].includes(r.auth.type) ? '' : r.auth.type, l };
};

export function toHtml(ws: Workspace, lang: 'en' | 'fa', docName: string) {
  const l = L[lang], blocks = walk(ws.items, 2);
  const p = (s: string) => s ? `<p class="d">${esc(s)}</p>` : '';
  const body = blocks.map((b, n) => {
    let s = `<h${b.h} id="s${n}">${esc(b.title)}</h${b.h}>${p(b.desc)}`;
    if (!b.req) return s;
    const x = sections(b.req, l);
    s += `<div class="u" dir="ltr"><b>${esc(b.req.method)}</b> ${esc(b.req.url)}</div>`;
    if (x.auth) s += `<p><strong>${l.auth}:</strong> ${x.auth}</p>`;
    for (const k of ['params', 'headers'] as const) if (x[k].length) s += `<strong>${l[k]}</strong><table dir="ltr">${x[k].map(([a, c]) => `<tr><td>${esc(a)}</td><td>${esc(c)}</td></tr>`).join('')}</table>`;
    if (x.body) s += `<strong>${l.body}</strong><pre dir="ltr">${esc(x.body)}</pre>`;
    return `<section>${s}</section>`;
  }).join('');
  return `<!doctype html><html lang="${lang}" dir="${lang === 'fa' ? 'rtl' : 'ltr'}"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(docName)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700&display=swap">
<style>@page{margin:14mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}h2,h3,h4,h5{break-after:avoid}@media print{body{background:#fff;padding:0;max-width:none}}body{font:15px/1.8 Vazirmatn,system-ui;max-width:860px;margin:auto;padding:24px;color:#1f4a52;background:#f4f6fa}h1{border-bottom:4px solid #45c6c0}section{background:#fff;border:1px solid #d5d9e6;border-radius:16px;padding:0 20px 12px;margin:14px 0;break-inside:avoid}.d{white-space:pre-wrap}.u,pre{background:#eef8f8;border-radius:10px;padding:10px;font-family:monospace;overflow:auto;white-space:pre-wrap;word-break:break-all}table{width:100%;border-collapse:collapse}td{border:1px solid #d5d9e6;padding:4px 8px}a{color:#0b6e69}</style>
<h1>${esc(ws.docTitle?.trim() || docName)}</h1>${p(ws.description ?? '')}<nav><h3>${l.toc}</h3>${blocks.map((b, n) => `<div style="margin-inline-start:${(b.h - 2) * 18}px"><a href="#s${n}">${esc(b.title)}</a></div>`).join('')}</nav>${body}</html>`;
}
