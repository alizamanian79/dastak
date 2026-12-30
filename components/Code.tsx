import { createContext, useContext, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { jsonrepair } from 'jsonrepair';

const re = /(\{\{[^{}]*\}\})|(\/\/.*)|("(?:\\.|[^"\\\n]|)*"(?=\s*:))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(\d+(?:\.\d+)?)\b|\b(true|false|null|const|let|if|else|return|function)\b/g;
const cls = ['', '', 'text-[color:var(--muted)] italic', 'tk-key', 'tk-str', 'tk-num', 'tk-kw'];
type Lang = 'json' | 'js' | 'var';
export const VarLookup = createContext<((name: string) => { value: string; source: string } | undefined) | null>(null);

export function highlight(text: string, lang: Lang, known?: Set<string>) {
  const variable = (v: string, k: number) => <span key={k} data-var={v.slice(2, -2).trim()} className={!known || known.has(v.slice(2, -2).trim()) ? 'tk-var' : 'tk-miss'}>{v}</span>;
  const vars = (s: string) => s.split(/(\{\{[^{}]*\}\})/).map((p, i) => i % 2 ? variable(p, i) : p);
  if (lang === 'var') return <span className="tk-val">{vars(text)}</span>;
  const out: React.ReactNode[] = []; let last = 0;
  for (const m of Array.from(text.matchAll(re))) {
    const g = m.findIndex((x, i) => i > 0 && x !== undefined);
    out.push(text.slice(last, m.index), g === 1 ? variable(m[0], m.index!) : <span key={m.index} className={cls[g]}>{vars(m[0])}</span>);
    last = m.index! + m[0].length;
  }
  return [...out, text.slice(last)];
}

// Repairs common JSON mistakes, then indents. Numbers are never re-parsed, so large IDs stay exact.
export function beautify(src: string) {
  const safe = src.replace(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\{\{([\w.-]+)\}\}/g, (m, str, name) => str ?? `"__VAR__${name}"`);
  const tokens = jsonrepair(safe).match(/"(?:\\.|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g) ?? [];
  let depth = 0; const nl = () => '\n' + '  '.repeat(depth);
  return tokens.map((t, i) => {
    if (t === '{' || t === '[') { depth++; return /^[}\]]$/.test(tokens[i + 1]) ? t : t + nl(); }
    if (t === '}' || t === ']') { depth--; return /^[{\[]$/.test(tokens[i - 1]) ? t : nl() + t; }
    return t === ',' ? t + nl() : t === ':' ? ': ' : t;
  }).join('').replace(/"__VAR__([\w.-]+)"/g, '{{$1}}');
}

type Props = { value: string; onChange: (v: string) => void; lang?: Lang; line?: boolean; known?: Set<string>; placeholder?: string; className?: string; onEnter?: () => void };
export default function Code({ value, onChange, lang = 'var', line, known, placeholder, className = '', onEnter }: Props) {
  const back = useRef<HTMLPreElement>(null);
  const lookup = useContext(VarLookup);
  const [tip, setTip] = useState<{ name: string; x: number; y: number }>();
  const hover = (e: React.MouseEvent) => {
    if (!lookup) return;
    const { clientX: x, clientY: y } = e;
    for (const el of Array.from(back.current!.querySelectorAll<HTMLElement>('[data-var]'))) {
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return setTip({ name: el.dataset.var!, x: r.left, y: r.bottom + 6 });
    }
    setTip(undefined);
  };
  const found = tip && lookup?.(tip.name);
  const shared = `m-0 whitespace-pre px-3 py-2 font-mono text-[13px] leading-5`;
  return (
    <div className={`code relative ${line ? 'h-[38px]' : 'h-56'} ${className}`}>
      <pre ref={back} aria-hidden className={`${shared} pointer-events-none absolute inset-0 overflow-hidden`}>{highlight(value, lang, known ?? (lookup && lang !== 'js' ? { has: (n: string) => n.startsWith('$') || !!lookup(n) } as Set<string> : undefined))}{line ? '        ' : '\n\n\n'}</pre>
      <textarea aria-label={placeholder ?? 'Editor'} className={`${shared} relative block h-full w-full resize-none bg-transparent text-transparent caret-[color:var(--text)] outline-none ${line ? 'no-bar overflow-x-auto overflow-y-hidden' : 'overflow-auto'}`}
        rows={1} wrap="off" spellCheck={false} placeholder={placeholder} value={value}
        onChange={e => onChange(line ? e.target.value.replace(/[\r\n]/g, '') : e.target.value)}
        onKeyDown={e => { if (line && e.key === 'Enter') { e.preventDefault(); onEnter?.(); } }}
        onMouseMove={hover} onMouseLeave={() => setTip(undefined)}
        onScroll={e => { setTip(undefined); back.current!.scrollTop = e.currentTarget.scrollTop; back.current!.scrollLeft = e.currentTarget.scrollLeft; }} />
      {tip && createPortal(<div role="tooltip" dir="ltr" className="card pointer-events-none fixed z-50 max-w-xs break-all px-3 py-2 text-[13px]" style={{ top: tip.y, left: Math.min(tip.x, window.innerWidth - 330) }}>
        <b className="tk-var">{tip.name}</b>
        {found ? <><div className="font-mono">{found.value || '(empty)'}</div><small className="text-muted">{found.source}</small></>
          : <div className="text-danger">{tip.name.startsWith('$') ? 'Dynamic value' : 'Unresolved variable'}</div>}
      </div>, document.body)}
    </div>
  );
}
