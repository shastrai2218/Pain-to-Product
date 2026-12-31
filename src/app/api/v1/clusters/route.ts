import { NextRequest } from "next/server";
import { apiError, apiPaginated } from "@/lib/db/http";
import { readServerStore } from "@/lib/db/server-store";
import { PaginationQuerySchema } from "@/lib/db/validation";

export async function GET(req: NextRequest) {
  try {
    const category = req.nextUrl.searchParams.get("category") ?? undefined;
    const status = req.nextUrl.searchParams.get("status") ?? undefined;
    const parsed = PaginationQuerySchema.safeParse(
      Object.fromEntries(req.nextUrl.searchParams.entries())
    );
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid pagination parameters", 400, parsed.error.flatten());
    }

    const store = readServerStore();
    const filtered = store.clusters.filter((c) => {
      if (category && category !== "all" && c.category !== category) return false;
      if (status && c.status !== status) return false;
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / parsed.data.limit));
    const start = (parsed.data.page - 1) * parsed.data.limit;
    return apiPaginated(filtered.slice(start, start + parsed.data.limit), {
      page: parsed.data.page,
      limit: parsed.data.limit,
      total,
      totalPages,
    });
  } catch {
    return apiError("DB_READ_FAILED", "Failed to list problem clusters", 500);
  }
}
