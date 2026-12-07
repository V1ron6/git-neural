import { useQuery } from "@tanstack/react-query";
import { getCommitStats } from "@/lib/github";

/** Lazily loads real +/- line counts for one commit (cached forever; shas are immutable). */
export function useCommitStats(token: string | null, fullName: string, sha: string, enabled: boolean) {
  return useQuery({
    queryKey: ["commit-stats", fullName, sha],
    enabled: enabled && !!token,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: ({ signal }) => getCommitStats(token!, fullName, sha, signal),
  });
}
