// Deterministic sample data so visitors can explore without connecting GitHub.
import type { CommitLite, GhRepo, GhUser, LoadedRepo } from "@/lib/github";

export const DEMO_USER: GhUser = { login: "demo", name: "Demo Mode", avatar_url: "" };

const REPOS: Array<[string, string, string | null, number, number]> = [
  // name, description, language, commits, stars
  ["neural-core", "Core engine and scheduler", "TypeScript", 320, 142],
  ["pixel-forge", "Tiny sprite and tilemap editor", "JavaScript", 180, 56],
  ["data-loom", "Streaming ETL toolkit", "Python", 260, 98],
  ["rust-relay", "Low-latency message relay", "Rust", 140, 210],
  ["go-gate", "API gateway with plugins", "Go", 210, 77],
  ["swift-notes", "Offline-first notes app", "Swift", 90, 12],
  ["kotlin-kit", "Android utilities", "Kotlin", 120, 31],
  ["cpp-vault", "Embedded key-value store", "C++", 300, 64],
  ["dotfiles", "Shell, editor and tmux setup", "Shell", 150, 9],
  ["site-v3", "Personal website", "HTML", 70, 3],
  ["style-lab", "CSS experiments", "CSS", 55, 5],
  ["vue-board", "Kanban board", "Vue", 110, 24],
];

const AUTHORS = ["Ada", "Linus", "Grace", "Margaret"];
const VERBS = ["Add", "Fix", "Refactor", "Improve", "Remove", "Document", "Optimize", "Test"];
const THINGS = ["parser", "cache layer", "auth flow", "build script", "logging", "config loader", "retry logic", "UI state", "scheduler", "bundle size"];

function rng(seed: number) {
  let s = (seed % 2147483646) + 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function demoRepos(now = Date.now()): LoadedRepo[] {
  return REPOS.map(([name, description, language, n, stars], i) => {
    const id = 9_000_000 + i;
    const r = rng(id);
    const repo: GhRepo = {
      id,
      name,
      full_name: `demo/${name}`,
      description,
      language,
      stargazers_count: stars,
      forks_count: Math.floor(stars / 5),
      fork: false,
      archived: false,
      private: false,
      pushed_at: new Date(now - i * 3 * 86_400_000).toISOString(),
    };
    let t = now - i * 3 * 3_600_000;
    const commits: CommitLite[] = [];
    for (let k = 0; k < n; k++) {
      t -= Math.floor((0.2 + r() * 2.2) * 86_400_000 * (0.4 + (k % 7) / 5)); // bursts and quiet spells
      const sha = Math.floor(r() * 0xfffffff).toString(16).padStart(7, "0") + Math.floor(r() * 0xfffffff).toString(16).padStart(7, "0") + "0".repeat(26);
      commits.push({
        sha: sha.slice(0, 40),
        message: `${VERBS[Math.floor(r() * VERBS.length)]} ${THINGS[Math.floor(r() * THINGS.length)]}`,
        authorName: AUTHORS[Math.floor(r() * AUTHORS.length)],
        authorEmail: "",
        authorAvatar: null,
        committedAt: t,
        additions: Math.floor(r() * 180),
        deletions: Math.floor(r() * 90),
      });
    }
    return { repo, commits };
  });
}
