import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { updateExternalSourceConfig } from "@/lib/db/external-store";

const SourceConfigSchema = z.object({
  sourceId: z.string().min(1).max(120),
  subreddits: z.array(z.string().max(80)).max(20).optional(),
  keywords: z.array(z.string().max(80)).max(30).optional(),
  includeComments: z.boolean().optional(),
  retentionDays: z.number().int().min(1).max(365).optional(),
  scheduleCron: z.string().min(5).max(80).optional(),
  isActive: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = SourceConfigSchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid source configuration", 400, parsed.error.flatten());
    }
    const updated = updateExternalSourceConfig(parsed.data);
    if (!updated) return apiError("NOT_FOUND", "External source not found", 404);
    return apiOk(updated);
  } catch {
    return apiError("EXTERNAL_CONFIG_FAILED", "Failed to update source configuration", 500);
  }
}
