import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GithubError, pollRepoCommits, type CommitLite } from "@/lib/github";
import { applyNewCommits, type BrainPayload } from "@/components/brain/data";
import { pushFlare } from "@/components/brain/pulse";
import type { BranchData } from "@/components/brain/BrainScene";

/**
 * Polls visible repos for new commits (conditional requests, so unchanged repos are free).
 * New commits grow a limb at the tip, flare the branch and call `onNew`.
 */
export function useLiveCommits(opts: {
  token: string | null;
  data: BrainPayload | undefined;
  repos: BranchData[]; // repos to watch (the visible ones)
  enabled: boolean;
  intervalMs: number;
  onNew: (repo: BranchData, fresh: CommitLite[]) => void;
}) {
  const { token, enabled, intervalMs } = opts;
  const qc = useQueryClient();
  const latest = useRef(opts);
  useEffect(() => {
    latest.current = opts;
  });
  const hasData = !!opts.data;

  useEffect(() => {
    if (!enabled || !token || !hasData) return;
    const ctrl = new AbortController();
    let backoffUntil = 0;

    const tick = async () => {
      if (document.hidden || Date.now() < backoffUntil) return;
      const list = latest.current.repos;
      let i = 0;
      const worker = async () => {
        while (i < list.length && !ctrl.signal.aborted) {
          const repo = list[i++];
          try {
            const got = await pollRepoCommits(token, repo.fullName, ctrl.signal);
            if (!got || got.length === 0) continue;
            const known = latest.current.data?.recent[repo.id] ?? [];
            const seen = new Set(known.map((c) => c.sha));
            const newest = known[0]?.committedAt ?? 0;
            const fresh = got.filter((c) => !seen.has(c.sha) && c.committedAt > newest);
            if (fresh.length === 0) continue;
            qc.setQueriesData<BrainPayload>({ queryKey: ["brain", token] }, (d) => (d ? applyNewCommits(d, repo.id, fresh) : d));
            pushFlare(repo.id, repo.startPos);
            latest.current.onNew(repo, fresh);
          } catch (e) {
            if (e instanceof GithubError && (e.status === 403 || e.status === 429)) backoffUntil = Date.now() + 10 * 60_000;
          }
        }
      };
      await Promise.all([worker(), worker(), worker(), worker()]);
    };

    const first = window.setTimeout(tick, Math.min(2000, intervalMs)); // establishes ETags
    const timer = window.setInterval(tick, intervalMs);
    return () => {
      ctrl.abort();
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [enabled, token, hasData, intervalMs, qc]);
}
