// Browser-side GitHub client. The PAT never leaves this browser except in requests to api.github.com.
const TOKEN_KEY = "git-neural:pat";
const CACHE_KEY = "git-neural:cache:v1";
const API = "https://api.github.com";

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(CACHE_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

export type GhUser = { login: string; name: string | null; avatar_url: string };
export type GhRepo = {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  fork: boolean;
  archived: boolean;
  pushed_at: string | null;
};
type GhCommit = {
  sha: string;
  commit: { message: string; author?: { name?: string; email?: string; date?: string } | null };
  author: { login?: string; avatar_url?: string } | null;
};

/** Compact commit kept in memory/cache. */
export type CommitLite = {
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  authorAvatar: string | null;
  committedAt: number; // ms
};

export class GithubError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function gh<T>(path: string, token: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    signal,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (res.ok) return res.json() as Promise<T>;
  if (res.status === 401) throw new GithubError("Invalid or expired token", 401);
  if ((res.status === 403 || res.status === 429) && res.headers.get("x-ratelimit-remaining") === "0") {
    const reset = Number(res.headers.get("x-ratelimit-reset")) * 1000;
    throw new GithubError(`GitHub rate limit reached, resets at ${new Date(reset).toLocaleTimeString()}`, res.status);
  }
  if (res.status === 409) return [] as unknown as T; // empty repository
  throw new GithubError(`GitHub error ${res.status}`, res.status);
}

export const getUser = (token: string, signal?: AbortSignal) => gh<GhUser>("/user", token, signal);

export async function listRepos(token: string, signal?: AbortSignal): Promise<GhRepo[]> {
  const all: GhRepo[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await gh<GhRepo[]>(
      `/user/repos?per_page=100&page=${page}&sort=pushed&affiliation=owner,collaborator,organization_member`,
      token,
      signal,
    );
    all.push(...batch);
    if (batch.length < 100) break;
  }
  return all;
}

const toLite = (c: GhCommit): CommitLite => ({
  sha: c.sha,
  message: (c.commit?.message ?? "").slice(0, 160),
  authorName: c.commit?.author?.name || c.author?.login || "Unknown",
  authorEmail: c.commit?.author?.email || "",
  authorAvatar: c.author?.avatar_url ?? null,
  committedAt: c.commit?.author?.date ? Date.parse(c.commit.author.date) : Date.now(),
});

const etags = new Map<string, string>();

/**
 * Cheap "anything new?" check: newest 5 commits with a conditional request.
 * Returns null on 304 (unchanged; conditional hits don't count against the rate limit).
 */
export async function pollRepoCommits(token: string, fullName: string, signal?: AbortSignal): Promise<CommitLite[] | null> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const prev = etags.get(fullName);
  if (prev) headers["If-None-Match"] = prev;
  const res = await fetch(`${API}/repos/${fullName}/commits?per_page=5`, { headers, signal });
  if (res.status === 304) return null;
  if (res.status === 409) return [];
  if (!res.ok) throw new GithubError(`GitHub error ${res.status}`, res.status);
  const tag = res.headers.get("etag");
  if (tag) etags.set(fullName, tag);
  return ((await res.json()) as GhCommit[]).map(toLite);
}

async function listCommits(token: string, fullName: string, limit: number, signal?: AbortSignal): Promise<CommitLite[]> {
  const out: CommitLite[] = [];
  for (let page = 1; out.length < limit; page++) {
    const batch = await gh<GhCommit[]>(`/repos/${fullName}/commits?per_page=100&page=${page}`, token, signal);
    for (const c of batch) out.push(toLite(c));
    if (batch.length < 100) break;
  }
  return out.slice(0, limit);
}

// ── Cache: skip refetching a repo's commits when its pushed_at is unchanged ───────────────
type CacheEntry = { pushedAt: string | null; commits: CommitLite[] };
type Cache = Record<string, CacheEntry>;

function readCache(): Cache {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "{}");
  } catch {
    return {};
  }
}
function writeCache(c: Cache) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(c));
  } catch {
    /* quota exceeded: run uncached */
  }
}

export type LoadedRepo = { repo: GhRepo; commits: CommitLite[] };

/**
 * Loads the most recently pushed repos and up to `commitLimit` commits for each.
 * Runs `concurrency` requests at a time; `force` bypasses the cache.
 */
export async function loadRepoData(opts: {
  token: string;
  maxRepos?: number;
  commitLimit?: number;
  concurrency?: number;
  force?: boolean;
  signal?: AbortSignal;
  onProgress?: (done: number, total: number) => void;
}): Promise<LoadedRepo[]> {
  const { token, maxRepos = 40, commitLimit = 500, concurrency = 4, force = false, signal, onProgress } = opts;
  const repos = (await listRepos(token, signal)).filter((r) => !r.fork && !r.archived).slice(0, maxRepos);
  const cache = force ? {} : readCache();
  const next: Cache = {};
  const results: LoadedRepo[] = new Array(repos.length);
  let done = 0;
  onProgress?.(0, repos.length);

  let cursor = 0;
  const worker = async () => {
    while (cursor < repos.length) {
      const i = cursor++;
      const repo = repos[i];
      const hit = cache[repo.full_name];
      let commits: CommitLite[];
      if (hit && hit.pushedAt === repo.pushed_at) commits = hit.commits;
      else commits = await listCommits(token, repo.full_name, commitLimit, signal);
      next[repo.full_name] = { pushedAt: repo.pushed_at, commits };
      results[i] = { repo, commits };
      onProgress?.(++done, repos.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(concurrency, repos.length) }, worker));
  writeCache(next);
  return results;
}
