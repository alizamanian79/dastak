'use client';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import Docs from '@/components/Docs';
import { useT } from '@/lib/i18n';
import Skeleton from '@/components/Skeleton';
import TopBar from '@/components/TopBar';
import EnvEditor from '@/components/EnvEditor';
import { useStore } from '@/lib/store';
import RequestPanel from '@/components/RequestPanel';

export default function Page() {
  const { envEdit, docs, lang, wsId } = useStore();
  const t = useT();
  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr'; }, [lang]);
  useEffect(() => { if (docs) setMenu(false); }, [docs]);
  const [ready, setReady] = useState(false);
  const [menu, setMenu] = useState(false);
  useEffect(() => setReady(true), []); // localStorage state exists only in the browser
  if (!ready) return <Skeleton />;
  return (
    <div className="flex h-dvh flex-col">
      <TopBar />
      <button className="ghost m-2 self-start md:hidden" onClick={() => setMenu(!menu)}>{menu ? <X size={18} /> : <Menu size={18} />}<span>{t(menu ? 'Close' : 'Collections')}</span></button>
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className={`${menu ? 'flex' : 'hidden'} min-h-0 flex-1 md:flex md:flex-none`}><Sidebar onPick={() => setMenu(false)} /></div>
      <div className={`${menu ? 'hidden' : 'flex'} min-h-0 min-w-0 flex-1 md:flex`}>{docs ? <Docs key={wsId + docs} /> : envEdit ? <EnvEditor /> : <RequestPanel />}</div>
      </div>
    </div>
  );
}
