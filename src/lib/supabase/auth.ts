import { createSupabaseAdminClient, createSupabaseServerClient } from "./server";
import { getActiveDatabaseMode } from "@/lib/db/supabase-config";
import type { SystemRole } from "@/lib/types";

export interface VerifiedSession {
  mode: "supabase" | "local-demo";
  userId: string;
  systemRole: SystemRole;
  email?: string;
}

/**
 * Resolves the caller's identity strictly from a server-verified Supabase JWT
 * when Supabase is active (NEVER trusting request-body actor IDs in production).
 * Falls back cleanly to local demo mode when Supabase env vars are unset.
 */
export async function getVerifiedSession(
  demoFallbackUserId?: string
): Promise<VerifiedSession | null> {
  if (getActiveDatabaseMode() !== "supabase") {
    return {
      mode: "local-demo",
      userId: demoFallbackUserId ?? "u-aarav",
      systemRole: "user",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) return null;

  const admin = createSupabaseAdminClient();
  let systemRole: SystemRole = "user";
  if (admin) {
    const { data: userRow } = await admin
      .from("users")
      .select("system_role")
      .eq("id", data.user.id)
      .maybeSingle();
    if (
      userRow?.system_role === "admin" ||
      userRow?.system_role === "moderator"
    ) {
      systemRole = userRow.system_role;
    }
  }

  return {
    mode: "supabase",
    userId: data.user.id,
    systemRole,
    email: data.user.email,
  };
}

/**
 * Ensures an authenticated user exists in public.users + public.profiles on first login.
 */
export async function ensureSupabaseUserRecord(params: {
  id: string;
  email: string;
  name?: string;
  username?: string;
  authProvider?: "email" | "google";
}) {
  const admin = createSupabaseAdminClient();
  if (!admin) return;

  await admin.from("users").upsert(
    {
      id: params.id,
      email: params.email,
      auth_provider: params.authProvider ?? "email",
      email_verified: true,
    },
    { onConflict: "id" }
  );

  const safeName = params.name?.trim() || params.email.split("@")[0] || "Builder";
  const safeUsername =
    params.username?.trim().replace(/[^a-zA-Z0-9_]/g, "") ||
    `${safeName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_${params.id.slice(0, 6)}`;

  await admin.from("profiles").upsert(
    {
      user_id: params.id,
      name: safeName,
      username: safeUsername,
    },
    { onConflict: "user_id", ignoreDuplicates: true }
  );
}
