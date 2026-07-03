import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { repos, commits } from "@db/schema";

// Language color mapping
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

function getLanguageColor(lang: string | null): string {
  if (!lang) return LANGUAGE_COLORS.default;
  return LANGUAGE_COLORS[lang] || LANGUAGE_COLORS.default;
}

// Seeded random for deterministic positions
function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807 + 0) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export const neuralRouter = createRouter({
  getBrainData: authedQuery.query(async ({ ctx }) => {
    const userId = ctx.unifiedUser!.id;
    const authType = ctx.unifiedUser!.authType;

    const db = getDb();

    // Get all repos for user
    const userRepos = await db
      .select()
      .from(repos)
      .where(
        and(eq(repos.userId, userId), eq(repos.authType, authType))
      )
      .orderBy(desc(repos.updatedAt));

    if (userRepos.length === 0) {
      return { branches: [], totalCommits: 0, totalRepos: 0 };
    }

    // Get all commits for the first repo (we query per repo in the loop)
    const allCommits = await db
      .select()
      .from(commits)
      .where(eq(commits.repoId, userRepos[0].id));

    // Build branches
    const branches = userRepos.map((repo, index) => {
      const rng = seededRandom(repo.githubId);
      const color = getLanguageColor(repo.language);

      // Spherical distribution for branch origins
      const phi = Math.acos(-1 + (2 * index) / Math.max(userRepos.length, 1));
      const theta = Math.PI * (1 + Math.sqrt(5)) * index;
      const radius = 3 + rng() * 3;

      const startPos = [
        radius * Math.sin(phi) * Math.cos(theta),
        radius * Math.sin(phi) * Math.sin(theta),
        radius * Math.cos(phi),
      ];

      // Get commits for this repo
      const repoCommits = allCommits.filter((c) => c.repoId === repo.id);

      // Create synapses from commits
      const synapses = repoCommits.slice(0, 50).map((commit, ci) => {
        const t = repoCommits.length > 1 ? ci / (repoCommits.length - 1) : 0.5;
        // Position along the branch direction
        const branchLen = 5 + rng() * 5;
        const dir = [
          startPos[0] / radius,
          startPos[1] / radius,
          startPos[2] / radius,
        ];

        return {
          id: commit.id,
          sha: commit.sha.substring(0, 7),
          message: commit.message,
          authorName: commit.authorName,
          committedAt: commit.committedAt,
          color,
          t,
          pos: [
            startPos[0] + dir[0] * branchLen * t,
            startPos[1] + dir[1] * branchLen * t,
            startPos[2] + dir[2] * branchLen * t,
          ],
        };
      });

      return {
        id: repo.id,
        name: repo.name,
        fullName: repo.fullName,
        description: repo.description,
        language: repo.language,
        stars: repo.stars,
        forks: repo.forks,
        color,
        startPos,
        commitCount: repoCommits.length,
        synapses,
      };
    });

    const totalCommits = allCommits.length;

    return {
      branches,
      totalCommits,
      totalRepos: userRepos.length,
    };
  }),

  getRepoDetails: authedQuery
    .input(z.object({ repoId: z.number() }))
    .query(async ({ input }) => {
      const db = getDb();

      const repoData = await db
        .select()
        .from(repos)
        .where(eq(repos.id, input.repoId))
        .limit(1);

      if (repoData.length === 0) {
        return null;
      }

      const repoCommits = await db
        .select()
        .from(commits)
        .where(eq(commits.repoId, input.repoId))
        .orderBy(desc(commits.committedAt))
        .limit(100);

      // Calculate activity by day
      const activityByDay: Record<string, number> = {};
      for (const commit of repoCommits) {
        const day = commit.committedAt.toISOString().split("T")[0];
        activityByDay[day] = (activityByDay[day] || 0) + 1;
      }

      return {
        repo: repoData[0],
        commits: repoCommits,
        stats: {
          totalCommits: repoCommits.length,
          activityByDay,
        },
      };
    }),
});
