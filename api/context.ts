import type { FetchCreateContextFnOptions } from "@trpc/server/adapters/fetch";
import type { User } from "@db/schema";
import { authenticateRequest } from "./kimi/auth";
import { verifyLocalToken } from "./local-auth-router";
import { getDb } from "./queries/connection";
import { localUsers } from "@db/schema";
import { eq } from "drizzle-orm";

export type UnifiedUser = {
  id: number;
  name: string;
  email: string | null;
  avatar: string | null;
  role: "user" | "admin";
  authType: "oauth" | "local";
};

export type TrpcContext = {
  req: Request;
  resHeaders: Headers;
  user?: User;
  unifiedUser?: UnifiedUser;
};

export async function createContext(
  opts: FetchCreateContextFnOptions,
): Promise<TrpcContext> {
  const ctx: TrpcContext = { req: opts.req, resHeaders: opts.resHeaders };

  // Try OAuth first
  try {
    const oauthUser = await authenticateRequest(opts.req.headers);
    if (oauthUser) {
      ctx.user = oauthUser;
      ctx.unifiedUser = {
        id: oauthUser.id,
        name: oauthUser.name || "User",
        email: oauthUser.email || null,
        avatar: oauthUser.avatar || null,
        role: oauthUser.role as "user" | "admin",
        authType: "oauth",
      };
      return ctx;
    }
  } catch {
    // OAuth not available, try local auth
  }

  // Try local auth token
  try {
    const localToken = opts.req.headers.get("x-local-auth-token");
    if (localToken) {
      const decoded = verifyLocalToken(localToken);
      if (decoded) {
        const db = getDb();
        const users = await db
          .select()
          .from(localUsers)
          .where(eq(localUsers.id, decoded.userId))
          .limit(1);

        if (users.length > 0) {
          const localUser = users[0];
          ctx.unifiedUser = {
            id: localUser.id,
            name: localUser.displayName || localUser.username,
            email: localUser.email,
            avatar: localUser.avatar,
            role: localUser.role as "user" | "admin",
            authType: "local",
          };
        }
      }
    }
  } catch {
    // Local auth not available
  }

  return ctx;
}
