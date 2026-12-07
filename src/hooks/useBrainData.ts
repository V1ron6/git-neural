import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { filtersKey, getUser, loadRepoData, type RepoFilters } from "@/lib/github";
import { buildBranches, recentCommits, type BrainPayload } from "@/components/brain/data";
import { demoRepos, DEMO_USER } from "@/lib/demo";

/** Loads GitHub data straight from the browser for the given PAT (or built-in sample data in demo mode). */
export function useBrainData(token: string | null, filters: RepoFilters, demo = false) {
  const qc = useQueryClient();
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const force = useRef(false);
  const fKey = filtersKey(filters);
  const queryKey = demo && !token ? ["brain", "demo"] : ["brain", token, fKey];

  const query = useQuery({
    queryKey,
    enabled: !!token || demo,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async ({ signal }): Promise<BrainPayload> => {
      if (!token) {
        const loaded = demoRepos();
        return { user: DEMO_USER, branches: buildBranches(loaded), recent: recentCommits(loaded) };
      }
      const useForce = force.current;
      force.current = false;
      setProgress({ done: 0, total: 0 });
      const [user, loaded] = await Promise.all([
        getUser(token, signal),
        loadRepoData({ token, force: useForce, filters, signal, onProgress: (done, total) => setProgress({ done, total }) }),
      ]);
      return { user, branches: buildBranches(loaded), recent: recentCommits(loaded) };
    },
  });

  const refresh = useCallback(() => {
    force.current = true;
    return qc.invalidateQueries({ queryKey: ["brain", token] });
  }, [qc, token]);

  return { ...query, progress, refresh };
}
