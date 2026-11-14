import { GitBranch, GitCommit, Activity, Wifi } from "lucide-react";

export function BottomBar({
  totalRepos,
  totalCommits,
}: {
  totalRepos: number;
  totalCommits: number;
}) {
  return (
    <div className="glass-panel flex items-center gap-6 px-5 py-2.5">
      <div className="flex items-center gap-2">
        <GitBranch className="h-3.5 w-3.5 text-[#00F0FF]" />
        <span className="text-[11px] text-[#9CA3AF]">Total Repositories:</span>
        <span className="text-[11px] font-semibold text-[#F4F4F5] font-heading">
          {totalRepos}
        </span>
      </div>

      <div className="h-3 w-px bg-white/10" />

      <div className="flex items-center gap-2">
        <GitCommit className="h-3.5 w-3.5 text-[#EC4899]" />
        <span className="text-[11px] text-[#9CA3AF]">Total Commits:</span>
        <span className="text-[11px] font-semibold text-[#F4F4F5] font-heading">
          {totalCommits}
        </span>
      </div>

      <div className="h-3 w-px bg-white/10" />

      <div className="flex items-center gap-2">
        <Activity className="h-3.5 w-3.5 text-[#10B981] animate-pulse" style={{ animationDuration: "1.7s" }} />
        <span className="text-[11px] text-[#9CA3AF]">Network Health:</span>
        <span className="text-[11px] font-semibold text-[#10B981] font-heading">
          100%
        </span>
      </div>

      <div className="h-3 w-px bg-white/10" />

      <div className="flex items-center gap-2">
        <Wifi className="h-3.5 w-3.5 text-[#8B5CF6]" />
        <span className="text-[11px] text-[#9CA3AF]">Status:</span>
        <span className="text-[11px] font-semibold text-[#10B981]">Online</span>
      </div>
    </div>
  );
}
