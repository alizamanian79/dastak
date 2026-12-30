import Code from './Code';
import { KV } from '@/lib/store';
export default function KVTable({ rows, onChange }: { rows: KV[]; onChange: (r: KV[]) => void }) {
  const edit = (i: number, p: Partial<KV>) => onChange(rows.map((r, j) => j === i ? { ...r, ...p } : r));
  return (
    <div className="space-y-1">
      {rows.map((r, i) => (
        <div key={i} className="flex gap-1">
          <input type="checkbox" className="accent-teal" checked={r.on} onChange={e => edit(i, { on: e.target.checked })} />
          <input className="input w-0 flex-1" placeholder="Key" value={r.key} onChange={e => edit(i, { key: e.target.value })} />
          <Code line className="field w-0 flex-1" placeholder="Value" value={r.value} onChange={value => edit(i, { value })} />
          <button className="ghost" onClick={() => onChange(rows.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button className="ghost" onClick={() => onChange([...rows, { key: '', value: '', on: true }])}>+ Add row</button>
    </div>
  );
}
