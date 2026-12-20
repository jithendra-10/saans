/** Grey placeholder blocks shaped like the result cards, shown while the first answer loads. */
export function ResultSkeleton() {
  const block = "animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none";
  return (
    <div aria-hidden className="grid gap-4">
      <div className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
        <div className="flex gap-3">
          <div className={`size-12 shrink-0 rounded-full ${block}`} />
          <div className="flex-1 space-y-2">
            <div className={`h-3 w-16 ${block}`} />
            <div className={`h-7 w-28 ${block}`} />
            <div className={`h-4 w-full ${block}`} />
            <div className={`h-4 w-3/4 ${block}`} />
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <div className={`h-16 w-20 ${block}`} />
          <div className="space-y-2">
            <div className={`h-5 w-24 ${block}`} />
            <div className={`h-3 w-32 ${block}`} />
          </div>
        </div>
      </div>
      <div className="rounded-2xl bg-surface p-4 shadow-card ring-1 ring-line">
        <div className={`h-4 w-40 ${block}`} />
        <div className="mt-4 flex h-28 items-end gap-1">
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} className={`flex-1 ${block}`} style={{ height: `${35 + ((i * 37) % 55)}%` }} />
          ))}
        </div>
      </div>
    </div>
  );
}
