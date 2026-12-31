import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { mergeClustersRecord } from "@/lib/db/server-store";

const MergeSchema = z.object({
  sourceClusterId: z.string().min(1).max(120),
  targetClusterId: z.string().min(1).max(120),
  moderatorId: z.string().min(1).max(120).optional(),
  reason: z.string().trim().min(5).max(1000),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = MergeSchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid merge payload", 400, parsed.error.flatten());
    }
    const result = mergeClustersRecord(parsed.data);
    if (!result.ok) {
      if (result.reason === "forbidden") return apiError("FORBIDDEN", "Moderator/admin required", 403);
      if (result.reason === "same_cluster") return apiError("BAD_REQUEST", "Cannot merge cluster into itself", 400);
      return apiError("NOT_FOUND", "Source or target cluster not found", 404);
    }
    return apiOk(result.cluster);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to merge clusters", 500);
  }
}
