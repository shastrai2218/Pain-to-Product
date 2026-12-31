import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { createClusterDisputeRecord } from "@/lib/db/server-store";
import { CreateDisputeSchema } from "@/lib/db/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = CreateDisputeSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid dispute payload", 400, parsed.error.flatten());
    }
    const dispute = createClusterDisputeRecord(id, parsed.data);
    if (!dispute) return apiError("NOT_FOUND", `Cluster ${id} not found`, 404);
    return apiOk(dispute, 201);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to submit cluster dispute", 500);
  }
}
