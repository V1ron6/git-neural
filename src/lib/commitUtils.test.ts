import { describe, expect, it } from "vitest";
import { matchesQuery, topAuthors, weeklyActivity, type CommitData } from "@/lib/commitUtils";

const DAY = 86_400_000;
const now = Date.parse("2026-12-07T12:00:00Z");
const commit = (o: Partial<CommitData>): CommitData => ({
  id: 0, sha: "abc1234ffff", message: "Fix parser", authorName: "Ada", authorEmail: "", authorAvatar: null,
  committedAt: new Date(now), additions: null, deletions: null, ...o,
});

describe("weeklyActivity", () => {
  it("buckets by week, oldest first", () => {
    const out = weeklyActivity([now, now - DAY, now - 8 * DAY, now - 8 * DAY], now, 4);
    expect(out).toEqual([0, 0, 2, 2]);
  });
  it("ignores commits older than the window and in the future", () => {
    expect(weeklyActivity([now - 100 * DAY, now + 5 * DAY], now, 4)).toEqual([0, 0, 0, 0]);
  });
});

describe("topAuthors", () => {
  it("ranks by count and limits", () => {
    const cs = ["a", "b", "b", "c", "c", "c"].map((authorName) => commit({ authorName }));
    expect(topAuthors(cs, 2)).toEqual([["c", 3], ["b", 2]]);
  });
});

describe("matchesQuery", () => {
  it("matches message, author and sha prefix case-insensitively", () => {
    expect(matchesQuery(commit({}), "PARSER")).toBe(true);
    expect(matchesQuery(commit({}), "ada")).toBe(true);
    expect(matchesQuery(commit({}), "abc12")).toBe(true);
    expect(matchesQuery(commit({}), "zzz")).toBe(false);
  });
  it("treats an empty query as match-all", () => expect(matchesQuery(commit({}), "  ")).toBe(true));
});
