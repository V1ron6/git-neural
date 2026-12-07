export type CommitData = {
  id: number;
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  authorAvatar: string | null;
  committedAt: Date;
  /** null = unknown; fetched lazily for visible rows when a token is available */
  additions: number | null;
  deletions: number | null;
};

export const WEEKS = 12;

/** Commits per week for the last `weeks` weeks, oldest first. */
export function weeklyActivity(times: number[], now = Date.now(), weeks = WEEKS): number[] {
  const week = 7 * 86_400_000;
  const out = new Array<number>(weeks).fill(0);
  for (const t of times) {
    const age = Math.floor((now - t) / week);
    if (age >= 0 && age < weeks) out[weeks - 1 - age]++;
  }
  return out;
}

/** Top authors by commit count. */
export function topAuthors(commits: Pick<CommitData, "authorName">[], n = 3): Array<[string, number]> {
  const counts = new Map<string, number>();
  for (const c of commits) counts.set(c.authorName, (counts.get(c.authorName) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}

export function matchesQuery(c: CommitData, q: string): boolean {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return (
    c.message.toLowerCase().includes(needle) ||
    c.authorName.toLowerCase().includes(needle) ||
    c.sha.toLowerCase().startsWith(needle)
  );
}

