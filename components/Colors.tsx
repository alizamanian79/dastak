import { useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';

const items = { url: 'URL path', var: 'Variable', key: 'JSON key', str: 'Text value', num: 'Number', kw: 'Keyword' };
type Saved = { light?: Record<string, string>; dark?: Record<string, string> };
const css = (o: Record<string, string> = {}) => Object.entries(o).map(([k, v]) => `--${k}:${v};`).join('');

export default function Colors({ open }: { open: boolean }) {
  const t = useT();
  const [saved, setSaved] = useState<Saved>(() => { try { return JSON.parse(localStorage.getItem('colors') ?? '{}'); } catch { return {}; } });
  useEffect(() => { localStorage.setItem('colors', JSON.stringify(saved)); }, [saved]);
  const mode = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
  return (<>
    <style>{`:root:not(.dark){${css(saved.light)}}:root.dark{${css(saved.dark)}}`}</style>
    {open && <div className="card pop absolute end-2 top-full mt-2 w-64 space-y-2 p-4">
      {Object.entries(items).map(([k, label]) => <label key={k} className="flex items-center justify-between">{t(label)}
        <input type="color" value={saved[mode]?.[k] ?? getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim()} onChange={e => setSaved({ ...saved, [mode]: { ...saved[mode], [k]: e.target.value } })} /></label>)}
      <button className="ghost" onClick={() => setSaved({ ...saved, [mode]: {} })}>{t('Reset')}</button>
    </div>}
  </>);
}
