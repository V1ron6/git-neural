import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { eq } from "drizzle-orm";
import { createRouter, publicQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { localUsers } from "@db/schema";
import { env } from "./lib/env";
import { TRPCError } from "@trpc/server";

// JWT token generation
function createToken(userId: number): string {
  return jwt.sign({ userId, type: "local" }, env.jwtSecret, {
    expiresIn: "30d",
  });
}

// Verify JWT token
export function verifyLocalToken(token: string): { userId: number } | null {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      clockTolerance: 60,
    }) as { userId: number; type: string };
    if (decoded.type === "local") {
      return { userId: decoded.userId };
    }
    return null;
  } catch {
    return null;
  }
}

export const localAuthRouter = createRouter({
  register: publicQuery
    .input(
      z.object({
        username: z.string().min(3).max(50),
        password: z.string().min(6).max(100),
        displayName: z.string().optional(),
        email: z.string().email().optional(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      // Check if username already exists
      const existing = await db
        .select()
        .from(localUsers)
        .where(eq(localUsers.username, input.username))
        .limit(1);

      if (existing.length > 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Username already taken",
        });
      }

      // Check if email already exists
      if (input.email) {
        const existingEmail = await db
          .select()
          .from(localUsers)
          .where(eq(localUsers.email, input.email))
          .limit(1);

        if (existingEmail.length > 0) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Email already registered",
          });
        }
      }

      // Hash password
      const passwordHash = await bcrypt.hash(input.password, 12);

      // Create user
      const result = await db.insert(localUsers).values({
        username: input.username,
        displayName: input.displayName || input.username,
        passwordHash,
        email: input.email || null,
      });

      const userId = Number(result[0].insertId);
      const token = createToken(userId);

      return {
        success: true,
        token,
        user: {
          id: userId,
          username: input.username,
          name: input.displayName || input.username,
        },
      };
    }),

  login: publicQuery
    .input(
      z.object({
        username: z.string(),
        password: z.string(),
      })
    )
    .mutation(async ({ input }) => {
      const db = getDb();

      const users = await db
        .select()
        .from(localUsers)
        .where(eq(localUsers.username, input.username))
        .limit(1);

      if (users.length === 0) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid username or password",
        });
      }

      const user = users[0];
      const validPassword = await bcrypt.compare(
        input.password,
        user.passwordHash
      );

      if (!validPassword) {
        throw new TRPCError({
          code: "UNAUTHORIZED",
          message: "Invalid username or password",
        });
      }

      const token = createToken(user.id);

      return {
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.displayName || user.username,
        },
      };
    }),

  me: publicQuery.query(async ({ ctx }) => {
    // Check for local auth token in header
    const localToken = ctx.req.headers.get("x-local-auth-token");
    if (!localToken) {
      return null;
    }

    const decoded = verifyLocalToken(localToken);
    if (!decoded) {
      return null;
    }

    const db = getDb();
    const users = await db
      .select()
      .from(localUsers)
      .where(eq(localUsers.id, decoded.userId))
      .limit(1);

    if (users.length === 0) {
      return null;
    }

    const user = users[0];
    return {
      id: user.id,
      name: user.displayName || user.username,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      role: user.role,
      authType: "local" as const,
    };
  }),
});
