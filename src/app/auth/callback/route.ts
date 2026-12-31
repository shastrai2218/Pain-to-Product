import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ensureSupabaseUserRecord } from "@/lib/supabase/auth";

/**
 * Handles Supabase Auth PKCE callback for email verification and Google OAuth.
 */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/home";
  const safeNext = next.startsWith("/") ? next : "/home";

  if (!code) {
    return NextResponse.redirect(`${origin}/auth?error=missing_code`);
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.redirect(`${origin}/auth?error=supabase_unconfigured`);
  }

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data?.user?.email) {
    return NextResponse.redirect(`${origin}/auth?error=oauth_failed`);
  }

  await ensureSupabaseUserRecord({
    id: data.user.id,
    email: data.user.email,
    name:
      (data.user.user_metadata?.full_name as string | undefined) ??
      (data.user.user_metadata?.name as string | undefined),
    authProvider:
      data.user.app_metadata?.provider === "google" ? "google" : "email",
  });

  return NextResponse.redirect(`${origin}${safeNext}`);
}
