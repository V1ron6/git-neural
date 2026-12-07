import { describe, expect, it } from "vitest";
import { demoRepos } from "./demo";

describe("demoRepos", () => {
  const now = Date.parse("2026-12-07T00:00:00Z");
  it("is deterministic", () => expect(demoRepos(now)).toEqual(demoRepos(now)));
  it("has unique repo ids and commit shas per repo", () => {
    const repos = demoRepos(now);
    expect(new Set(repos.map((r) => r.repo.id)).size).toBe(repos.length);
    for (const { commits } of repos) expect(new Set(commits.map((c) => c.sha)).size).toBe(commits.length);
  });
  it("only has commits in the past and carries line stats", () => {
    for (const { commits } of demoRepos(now)) {
      expect(commits.every((c) => c.committedAt <= now)).toBe(true);
      expect(commits.every((c) => typeof c.additions === "number" && typeof c.deletions === "number")).toBe(true);
    }
  });
});
