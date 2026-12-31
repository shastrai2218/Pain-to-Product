import { apiError, apiOk } from "@/lib/db/http";
import { resetServerStore } from "@/lib/db/server-store";
import { logEvent } from "@/lib/observability/logger";

export async function POST() {
  // Block destructive database reset in production unless explicitly enabled for staging demos
  if (process.env.NODE_ENV === "production" && process.env.ENABLE_DEMO_RESET !== "true") {
    logEvent("warn", "admin.reset_blocked_production");
    return apiError("FORBIDDEN", "Database reset is disabled in production.", 403);
  }
  try {
    const fresh = resetServerStore();
    logEvent("info", "admin.reset_completed", { posts: fresh.posts.length });
    return apiOk({ reset: true, posts: fresh.posts.length, clusters: fresh.clusters.length });
  } catch {
    logEvent("error", "admin.reset_failed");
    return apiError("DB_RESET_FAILED", "Failed to reset server store", 500);
  }
}
