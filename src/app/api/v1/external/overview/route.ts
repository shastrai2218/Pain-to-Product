import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { getExternalOverview } from "@/lib/db/external-store";

export async function GET(req: NextRequest) {
  try {
    const sourceType = req.nextUrl.searchParams.get("source") ?? undefined;
    const reviewStatus = req.nextUrl.searchParams.get("reviewStatus") ?? undefined;
    const processingStatus = req.nextUrl.searchParams.get("processingStatus") ?? undefined;
    return apiOk(getExternalOverview({ sourceType, reviewStatus, processingStatus }));
  } catch {
    return apiError("EXTERNAL_READ_FAILED", "Failed to load external intelligence", 500);
  }
}
