import { GitBranch, GitCommit, Activity, Gauge } from "lucide-react";
import { useRateLimit } from "@/hooks/useRateLimit";

export function BottomBar({
  totalRepos,
  totalCommits,
  demo = false,
}: {
  demo?: boolean;
  totalRepos: number;
  totalCommits: number;
}) {
  const rate = useRateLimit();
  const low = !!rate && rate.remaining < rate.limit * 0.1;
  return (
    <div className="glass-panel flex items-center gap-6 overflow-x-auto whitespace-nowrap px-5 py-2.5">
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

      <div className="hidden h-3 w-px bg-white/10 sm:block" />

      <div className="hidden items-center gap-2 sm:flex">
        <Activity className="h-3.5 w-3.5 text-[#10B981] animate-pulse" style={{ animationDuration: "1.7s" }} />
        <span className="text-[11px] text-[#9CA3AF]">Source:</span>
        <span className="text-[11px] font-semibold text-[#10B981] font-heading">{demo ? "Demo data" : "GitHub live"}</span>
      </div>

      {rate && (
        <>
          <div className="h-3 w-px bg-white/10" />
          <div className="flex items-center gap-2" title={`API quota resets at ${new Date(rate.reset).toLocaleTimeString()}`}>
            <Gauge className={`h-3.5 w-3.5 ${low ? "text-[#F59E0B]" : "text-[#8B5CF6]"}`} />
            <span className="text-[11px] text-[#9CA3AF]">API:</span>
            <span className={`text-[11px] font-semibold ${low ? "text-[#F59E0B]" : "text-[#10B981]"}`}>
              {rate.remaining}/{rate.limit}
            </span>
          </div>
        </>
      )}
    </div>
  );
}
