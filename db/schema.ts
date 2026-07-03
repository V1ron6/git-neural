import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  timestamp,
  int,
  boolean,
  bigint,
} from "drizzle-orm/mysql-core";

// OAuth users (managed by Kimi auth)
export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Local users (independent username/password auth)
export const localUsers = mysqlTable("local_users", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 255 }).notNull().unique(),
  displayName: varchar("display_name", { length: 255 }),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  email: varchar("email", { length: 320 }).unique(),
  avatar: text("avatar"),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type LocalUser = typeof localUsers.$inferSelect;
export type InsertLocalUser = typeof localUsers.$inferInsert;

// GitHub Personal Access Tokens (encrypted)
export const githubTokens = mysqlTable("github_tokens", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number", unsigned: true }).notNull(),
  authType: mysqlEnum("auth_type", ["oauth", "local"]).notNull(),
  token: text("token").notNull(),
  githubUsername: varchar("github_username", { length: 255 }),
  githubAvatar: text("github_avatar"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type GithubToken = typeof githubTokens.$inferSelect;
export type InsertGithubToken = typeof githubTokens.$inferInsert;

// GitHub repositories (cached)
export const repos = mysqlTable("repos", {
  id: serial("id").primaryKey(),
  userId: bigint("user_id", { mode: "number", unsigned: true }).notNull(),
  authType: mysqlEnum("auth_type", ["oauth", "local"]).notNull(),
  githubId: bigint("github_id", { mode: "number", unsigned: true }).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  fullName: varchar("full_name", { length: 255 }).notNull(),
  description: text("description"),
  language: varchar("language", { length: 100 }),
  stars: int("stars").default(0).notNull(),
  forks: int("forks").default(0).notNull(),
  isPrivate: boolean("is_private").default(false).notNull(),
  defaultBranch: varchar("default_branch", { length: 255 }).default("main").notNull(),
  lastSyncedAt: timestamp("last_synced_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type Repo = typeof repos.$inferSelect;
export type InsertRepo = typeof repos.$inferInsert;

// GitHub commits (cached)
export const commits = mysqlTable("commits", {
  id: serial("id").primaryKey(),
  repoId: bigint("repo_id", { mode: "number", unsigned: true }).notNull(),
  sha: varchar("sha", { length: 40 }).notNull(),
  message: text("message").notNull(),
  authorName: varchar("author_name", { length: 255 }).notNull(),
  authorEmail: varchar("author_email", { length: 255 }).notNull(),
  authorAvatar: text("author_avatar"),
  committedAt: timestamp("committed_at").notNull(),
  additions: int("additions").default(0).notNull(),
  deletions: int("deletions").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Commit = typeof commits.$inferSelect;
export type InsertCommit = typeof commits.$inferInsert;
