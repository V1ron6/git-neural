import { useState } from "react";
import { GitBranch, Star, ChevronRight, Search, Eye, EyeOff } from "lucide-react";
import type { BranchData } from "@/components/brain/BrainScene";

export function Sidebar({
  branches,
  selectedBranch,
  onSelectBranch,
  hiddenIds,
  onToggleVisible,
  onSetHidden,
}: {
  branches: BranchData[];
  selectedBranch: number | null;
  onSelectBranch: (id: number) => void;
  hiddenIds: Set<number>;
  onToggleVisible: (id: number) => void;
  onSetHidden: (ids: number[]) => void;
}) {
  const shownCount = branches.length - branches.filter((b) => hiddenIds.has(b.id)).length;
  const showTop = (n: number) => {
    const keep = new Set([...branches].sort((a, b) => b.commitCount - a.commitCount).slice(0, n).map((b) => b.id));
    onSetHidden(branches.filter((b) => !keep.has(b.id)).map((b) => b.id));
  };
  const [searchQuery, setSearchQuery] = useState("");

  const filteredBranches = branches.filter((b) =>
    b.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="glass-panel flex h-full flex-col w-[min(320px,calc(100vw-2rem))] overflow-hidden">
      {/* Header */}
      <div className="border-b border-white/5 p-4">
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="h-4 w-4 text-[#00F0FF]" />
          <h2 className="font-heading text-sm font-semibold text-[#F4F4F5] uppercase tracking-wider">
            Neural Branches
          </h2>
          <span className="ml-auto text-xs text-[#9CA3AF] bg-white/5 px-2 py-0.5 rounded-full">
            {shownCount}/{branches.length}
          </span>
        </div>

        {/* Visibility presets */}
        <div className="mb-2 flex gap-1.5">
          {[
            { label: "All", run: () => onSetHidden([]) },
            { label: "None", run: () => onSetHidden(branches.map((b) => b.id)) },
            { label: "Top 5", run: () => showTop(5) },
            { label: "Top 10", run: () => showTop(10) },
          ].map((a) => (
            <button
              key={a.label}
              onClick={a.run}
              className="flex-1 rounded-md border border-white/5 bg-white/5 py-1 text-[10px] font-mono-data uppercase tracking-wider text-[#9CA3AF] transition-all hover:border-[#00F0FF]/30 hover:text-[#00F0FF]"
            >
              {a.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            aria-label="Search repositories"
            placeholder="Search repositories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg bg-white/5 border border-white/5 py-2 pl-9 pr-3 text-xs text-[#F4F4F5] placeholder-[#9CA3AF]/50 focus:outline-none focus:border-[#00F0FF]/30 focus:ring-1 focus:ring-[#00F0FF]/20"
          />
        </div>
      </div>

      {/* Branch list */}
      <div className="flex-1 overflow-y-auto p-2">
        {filteredBranches.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-[#9CA3AF]">
            <GitBranch className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-xs">No repositories found</p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredBranches.map((branch) => (
              <div
                key={branch.id}
                className={`flex items-start gap-1 rounded-lg transition-all ${
                  hiddenIds.has(branch.id) ? "opacity-40" : ""
                } ${
                  selectedBranch === branch.id
                    ? "bg-[#00F0FF]/10 border border-[#00F0FF]/20"
                    : "bg-transparent border border-transparent hover:bg-white/5 hover:border-white/5"
                }`}
              >
                <button
                  type="button"
                  aria-pressed={selectedBranch === branch.id}
                  onClick={() => onSelectBranch(branch.id)}
                  className="flex min-w-0 flex-1 items-start gap-3 rounded-lg p-3 text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-[#00F0FF]/60"
                >
                  <div
                    className="mt-0.5 h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: branch.color, boxShadow: `0 0 8px ${branch.color}40` }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#F4F4F5] truncate">{branch.name}</span>
                      {branch.language && (
                        <span className="text-[10px] text-[#9CA3AF] bg-white/5 px-1.5 py-0.5 rounded shrink-0">
                          {branch.language}
                        </span>
                      )}
                    </div>
                    {branch.description && (
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5 line-clamp-1">{branch.description}</p>
                    )}
                    <div className="flex items-center gap-3 mt-1.5">
                      <span className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
                        <Star className="h-3 w-3" />
                        {branch.stars}
                      </span>
                      <span className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
                        <GitBranch className="h-3 w-3" />
                        {branch.commitCount} commits
                      </span>
                    </div>
                  </div>
                  <ChevronRight
                    className={`h-4 w-4 shrink-0 mt-1 transition-all ${
                      selectedBranch === branch.id ? "text-[#00F0FF]" : "text-[#9CA3AF]/30"
                    }`}
                  />
                </button>
                <button
                  type="button"
                  title={hiddenIds.has(branch.id) ? "Show in brain" : "Hide from brain"}
                  aria-label={`${hiddenIds.has(branch.id) ? "Show" : "Hide"} ${branch.name} in brain`}
                  onClick={() => onToggleVisible(branch.id)}
                  className="mr-2 mt-3 shrink-0 rounded p-1 text-[#9CA3AF] transition-all hover:bg-white/10 hover:text-[#00F0FF] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#00F0FF]/60"
                >
                  {hiddenIds.has(branch.id) ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
