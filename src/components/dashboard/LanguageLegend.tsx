import { useMemo } from "react";
import type { BranchData } from "@/components/brain/BrainScene";

export function LanguageLegend({ branches }: { branches: BranchData[] }) {
  const items = useMemo(() => {
    const map = new Map<string, { color: string; count: number }>();
    for (const b of branches) {
      const key = b.language || "Other";
      const cur = map.get(key);
      if (cur) cur.count++;
      else map.set(key, { color: b.color, count: 1 });
    }
    return [...map.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 8);
  }, [branches]);

  return (
    <div className="glass-panel flex max-w-[44vw] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2">
      {items.map(([lang, { color, count }]) => (
        <span key={lang} className="flex items-center gap-1.5 text-[10px] text-[#9CA3AF] font-mono-data">
          <span className="h-2 w-2 rounded-full" style={{ background: color, boxShadow: `0 0 6px ${color}` }} />
          {lang}
          <span className="text-[#F4F4F5]">{count}</span>
        </span>
      ))}
    </div>
  );
}
