const bars = (widths: number[]) => widths.map((w, i) => <span key={i} className="skeleton block" style={{ width: `${w}%` }} />);

// Placeholder shaped like the app, shown until saved data is loaded.
export default function Skeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex h-dvh flex-col gap-3 p-3">
      <div className="card flex items-center gap-3 p-4">
        <span className="skeleton !h-9 w-9" /><span className="skeleton w-32" /><span className="skeleton ms-auto w-40" />
      </div>
      <div className="flex min-h-0 flex-1 gap-3">
        <div className="card hidden w-80 space-y-4 p-4 md:block">{bars([100, 60, 85, 70, 90, 55, 75])}</div>
        <div className="flex flex-1 flex-col gap-3">
          <div className="card space-y-4 p-4">{bars([35, 100, 100, 50])}</div>
          <div className="card flex-1 space-y-4 p-4">{bars([25, 90, 70, 80, 45])}</div>
        </div>
      </div>
    </div>
  );
}
