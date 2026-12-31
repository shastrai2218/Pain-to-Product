import { NextResponse } from "next/server";

export function apiOk<T>(data: T, status = 200) {
  return NextResponse.json({ data }, { status });
}

export function apiPaginated<T>(
  data: T[],
  meta: { page: number; limit: number; total: number; totalPages: number }
) {
  return NextResponse.json({ data, meta }, { status: 200 });
}

export function apiError(
  code: string,
  message: string,
  status: number,
  details?: unknown
) {
  return NextResponse.json({ error: { code, message, details } }, { status });
}
