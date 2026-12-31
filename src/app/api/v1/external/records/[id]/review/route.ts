import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { reviewExternalRecord } from "@/lib/db/external-store";

const ReviewSchema = z.object({
  reviewerId: z.string().min(1).max(120).optional(),
  decision: z.enum(["approve", "reject", "delete"]),
  clusterId: z.string().min(1).max(120).optional(),
  note: z.string().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const parsed = ReviewSchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid review payload", 400, parsed.error.flatten());
    }
    const result = reviewExternalRecord(id, parsed.data);
    if (!result.ok) {
      if (result.reason === "forbidden") {
        return apiError("FORBIDDEN", "Only moderators or admins can review external signals", 403);
      }
      return apiError("NOT_FOUND", "External record not found", 404);
    }
    return apiOk(result);
  } catch {
    return apiError("REVIEW_FAILED", "Failed to review external signal", 500);
  }
}
