import { GitCommit } from "lucide-react";

export type Toast = { id: number; title: string; sub: string; color: string };

export function LiveToasts({ toasts }: { toasts: Toast[] }) {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-40 z-20 flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="glass-panel toast-in flex max-w-[420px] items-center gap-3 px-4 py-2.5" style={{ borderColor: `${t.color}55` }}>
          <GitCommit className="h-4 w-4 shrink-0" style={{ color: t.color, filter: `drop-shadow(0 0 6px ${t.color})` }} />
          <div className="min-w-0">
            <div className="font-heading text-xs font-semibold text-[#F4F4F5]">{t.title}</div>
            <div className="truncate font-mono-data text-[10px] text-[#9CA3AF]">{t.sub}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
