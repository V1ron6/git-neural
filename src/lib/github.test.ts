import { describe, expect, it } from "vitest";
import { DEFAULT_FILTERS, filterRepos, filtersKey, sinceFor, type GhRepo } from "./github";

const repo = (o: Partial<GhRepo>): GhRepo => ({
  id: 1, name: "r", full_name: "u/r", description: null, language: null,
  stargazers_count: 0, forks_count: 0, fork: false, archived: false, private: false, pushed_at: null, ...o,
});

describe("filterRepos", () => {
  const repos = [
    repo({ id: 1 }),
    repo({ id: 2, fork: true }),
    repo({ id: 3, archived: true }),
    repo({ id: 4, private: true }),
  ];
  const ids = (f = DEFAULT_FILTERS) => filterRepos(repos, f).map((r) => r.id);

  it("hides forks and archived by default but keeps private", () => expect(ids()).toEqual([1, 4]));
  it("includes forks and archived when asked", () => expect(ids({ ...DEFAULT_FILTERS, forks: true, archived: true })).toEqual([1, 2, 3, 4]));
  it("can exclude private repos", () => expect(ids({ ...DEFAULT_FILTERS, priv: false })).toEqual([1]));
});

describe("sinceFor", () => {
  const now = Date.parse("2026-12-07T00:00:00Z");
  it("is undefined for all time", () => expect(sinceFor("all", now)).toBeUndefined());
  it("subtracts the range in days", () => expect(sinceFor("30", now)).toBe("2026-11-07T00:00:00.000Z"));
});

describe("filtersKey", () => {
  it("differs when any option differs", () => {
    const keys = new Set([
      filtersKey(DEFAULT_FILTERS),
      filtersKey({ ...DEFAULT_FILTERS, range: "90" }),
      filtersKey({ ...DEFAULT_FILTERS, forks: true }),
      filtersKey({ ...DEFAULT_FILTERS, archived: true }),
      filtersKey({ ...DEFAULT_FILTERS, priv: false }),
    ]);
    expect(keys.size).toBe(5);
  });
});
