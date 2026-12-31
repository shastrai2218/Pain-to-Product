import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { runIngestionJob } from "@/lib/db/external-store";

const IngestSchema = z.object({
  sourceId: z.string().min(1).max(120).default("src-reddit-main"),
  triggerMode: z.enum(["manual", "scheduled"]).default("manual"),
  triggeredBy: z.string().max(120).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = IngestSchema.safeParse(await req.json().catch(() => ({})));
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid ingestion request", 400, parsed.error.flatten());
    }
    const result = await runIngestionJob(parsed.data);
    if (!result.ok) {
      if (result.reason === "not_found") return apiError("NOT_FOUND", "External source not found", 404);
      return apiError("NOT_IMPLEMENTED", "This adapter is prepared for a future phase and not yet active.", 501);
    }
    return apiOk(result, 201);
  } catch {
    return apiError("INGESTION_FAILED", "External ingestion job failed", 500);
  }
}
