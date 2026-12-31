import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { purgeExpiredExternalRecords } from "@/lib/db/external-store";

const PurgeSchema = z.object({
  moderatorId: z.string().min(1).max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = PurgeSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid purge payload", 400, parsed.error.flatten());
    }
    const result = purgeExpiredExternalRecords(parsed.data.moderatorId);
    if (!result.ok) {
      return apiError("FORBIDDEN", "Only moderators or admins can run retention purge", 403);
    }
    return apiOk(result);
  } catch {
    return apiError("PURGE_FAILED", "Failed to run retention purge", 500);
  }
}
