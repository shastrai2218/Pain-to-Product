import { NextRequest } from "next/server";
import { apiError, apiOk, apiPaginated } from "@/lib/db/http";
import { createServerPost, listPosts } from "@/lib/db/server-store";
import { getActiveDatabaseMode } from "@/lib/db/supabase-config";
import { sbCreatePost, sbListPosts } from "@/lib/db/supabase-repository";
import { CreatePostSchema, PostFilterSchema } from "@/lib/db/validation";
import { getVerifiedSession } from "@/lib/supabase/auth";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import { sanitizeSafeUrl, stripControlChars } from "@/lib/security/sanitize";
import { logEvent } from "@/lib/observability/logger";

export async function GET(req: NextRequest) {
  try {
    const params = Object.fromEntries(req.nextUrl.searchParams.entries());
    const parsed = PostFilterSchema.safeParse(params);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid query parameters", 400, parsed.error.flatten());
    }

    if (getActiveDatabaseMode() === "supabase") {
      const { items, meta } = await sbListPosts(parsed.data);
      return apiPaginated(items, meta);
    }

    const { items, meta } = listPosts(parsed.data);
    return apiPaginated(items, meta);
  } catch {
    logEvent("error", "posts.list_failed");
    return apiError("DB_READ_FAILED", "Failed to list problem posts", 500);
  }
}

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientKey(req.headers, "posts-create"), 20, 60_000);
  if (!rl.allowed) {
    logEvent("warn", "rate_limit.posts_create");
    return apiError("RATE_LIMITED", "Too many submissions. Please try again shortly.", 429);
  }

  try {
    const body = await req.json();
    const parsed = CreatePostSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid post payload", 400, parsed.error.flatten());
    }

    const session = await getVerifiedSession(parsed.data.authorId);
    if (!session) {
      return apiError("UNAUTHORIZED", "Sign in required to submit a problem.", 401);
    }

    const cleanInput = {
      ...parsed.data,
      title: stripControlChars(parsed.data.title),
      description: stripControlChars(parsed.data.description),
      imageUrl: sanitizeSafeUrl(parsed.data.imageUrl),
      attachments: parsed.data.attachments?.map((a) => ({
        ...a,
        name: stripControlChars(a.name),
        url: sanitizeSafeUrl(a.url),
      })),
    };

    const post =
      session.mode === "supabase"
        ? await sbCreatePost({ ...cleanInput, authorId: session.userId })
        : createServerPost({ ...cleanInput, authorId: session.userId });

    logEvent("info", "post.created", { postId: post.id, mode: session.mode });
    return apiOk(post, 201);
  } catch {
    logEvent("error", "post.create_failed");
    return apiError("DB_WRITE_FAILED", "Failed to create problem post", 500);
  }
}
