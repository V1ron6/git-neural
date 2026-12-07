import { useSyncExternalStore } from "react";
import { rateLimitStore } from "@/lib/github";

export const useRateLimit = () => useSyncExternalStore(rateLimitStore.subscribe, rateLimitStore.get);
