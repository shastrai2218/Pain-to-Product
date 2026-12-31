import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { getOpportunityDetail, updateOpportunityRecord } from "@/lib/db/server-store";
import { UpdateOpportunitySchema } from "@/lib/db/validation";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const detail = getOpportunityDetail(id);
    if (!detail) return apiError("NOT_FOUND", `Opportunity ${id} not found`, 404);
    return apiOk(detail);
  } catch {
    return apiError("DB_READ_FAILED", "Failed to load opportunity detail", 500);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsed = UpdateOpportunitySchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid opportunity update payload", 400, parsed.error.flatten());
    }
    const detail = updateOpportunityRecord(id, parsed.data);
    if (!detail) return apiError("NOT_FOUND", `Opportunity ${id} not found`, 404);
    return apiOk(detail);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to update opportunity", 500);
  }
}
