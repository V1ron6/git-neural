import { authRouter } from "./auth-router";
import { localAuthRouter } from "./local-auth-router";
import { githubRouter } from "./github-router";
import { neuralRouter } from "./neural-router";
import { createRouter, publicQuery } from "./middleware";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  localAuth: localAuthRouter,
  github: githubRouter,
  neural: neuralRouter,
});

export type AppRouter = typeof appRouter;
