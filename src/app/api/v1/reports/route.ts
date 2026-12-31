import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { createModerationReportRecord } from "@/lib/db/server-store";
import { CreateReportSchema } from "@/lib/db/validation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = CreateReportSchema.safeParse(body);
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid report payload", 400, parsed.error.flatten());
    }
    const report = createModerationReportRecord(parsed.data);
    return apiOk(report, 201);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to submit report", 500);
  }
}
