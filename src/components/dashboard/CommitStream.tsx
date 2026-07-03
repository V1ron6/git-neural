import { useEffect, useRef } from "react";
import { GitCommit, User, Clock } from "lucide-react";
import type { BranchData } from "@/components/brain/BrainScene";

export type CommitData = {
  id: number;
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  authorAvatar: string | null;
  committedAt: Date;
  additions: number;
  deletions: number;
};

export function CommitStream({
  branch,
  commits,
  isLoading,
}: {
  branch: BranchData | null;
  commits: CommitData[];
  isLoading: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [branch?.id]);

  if (!branch) {
    return (
      <div className="glass-panel flex h-full w-[380px] flex-col overflow-hidden">
        <div className="border-b border-white/5 p-4">
          <div className="flex items-center gap-2">
            <GitCommit className="h-4 w-4 text-[#EC4899]" />
            <h2 className="font-heading text-sm font-semibold text-[#F4F4F5] uppercase tracking-wider">
              Synapse Stream
            </h2>
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-[#9CA3AF]">
          <GitCommit className="h-10 w-10 mb-3 opacity-20" />
          <p className="text-sm text-center">
            Select a neural branch to view its synaptic activity
          </p>
        </div>
      </div>
    );
  }

  const formatDate = (date: Date) => {
    const d = new Date(date);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(date).getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return formatDate(date);
  };

  return (
    <div className="glass-panel flex h-full w-[380px] flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-white/5 p-4">
        <div className="flex items-center gap-2 mb-2">
          <GitCommit className="h-4 w-4 text-[#EC4899]" />
          <h2 className="font-heading text-sm font-semibold text-[#F4F4F5] uppercase tracking-wider">
            Synapse Stream
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: branch.color,
              boxShadow: `0 0 6px ${branch.color}60`,
            }}
          />
          <span className="text-xs text-[#9CA3AF]">{branch.name}</span>
          <span className="ml-auto text-xs text-[#9CA3AF] bg-white/5 px-2 py-0.5 rounded-full">
            {branch.commitCount} commits
          </span>
        </div>
      </div>

      {/* Commit list */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="spinner-arc" />
          </div>
        ) : commits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-[#9CA3AF]">
            <GitCommit className="h-8 w-8 mb-2 opacity-20" />
            <p className="text-xs text-center">
              No commits synced yet
              <br />
              Click &quot;Sync Commits&quot; in settings
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {commits.map((commit, index) => (
              <div
                key={commit.id}
                className="group rounded-lg p-3 transition-all hover:bg-white/5 border border-transparent hover:border-white/5"
                style={{
                  animationDelay: `${index * 50}ms`,
                }}
              >
                {/* SHA + time */}
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono-data text-[10px] text-[#00F0FF]/70 bg-[#00F0FF]/5 px-1.5 py-0.5 rounded">
                    {commit.sha.substring(0, 7)}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
                    <Clock className="h-3 w-3" />
                    {formatRelativeTime(commit.committedAt)}
                  </span>
                </div>

                {/* Message */}
                <p className="text-xs text-[#F4F4F5] leading-relaxed line-clamp-2 mb-2">
                  {commit.message}
                </p>

                {/* Author */}
                <div className="flex items-center gap-2">
                  {commit.authorAvatar ? (
                    <img
                      src={commit.authorAvatar}
                      alt={commit.authorName}
                      className="h-4 w-4 rounded-full"
                    />
                  ) : (
                    <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white/10">
                      <User className="h-2.5 w-2.5 text-[#9CA3AF]" />
                    </div>
                  )}
                  <span className="text-[10px] text-[#9CA3AF]">
                    {commit.authorName}
                  </span>

                  {/* Additions/Deletions */}
                  <div className="ml-auto flex items-center gap-2">
                    {commit.additions > 0 && (
                      <span className="text-[10px] text-[#10B981]">
                        +{commit.additions}
                      </span>
                    )}
                    {commit.deletions > 0 && (
                      <span className="text-[10px] text-[#EF4444]">
                        -{commit.deletions}
                      </span>
                    )}
                  </div>
                </div>

                {/* Flash indicator for new commits */}
                <div className="mt-2 h-0.5 w-full rounded-full bg-white/5 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: "100%",
                      background: `linear-gradient(90deg, ${branch.color}40, ${branch.color})`,
                      animation: "pulse-glow 2s ease-in-out infinite",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
