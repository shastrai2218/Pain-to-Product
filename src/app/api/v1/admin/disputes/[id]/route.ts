import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { resolveClusterDisputeRecord } from "@/lib/db/server-store";
import { ResolveDisputeSchema } from "@/lib/db/validation";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = ResolveDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid resolution payload", 400, parsed.error.flatten());
    }
    const result = resolveClusterDisputeRecord(id, parsed.data);
    if (!result.ok) {
      if (result.reason === "forbidden") {
        return apiError("FORBIDDEN", "Only moderators or admins can resolve disputes", 403);
      }
      return apiError("NOT_FOUND", `Dispute ${id} not found`, 404);
    }
    return apiOk(result.dispute);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to resolve dispute", 500);
  }
}
