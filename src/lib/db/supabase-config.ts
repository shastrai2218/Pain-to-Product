/**
 * Server-side Supabase & Storage configuration helper.
 * Keeps SUPABASE_SERVICE_ROLE_KEY strictly on the server.
 */

export interface SupabaseEnvConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
  storageBucketMedia: string;
  storageBucketAssets: string;
  isConfigured: boolean;
}

export function getSupabaseConfig(): SupabaseEnvConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  return {
    url,
    anonKey,
    serviceRoleKey,
    storageBucketMedia: "problem-media",
    storageBucketAssets: "product-assets",
    isConfigured: Boolean(url && anonKey),
  };
}

export function getActiveDatabaseMode(): "supabase" | "local-server-db" {
  const cfg = getSupabaseConfig();
  return cfg.isConfigured && Boolean(cfg.serviceRoleKey) ? "supabase" : "local-server-db";
}

export function buildPublicStorageUrl(bucket: "problem-media" | "product-assets", path: string): string | null {
  const cfg = getSupabaseConfig();
  if (!cfg.isConfigured) return null;
  const clean = path.replace(/^\/+/, "");
  return `${cfg.url.replace(/\/+$/, "")}/storage/v1/object/public/${bucket}/${clean}`;
}
