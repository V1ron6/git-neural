import { useEffect, useMemo, useRef, useState } from "react";
import { GitCommit, User, Clock, Search, Star, GitFork, ExternalLink } from "lucide-react";
import type { BranchData } from "@/components/brain/BrainScene";
import { useCommitStats } from "@/hooks/useCommitStats";
import { matchesQuery, topAuthors, weeklyActivity, WEEKS } from "@/lib/commitUtils";

import type { CommitData } from "@/lib/commitUtils";
export type { CommitData };


const formatDate = (date: Date) =>
  new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

const formatRelativeTime = (date: Date) => {
  const diff = Date.now() - new Date(date).getTime();
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
};

function RepoDetail({ branch, commits }: { branch: BranchData; commits: CommitData[] }) {
  const weeks = useMemo(() => weeklyActivity(branch.commitTimes), [branch.commitTimes]);
  const authors = useMemo(() => topAuthors(commits), [commits]);
  const max = Math.max(1, ...weeks);
  const first = branch.commitTimes.length ? new Date(Math.min(...branch.commitTimes)) : null;
  const isDemo = branch.fullName.startsWith("demo/");
  return (
    <div className="border-b border-white/5 px-4 py-3">
      <div className="flex items-center gap-3 text-[10px] text-[#9CA3AF]">
        <span className="flex items-center gap-1"><Star className="h-3 w-3" />{branch.stars}</span>
        <span className="flex items-center gap-1"><GitFork className="h-3 w-3" />{branch.forks}</span>
        {branch.language && <span className="rounded bg-white/5 px-1.5 py-0.5">{branch.language}</span>}
        {!isDemo && (
          <a
            href={`https://github.com/${branch.fullName}`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto flex items-center gap-1 hover:text-[#00F0FF]"
          >
            GitHub <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {first && (
        <p className="mt-2 text-[10px] text-[#9CA3AF]">
          First loaded commit {first.toLocaleDateString("en-US", { month: "short", year: "numeric" })}
        </p>
      )}
      <div className="mt-2" aria-label={`Commits per week, last ${WEEKS} weeks`} role="img">
        <div className="flex h-8 items-end gap-[3px]">
          {weeks.map((n, i) => (
            <div
              key={i}
              title={`${n} commit${n === 1 ? "" : "s"}`}
              className="flex-1 rounded-sm"
              style={{ height: `${Math.max(8, (n / max) * 100)}%`, background: n ? branch.color : "rgba(255,255,255,0.08)", opacity: n ? 0.5 + 0.5 * (n / max) : 1 }}
            />
          ))}
        </div>
        <div className="mt-1 flex justify-between text-[9px] text-[#9CA3AF]/70"><span>{WEEKS}w ago</span><span>now</span></div>
      </div>
      {authors.length > 0 && (
        <p className="mt-2 truncate text-[10px] text-[#9CA3AF]">
          Recent authors: {authors.map(([name, n]) => `${name} (${n})`).join(" · ")}
        </p>
      )}
    </div>
  );
}

function CommitRow({ commit, branch, token }: { commit: CommitData; branch: BranchData; token: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return setVisible(true);
    const io = new IntersectionObserver(([e]) => e.isIntersecting && (setVisible(true), io.disconnect()), { rootMargin: "80px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const needsStats = commit.additions === null;
  const stats = useCommitStats(token, branch.fullName, commit.sha, visible && needsStats);
  const additions = commit.additions ?? stats.data?.additions ?? null;
  const deletions = commit.deletions ?? stats.data?.deletions ?? null;

  return (
    <div ref={ref} className="group rounded-lg border border-transparent p-3 transition-all hover:border-white/5 hover:bg-white/5">
      <div className="mb-1.5 flex items-center justify-between">
        <span className="font-mono-data rounded bg-[#00F0FF]/5 px-1.5 py-0.5 text-[10px] text-[#00F0FF]/70">{commit.sha.substring(0, 7)}</span>
        <span className="flex items-center gap-1 text-[10px] text-[#9CA3AF]">
          <Clock className="h-3 w-3" />
          {formatRelativeTime(commit.committedAt)}
        </span>
      </div>
      <p className="mb-2 line-clamp-2 text-xs leading-relaxed text-[#F4F4F5]">{commit.message}</p>
      <div className="flex items-center gap-2">
        {commit.authorAvatar ? (
          <img src={commit.authorAvatar} alt="" className="h-4 w-4 rounded-full" />
        ) : (
          <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white/10">
            <User className="h-2.5 w-2.5 text-[#9CA3AF]" />
          </div>
        )}
        <span className="text-[10px] text-[#9CA3AF]">{commit.authorName}</span>
        <div className="ml-auto flex items-center gap-2 font-mono-data">
          {additions === null ? (
            stats.isLoading ? <span className="h-2 w-10 animate-pulse rounded bg-white/10" /> : null
          ) : (
            <>
              <span className="text-[10px] text-[#10B981]">+{additions}</span>
              <span className="text-[10px] text-[#EF4444]">-{deletions}</span>
            </>
          )}
        </div>
      </div>
      <div className="mt-2 h-0.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full"
          style={{ width: "100%", background: `linear-gradient(90deg, ${branch.color}40, ${branch.color})`, animation: "pulse-glow 2s ease-in-out infinite" }}
        />
      </div>
    </div>
  );
}

export function CommitStream({
  branch,
  commits,
  isLoading,
  token = null,
}: {
  branch: BranchData | null;
  commits: CommitData[];
  isLoading: boolean;
  token?: string | null;
}) {
  const [query, setQuery] = useState("");

  const visibleCommits = useMemo(() => commits.filter((c) => matchesQuery(c, query)), [commits, query]);

  const shell = "glass-panel flex h-full w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden";

  if (!branch) {
    return (
      <div className={shell}>
        <div className="border-b border-white/5 p-4">
          <div className="flex items-center gap-2">
            <GitCommit className="h-4 w-4 text-[#EC4899]" />
            <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#F4F4F5]">Synapse Stream</h2>
          </div>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-[#9CA3AF]">
          <GitCommit className="mb-3 h-10 w-10 opacity-20" />
          <p className="text-center text-sm">Select a neural branch to view its synaptic activity</p>
        </div>
      </div>
    );
  }

  return (
    <div className={shell}>
      <div className="border-b border-white/5 p-4">
        <div className="mb-2 flex items-center gap-2">
          <GitCommit className="h-4 w-4 text-[#EC4899]" />
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-[#F4F4F5]">Synapse Stream</h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ backgroundColor: branch.color, boxShadow: `0 0 6px ${branch.color}60` }} />
          <span className="text-xs text-[#9CA3AF]">{branch.name}</span>
          <span className="ml-auto rounded-full bg-white/5 px-2 py-0.5 text-xs text-[#9CA3AF]">{branch.commitCount} commits</span>
        </div>
      </div>

      <RepoDetail branch={branch} commits={commits} />

      <div className="border-b border-white/5 px-3 py-2">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            aria-label="Search commits"
            placeholder="Search message, author or sha..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-lg border border-white/5 bg-white/5 py-1.5 pl-9 pr-3 text-xs text-[#F4F4F5] placeholder-[#9CA3AF]/50 focus:border-[#00F0FF]/30 focus:outline-none focus:ring-1 focus:ring-[#00F0FF]/20"
          />
        </div>
        {query && (
          <p className="mt-1 text-[10px] text-[#9CA3AF]">
            {visibleCommits.length} of {commits.length} recent commits
          </p>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-8"><div className="spinner-arc" /></div>
        ) : visibleCommits.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-[#9CA3AF]">
            <GitCommit className="mb-2 h-8 w-8 opacity-20" />
            <p className="text-center text-xs">{query ? "No commits match your search" : "No commits in this range"}</p>
          </div>
        ) : (
          <div className="space-y-1">
            {visibleCommits.map((commit) => (
              <CommitRow key={commit.sha} commit={commit} branch={branch} token={token} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
