import { useEffect, useState } from 'react';

export default function Loading({ label }: { label: string }) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSec((Date.now() - start) / 1000), 100);
    return () => clearInterval(timer);
  }, []);
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-8">
      <span className="loader" />
      <p className="text-muted">{label} <bdi>{sec.toFixed(1)}s</bdi></p>
      {[100, 80, 60].map(w => <span key={w} className="skeleton" style={{ width: `${w}%` }} />)}
    </div>
  );
}
