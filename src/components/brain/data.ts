// Data model: GitHub repos + commits -> BranchData for the 3D scene. No React, no THREE.
import type { BranchData } from "./NeuralBranch";
import type { LoadedRepo, CommitLite, GhUser } from "@/lib/github";

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#00F0FF",
  JavaScript: "#F7DF1E",
  Python: "#8B5CF6",
  Java: "#EC4899",
  Go: "#00D8FF",
  Rust: "#FF6B35",
  "C++": "#00599C",
  "C#": "#178600",
  Ruby: "#CC342D",
  PHP: "#4F5D95",
  Swift: "#F05138",
  Kotlin: "#A97BFF",
  Dart: "#00B4AB",
  Shell: "#89E051",
  HTML: "#E34C26",
  CSS: "#563D7C",
  Vue: "#41B883",
  default: "#9CA3AF",
};

export const languageColor = (lang: string | null) => (lang && LANGUAGE_COLORS[lang]) || LANGUAGE_COLORS.default;

// One limb is grown per commit; cap per repo keeps the scene bounded.
export const MAX_LIMBS = 500;
// Only the newest commits carry full detail for hover cards.
const DETAILED_SYNAPSES = 16;

function seededRandom(seed: number): () => number {
  let s = (seed % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export type RecentByRepo = Record<number, CommitLite[]>;
export type BrainPayload = { user: GhUser; branches: BranchData[]; recent: RecentByRepo };

/** Detailed synapses for the newest commits (list must be newest first). */
function toSynapses(repoId: number, color: string, sorted: CommitLite[]): BranchData["synapses"] {
  return sorted.slice(0, DETAILED_SYNAPSES).map((c, i) => ({
    id: repoId * 1000 + i,
    sha: c.sha.slice(0, 7),
    message: c.message,
    authorName: c.authorName,
    committedAt: new Date(c.committedAt),
    color,
    t: sorted.length > 1 ? i / (sorted.length - 1) : 0.5,
    pos: [0, 0, 0],
  }));
}

/** Adds freshly pushed commits to one repo: one new limb at the tip, nothing else reshuffles. */
export function applyNewCommits(data: BrainPayload, repoId: number, fresh: CommitLite[]): BrainPayload {
  const recent = [...fresh, ...(data.recent[repoId] ?? [])].sort((a, b) => b.committedAt - a.committedAt).slice(0, 60);
  return {
    ...data,
    recent: { ...data.recent, [repoId]: recent },
    branches: data.branches.map((b) =>
      b.id !== repoId
        ? b
        : {
            ...b,
            commitCount: b.commitCount + fresh.length,
            commitTimes: [...fresh.map((c) => c.committedAt), ...b.commitTimes].sort((x, y) => y - x).slice(0, MAX_LIMBS),
            synapses: toSynapses(repoId, b.color, recent),
          },
    ),
  };
}

export function buildBranches(loaded: LoadedRepo[]): BranchData[] {
  const n = Math.max(loaded.length, 1);
  return loaded.map(({ repo, commits }, index) => {
    const rng = seededRandom(repo.id);
    const color = languageColor(repo.language);
    // spherical (fibonacci) distribution of roots
    const phi = Math.acos(-1 + (2 * index) / n);
    const theta = Math.PI * (1 + Math.sqrt(5)) * index;
    const radius = 3 + rng() * 3;
    const startPos = [
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.sin(phi) * Math.sin(theta),
      radius * Math.cos(phi),
    ];
    const sorted = [...commits].sort((a, b) => b.committedAt - a.committedAt); // newest first
    return {
      id: repo.id,
      name: repo.name,
      fullName: repo.full_name,
      description: repo.description,
      language: repo.language,
      stars: repo.stargazers_count,
      forks: repo.forks_count,
      color,
      startPos,
      commitCount: sorted.length,
      commitTimes: sorted.slice(0, MAX_LIMBS).map((c) => c.committedAt),
      synapses: toSynapses(repo.id, color, sorted),
    };
  });
}

export const recentCommits = (loaded: LoadedRepo[], perRepo = 60): RecentByRepo =>
  Object.fromEntries(
    loaded.map(({ repo, commits }) => [repo.id, [...commits].sort((a, b) => b.committedAt - a.committedAt).slice(0, perRepo)]),
  );
