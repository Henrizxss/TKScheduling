export function PageHeader({ titulo, sub, children }: { titulo: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="relative flex flex-wrap items-end justify-between gap-3 overflow-hidden rounded-2xl border border-white/60 bg-gradient-to-br from-white/95 via-white/80 to-sky/15 p-5 shadow-sm dark:border-white/10 dark:from-panel dark:via-panel dark:to-iris/10">
      <div className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-iris/10 blur-3xl" />
      <div>
        <h1 className="relative font-display text-3xl font-semibold tracking-tight">{titulo}</h1>
        {sub && <p className="muted relative mt-1 text-sm capitalize">{sub}</p>}
      </div>
      {children && <div className="relative flex flex-wrap items-center gap-2 print:hidden">{children}</div>}
    </div>
  );
}
