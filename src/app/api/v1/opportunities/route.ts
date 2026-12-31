import { NextRequest } from "next/server";
import { apiError, apiOk } from "@/lib/db/http";
import { createOpportunityRecord, listOpportunities } from "@/lib/db/server-store";
import { CreateOpportunitySchema } from "@/lib/db/validation";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const data = listOpportunities({
      tab: sp.get("tab") ?? undefined,
      stage: sp.get("stage") ?? undefined,
      category: sp.get("category") ?? undefined,
      location: sp.get("location") ?? undefined,
      evidenceLevel: sp.get("evidenceLevel") ?? undefined,
    });
    return apiOk(data);
  } catch {
    return apiError("DB_READ_FAILED", "Failed to list opportunities", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsed = CreateOpportunitySchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid opportunity payload", 400, parsed.error.flatten());
    }
    const opp = createOpportunityRecord(parsed.data);
    if (!opp) return apiError("NOT_FOUND", "Source problem cluster not found", 404);
    return apiOk(opp, 201);
  } catch {
    return apiError("DB_WRITE_FAILED", "Failed to create opportunity", 500);
  }
}
