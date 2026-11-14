import { useCallback, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getUser, loadRepoData } from "@/lib/github";
import { buildBranches, recentCommits, type BrainPayload } from "@/components/brain/data";

/** Loads GitHub data straight from the browser for the given PAT. */
export function useBrainData(token: string | null) {
  const qc = useQueryClient();
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const force = useRef(false);

  const query = useQuery({
    queryKey: ["brain", token],
    enabled: !!token,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async ({ signal }): Promise<BrainPayload> => {
      const t = token!;
      const useForce = force.current;
      force.current = false;
      setProgress({ done: 0, total: 0 });
      const [user, loaded] = await Promise.all([
        getUser(t, signal),
        loadRepoData({ token: t, force: useForce, signal, onProgress: (done, total) => setProgress({ done, total }) }),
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
