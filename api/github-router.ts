import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { githubTokens, repos, commits } from "@db/schema";
import { TRPCError } from "@trpc/server";

// Simple AES-like XOR encryption for PAT (in production, use proper AES-256)
function encryptToken(token: string): string {
  const key = process.env.APP_SECRET || "default-key";
  let result = "";
  for (let i = 0; i < token.length; i++) {
    result += String.fromCharCode(token.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return Buffer.from(result).toString("base64");
}

function decryptToken(encrypted: string): string {
  const key = process.env.APP_SECRET || "default-key";
  const decoded = Buffer.from(encrypted, "base64").toString("binary");
  let result = "";
  for (let i = 0; i < decoded.length; i++) {
    result += String.fromCharCode(decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length));
  }
  return result;
}

// GitHub API helper
async function githubApi(path: string, token: string): Promise<any> {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `token ${token}`,
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "GitNeuro-App",
    },
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid GitHub token",
      });
    }
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `GitHub API error: ${response.statusText}`,
    });
  }

  return response.json();
}

// Get user's active PAT
async function getUserPAT(userId: number, authType: "oauth" | "local") {
  const db = getDb();
  const tokens = await db
    .select()
    .from(githubTokens)
    .where(
      and(
        eq(githubTokens.userId, userId),
        eq(githubTokens.authType, authType),
        eq(githubTokens.isActive, true)
      )
    )
    .limit(1);

  if (tokens.length === 0) {
    return null;
  }

  return {
    ...tokens[0],
    decryptedToken: decryptToken(tokens[0].token),
  };
}

export const githubRouter = createRouter({
  connectToken: authedQuery
    .input(z.object({ pat: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.unifiedUser!.id;
      const authType = ctx.unifiedUser!.authType;

      // Validate PAT with GitHub
      const githubUser = await githubApi("/user", input.pat);

      const db = getDb();

      // Deactivate any existing tokens for this user
      await db
        .update(githubTokens)
        .set({ isActive: false })
        .where(
          and(
            eq(githubTokens.userId, userId),
            eq(githubTokens.authType, authType)
          )
        );

      // Store new encrypted token
      await db.insert(githubTokens).values({
        userId,
        authType,
        token: encryptToken(input.pat),
        githubUsername: githubUser.login,
        githubAvatar: githubUser.avatar_url,
        isActive: true,
      });

      return {
        success: true,
        username: githubUser.login,
        avatar: githubUser.avatar_url,
      };
    }),

  disconnectToken: authedQuery.mutation(async ({ ctx }) => {
    const userId = ctx.unifiedUser!.id;
    const authType = ctx.unifiedUser!.authType;

    const db = getDb();
    await db
      .update(githubTokens)
      .set({ isActive: false })
      .where(
        and(
          eq(githubTokens.userId, userId),
          eq(githubTokens.authType, authType)
        )
      );

    return { success: true };
  }),

  getConnectionStatus: authedQuery.query(async ({ ctx }) => {
    const userId = ctx.unifiedUser!.id;
    const authType = ctx.unifiedUser!.authType;

    const db = getDb();
    const tokens = await db
      .select()
      .from(githubTokens)
      .where(
        and(
          eq(githubTokens.userId, userId),
          eq(githubTokens.authType, authType),
          eq(githubTokens.isActive, true)
        )
      )
      .limit(1);

    if (tokens.length === 0) {
      return { connected: false };
    }

    return {
      connected: true,
      username: tokens[0].githubUsername,
      avatar: tokens[0].githubAvatar,
    };
  }),

  syncRepos: authedQuery.mutation(async ({ ctx }) => {
    const userId = ctx.unifiedUser!.id;
    const authType = ctx.unifiedUser!.authType;

    const patData = await getUserPAT(userId, authType);
    if (!patData) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "No GitHub token connected",
      });
    }

    // Fetch repos from GitHub
    const githubRepos = await githubApi(
      "/user/repos?per_page=100&sort=updated&affiliation=owner,collaborator",
      patData.decryptedToken
    );

    const db = getDb();
    let synced = 0;

    for (const gr of githubRepos) {
      // Check if repo already exists
      const existing = await db
        .select()
        .from(repos)
        .where(
          and(
            eq(repos.userId, userId),
            eq(repos.authType, authType),
            eq(repos.githubId, gr.id)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        // Update existing
        await db
          .update(repos)
          .set({
            name: gr.name,
            fullName: gr.full_name,
            description: gr.description || "",
            language: gr.language || "",
            stars: gr.stargazers_count || 0,
            forks: gr.forks_count || 0,
            isPrivate: gr.private || false,
            defaultBranch: gr.default_branch || "main",
          })
          .where(eq(repos.id, existing[0].id));
      } else {
        // Insert new
        await db.insert(repos).values({
          userId,
          authType,
          githubId: gr.id,
          name: gr.name,
          fullName: gr.full_name,
          description: gr.description || "",
          language: gr.language || "",
          stars: gr.stargazers_count || 0,
          forks: gr.forks_count || 0,
          isPrivate: gr.private || false,
          defaultBranch: gr.default_branch || "main",
        });
        synced++;
      }
    }

    // Fetch the updated list
    const updatedRepos = await db
      .select()
      .from(repos)
      .where(
        and(eq(repos.userId, userId), eq(repos.authType, authType))
      )
      .orderBy(desc(repos.updatedAt));

    return { synced, repos: updatedRepos };
  }),

  getRepos: authedQuery
    .input(
      z.object({
        page: z.number().optional().default(1),
        limit: z.number().optional().default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const userId = ctx.unifiedUser!.id;
      const authType = ctx.unifiedUser!.authType;

      const db = getDb();
      const userRepos = await db
        .select()
        .from(repos)
        .where(
          and(eq(repos.userId, userId), eq(repos.authType, authType))
        )
        .orderBy(desc(repos.updatedAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);

      return userRepos;
    }),

  syncCommits: authedQuery
    .input(
      z.object({
        repoId: z.number(),
        repoFullName: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.unifiedUser!.id;
      const authType = ctx.unifiedUser!.authType;

      const patData = await getUserPAT(userId, authType);
      if (!patData) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "No GitHub token connected",
        });
      }

      // Fetch commits from GitHub
      const githubCommits = await githubApi(
        `/repos/${input.repoFullName}/commits?per_page=100`,
        patData.decryptedToken
      );

      const db = getDb();
      let synced = 0;

      for (const gc of githubCommits) {
        // Check if commit already exists
        const existing = await db
          .select()
          .from(commits)
          .where(
            and(
              eq(commits.repoId, input.repoId),
              eq(commits.sha, gc.sha)
            )
          )
          .limit(1);

        if (existing.length === 0) {
          await db.insert(commits).values({
            repoId: input.repoId,
            sha: gc.sha,
            message: gc.commit?.message || "",
            authorName: gc.commit?.author?.name || gc.author?.login || "Unknown",
            authorEmail: gc.commit?.author?.email || "",
            authorAvatar: gc.author?.avatar_url || null,
            committedAt: gc.commit?.author?.date
              ? new Date(gc.commit.author.date)
              : new Date(),
          });
          synced++;
        }
      }

      // Update last synced
      await db
        .update(repos)
        .set({ lastSyncedAt: new Date() })
        .where(eq(repos.id, input.repoId));

      return { synced };
    }),

  getCommits: authedQuery
    .input(
      z.object({
        repoId: z.number(),
        page: z.number().optional().default(1),
        limit: z.number().optional().default(50),
      })
    )
    .query(async ({ input }) => {
      const db = getDb();
      const repoCommits = await db
        .select()
        .from(commits)
        .where(eq(commits.repoId, input.repoId))
        .orderBy(desc(commits.committedAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);

      return repoCommits;
    }),
});
