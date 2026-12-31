import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { applyPostInteraction } from "@/lib/db/server-store";
import { sbApplyPostInteraction } from "@/lib/db/supabase-repository";
import { PostInteractionSchema } from "@/lib/db/validation";
import { getVerifiedSession } from "@/lib/supabase/auth";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = PostInteractionSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid interaction payload", 400, parsed.error.flatten());
    }

    const session = await getVerifiedSession(parsed.data.userId);
    if (!session) {
      return apiError("UNAUTHORIZED", "Sign in required to interact with problems.", 401);
    }

    const result =
      session.mode === "supabase"
        ? await sbApplyPostInteraction(id, session.userId, parsed.data)
        : applyPostInteraction(id, { ...parsed.data, userId: session.userId });

    if (!result) return apiError("NOT_FOUND", `Post ${id} not found`, 404);
    return apiOk(result);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to apply interaction", 500);
  }
}
