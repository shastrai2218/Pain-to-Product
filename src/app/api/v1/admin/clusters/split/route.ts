import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { splitClusterRecord } from "@/lib/db/server-store";

const SplitSchema = z.object({
  clusterId: z.string().min(1).max(120),
  postIds: z.array(z.string().min(1).max(120)).min(1).max(50),
  newTitle: z.string().trim().min(5).max(200),
  newStatement: z.string().trim().min(10).max(2000),
  moderatorId: z.string().min(1).max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = SplitSchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid split payload", 400, parsed.error.flatten());
    }
    const result = splitClusterRecord(parsed.data);
    if (!result.ok) {
      if (result.reason === "forbidden") return apiError("FORBIDDEN", "Moderator/admin required", 403);
      if (result.reason === "no_matching_posts") return apiError("BAD_REQUEST", "No matching posts found in cluster", 400);
      return apiError("NOT_FOUND", "Cluster not found", 404);
    }
    return apiOk(result, 201);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to split cluster", 500);
  }
}
