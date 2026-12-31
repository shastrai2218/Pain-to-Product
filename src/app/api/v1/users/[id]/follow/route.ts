import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { toggleServerFollowUser } from "@/lib/db/server-store";
import { FollowUserSchema } from "@/lib/db/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = FollowUserSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid follow payload", 400, parsed.error.flatten());
    }
    const result = toggleServerFollowUser(id, parsed.data.followerId);
    if (!result) return apiError("NOT_FOUND", `User ${id} not found`, 404);
    return apiOk(result);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to update follow status", 500);
  }
}
