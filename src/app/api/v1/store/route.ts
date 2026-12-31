import { apiError, apiOk } from "@/lib/db/http";
import { getPublicStoreSnapshot } from "@/lib/db/server-store";

export async function GET() {
  try {
    return apiOk(getPublicStoreSnapshot());
  } catch {
    return apiError("DB_READ_FAILED", "Failed to read shared server store", 500);
  }
}
