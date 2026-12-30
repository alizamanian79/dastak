import { useT } from '@/lib/i18n';
import { useState } from 'react';
import { Eye, FileText, Palette } from 'lucide-react';
import Colors from './Colors';
import { useStore, useWs } from '@/lib/store';

export default function TopBar() {
  const { lang, set, patchWs } = useStore();
  const ws = useWs();
  const t = useT();
  const [logo, setLogo] = useState(true);
  const [peek, setPeek] = useState(false);
  const [colors, setColors] = useState(false);
  const env = ws.envs.find(e => e.id === ws.envId);
  return (
    <header className="card relative z-10 mx-3 mt-3 flex flex-wrap items-center gap-2 px-4 py-2">
      {logo ? <img src="/logo.svg" alt="Logo" className="logo h-9 max-w-[160px] object-contain" onError={() => setLogo(false)} />
        : <span className="logo flex h-9 w-9 items-center justify-center rounded-xl bg-teal font-bold text-[#0d2b2a]">D</span>}
      <strong className="me-auto text-base">Dastak</strong>
      <button className="ghost" onClick={() => set({ docs: ws.id })}><FileText size={18} /><span className="hidden sm:inline">{t('Documentation')}</span></button>
      <button className="ghost" aria-label={t('Colors')} onClick={() => setColors(!colors)}><Palette size={18} /></button>
      <button className="ghost" onClick={() => set({ lang: lang === 'en' ? 'fa' : 'en' })}>{lang === 'en' ? 'فا' : 'EN'}</button>
      <Colors open={colors} />
      <select aria-label="Active environment" className="input max-w-[45vw]" value={ws.envId} onChange={e => patchWs(() => ({ envId: e.target.value }))}>
        <option value="">{t('No environment')}</option>
        {ws.envs.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
      </select>
      <button className="ghost" aria-label="Environment quick look" aria-expanded={peek} onClick={() => setPeek(!peek)}><Eye size={18} /></button>
      {peek && <div className="card pop absolute end-2 top-full mt-2 max-h-[60vh] w-80 overflow-auto p-4">
        {[{ id: env?.id ?? '', name: env?.name ?? t('No environment'), vars: env?.vars ?? [] }, { id: 'globals', name: t('Globals'), vars: ws.globals ?? [] }].map(g => (
          <div key={g.name} className="mb-3">
            <div className="flex justify-between font-bold">{g.name}{g.id && <button className="ghost" onClick={() => { set({ envEdit: g.id, docs: '' }); setPeek(false); }}>{t('Edit')}</button>}</div>
            {g.vars.filter(v => v.on && v.key).map((v, i) => <p key={i} className="truncate"><span className="tk-key">{v.key}</span>: <span className="tk-val">{v.secret ? '••••••' : v.value}</span></p>)}
          </div>
        ))}
      </div>}
    </header>
  );
}
