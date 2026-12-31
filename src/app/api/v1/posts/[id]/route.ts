import { apiError, apiOk } from "@/lib/db/http";
import { getPostById } from "@/lib/db/server-store";
import { getActiveDatabaseMode } from "@/lib/db/supabase-config";
import { sbGetPostDetail } from "@/lib/db/supabase-repository";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail =
      getActiveDatabaseMode() === "supabase"
        ? await sbGetPostDetail(id)
        : getPostById(id);
    if (!detail) return apiError("NOT_FOUND", `Problem ${id} not found`, 404);
    return apiOk(detail);
  } catch {
    return apiError("DB_READ_FAILED", "Failed to load problem detail", 500);
  }
}
