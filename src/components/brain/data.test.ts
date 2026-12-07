import { describe, expect, it } from "vitest";
import { applyNewCommits, buildBranches, recentCommits, MAX_LIMBS, type BrainPayload } from "./data";
import { demoRepos, DEMO_USER } from "@/lib/demo";

const now = Date.parse("2026-12-07T00:00:00Z");
const loaded = demoRepos(now);

describe("buildBranches", () => {
  const branches = buildBranches(loaded);
  it("makes one branch per repo with the right commit counts", () => {
    expect(branches).toHaveLength(loaded.length);
    branches.forEach((b, i) => expect(b.commitCount).toBe(loaded[i].commits.length));
  });
  it("caps limbs and orders commit times newest first", () => {
    for (const b of branches) {
      expect(b.commitTimes.length).toBeLessThanOrEqual(MAX_LIMBS);
      expect([...b.commitTimes].sort((x, y) => y - x)).toEqual(b.commitTimes);
    }
  });
  it("is deterministic", () => expect(buildBranches(loaded)).toEqual(buildBranches(loaded)));
});

describe("applyNewCommits", () => {
  const data: BrainPayload = { user: DEMO_USER, branches: buildBranches(loaded), recent: recentCommits(loaded) };
  const target = data.branches[0];
  const fresh = [{ sha: "f".repeat(40), message: "new", authorName: "x", authorEmail: "", authorAvatar: null, committedAt: now + 1000 }];
  const next = applyNewCommits(data, target.id, fresh);

  it("adds the commit to the target repo only", () => {
    expect(next.branches[0].commitCount).toBe(target.commitCount + 1);
    expect(next.branches[1]).toBe(data.branches[1]);
  });
  it("puts the new commit first in the recent list", () => expect(next.recent[target.id][0].sha).toBe(fresh[0].sha));
  it("does not mutate the input", () => expect(data.branches[0].commitCount).toBe(target.commitCount));
});
