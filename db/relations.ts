import { relations } from "drizzle-orm";
import { users, localUsers, repos, commits } from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  repos: many(repos),
}));

export const localUsersRelations = relations(localUsers, ({ many }) => ({
  repos: many(repos),
}));

export const reposRelations = relations(repos, ({ many }) => ({
  commits: many(commits),
}));

export const commitsRelations = relations(commits, ({ one }) => ({
  repo: one(repos, {
    fields: [commits.repoId],
    references: [repos.id],
  }),
}));
