import { useState } from "react";
import { GitBranch, Star, ChevronRight, Search } from "lucide-react";
import type { BranchData } from "@/components/brain/BrainScene";

export function Sidebar({
  branches,
  selectedBranch,
  onSelectBranch,
}: {
  branches: BranchData[];
  selectedBranch: number | null;
  onSelectBranch: (id: number) => void;
}) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredBranches = branches.filter((b) =>
    b.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="glass-panel flex h-full flex-col w-[320px] overflow-hidden">
      {/* Header */}
      <div className="border-b border-white/5 p-4">
        <div className="flex items-center gap-2 mb-3">
          <GitBranch className="h-4 w-4 text-[#00F0FF]" />
          <h2 className="font-heading text-sm font-semibold text-[#F4F4F5] uppercase tracking-wider">
            Neural Branches
          </h2>
          <span className="ml-auto text-xs text-[#9CA3AF] bg-white/5 px-2 py-0.5 rounded-full">
            {branches.length}
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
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
              <button
                key={branch.id}
                onClick={() => onSelectBranch(branch.id)}
                className={`w-full flex items-start gap-3 rounded-lg p-3 text-left transition-all ${
                  selectedBranch === branch.id
                    ? "bg-[#00F0FF]/10 border border-[#00F0FF]/20"
                    : "bg-transparent border border-transparent hover:bg-white/5 hover:border-white/5"
                }`}
              >
                {/* Color indicator */}
                <div
                  className="mt-0.5 h-3 w-3 rounded-full shrink-0"
                  style={{
                    backgroundColor: branch.color,
                    boxShadow: `0 0 8px ${branch.color}40`,
                  }}
                />

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-[#F4F4F5] truncate">
                      {branch.name}
                    </span>
                    {branch.language && (
                      <span className="text-[10px] text-[#9CA3AF] bg-white/5 px-1.5 py-0.5 rounded shrink-0">
                        {branch.language}
                      </span>
                    )}
                  </div>

                  {branch.description && (
                    <p className="text-[11px] text-[#9CA3AF] mt-0.5 line-clamp-1">
                      {branch.description}
                    </p>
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
                    selectedBranch === branch.id
                      ? "text-[#00F0FF]"
                      : "text-[#9CA3AF]/30"
                  }`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
