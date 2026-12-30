import { useState } from 'react';
import { Item, mapTree, useStore, useWs } from '@/lib/store';
import { toHtml } from '@/lib/docs';
import { useT } from '@/lib/i18n';

const flat = (items: Item[]): Item[] => items.flatMap(i => i.kind === 'folder' ? [i, ...flat(i.children)] : [i]);

// Prints the document from a hidden frame; the browser saves it as <name>.pdf.
function printPdf(html: string, name: string) {
  document.getElementById('pdf-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'pdf-frame';
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals'); // no scripts inside the document
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
  frame.onload = async () => {
    const win = frame.contentWindow!;
    await win.document.fonts.ready;
    const old = document.title;
    document.title = name; // used as the suggested file name
    win.focus(); win.print();
    document.title = old;
  };
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

// Wizard order: workspace, then each folder followed by its APIs.
export default function Docs() {
  const { docs, lang, set, patchWs } = useStore();
  const ws = useWs(), t = useT();
  const steps = [ws, ...flat(ws.items)];
  const [docName, setDocName] = useState<string | null>(null);
  const [n, setN] = useState(() => Math.max(0, steps.findIndex(s => s.id === docs)));
  const i = Math.min(n, steps.length - 1), node: any = steps[i];
  const kind = i === 0 ? 'Workspace' : node.kind === 'folder' ? 'Folder' : 'Request';
  const up = (p: { docTitle?: string; description?: string }) => i === 0 ? patchWs(() => p) : patchWs(w => ({ items: mapTree(w.items, node.id, x => ({ ...x, ...p })) }));
  return (
    <main className="card enter m-3 flex min-w-0 flex-1 flex-col gap-3 overflow-auto p-5">
      <div className="flex items-center justify-between"><h2 className="text-lg font-bold">{t('Documentation')}</h2><button className="ghost" onClick={() => set({ docs: '' })}>{t('Close')}</button></div>
      <progress className="h-2 w-full accent-teal" value={i + 1} max={steps.length} />
      <p className="text-muted">{t(kind)} ({i + 1}/{steps.length}) {node.method && <code dir="ltr">{node.method} {node.url}</code>}</p>
      <p className="font-semibold"><bdi>{node.name}</bdi></p>
      <label className="font-semibold">{t('Document title')}<input dir="auto" className="input mt-1 w-full" placeholder={node.name} value={node.docTitle ?? ''} onChange={e => up({ docTitle: e.target.value })} /></label>
      <label className="font-semibold">{t('Description')}<textarea dir="auto" className="input mt-1 h-40 w-full font-normal" value={node.description ?? ''} onChange={e => up({ description: e.target.value })} /></label>
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={i === 0} onClick={() => setN(i - 1)}>{t('Back')}</button>
        <button className="btn send" disabled={i === steps.length - 1} onClick={() => setN(i + 1)}>{t('Next')}</button>
        <span className="flex-1" />
        <button className="btn" onClick={() => setDocName(ws.docTitle?.trim() || ws.name)}>{t('Create PDF')}</button>
      </div>
      {docName !== null && <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 p-4">
        <form className="card pop w-full max-w-sm space-y-3 p-5" onSubmit={e => {
          e.preventDefault();
          const name = docName.trim().replace(/\.pdf$/i, '').replace(/[\\/:*?"<>|]/g, '-');
          if (!name) return;
          setDocName(null);
          printPdf(toHtml(ws, lang, name), name);
        }}>
          <label className="font-semibold">{t('Document name')}<input autoFocus dir="auto" className="input mt-1 w-full" value={docName} onChange={e => setDocName(e.target.value)} /></label>
          <p className="text-muted">{t('In the print window, choose Save as PDF.')}</p>
          <div className="flex justify-end gap-2">
            <button type="button" className="ghost" onClick={() => setDocName(null)}>{t('Cancel')}</button>
            <button className="btn send" disabled={!docName.trim()}>{t('Create PDF')}</button>
          </div>
        </form>
      </div>}
    </main>
  );
}
