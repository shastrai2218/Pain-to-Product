import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { importLegacySnapshot } from "@/lib/db/server-store";
import { MigrationImportSchema } from "@/lib/db/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = MigrationImportSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid migration snapshot", 400, parsed.error.flatten());
    }
    const summary = importLegacySnapshot(parsed.data);
    return apiOk(summary);
  } catch {
    return apiError("MIGRATION_FAILED", "Failed to import legacy snapshot", 500);
  }
}
