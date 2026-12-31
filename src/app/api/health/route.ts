import { NextResponse } from "next/server";
import { readServerStore } from "@/lib/db/server-store";
import { getActiveDatabaseMode } from "@/lib/db/supabase-config";

export async function GET() {
  const startedAt = Date.now();
  try {
    const store = readServerStore();
    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV ?? "development",
      databaseMode: getActiveDatabaseMode(),
      latencyMs: Date.now() - startedAt,
      demo: process.env.ENABLE_DEMO_DATA !== "false",
      counts: {
        posts: store.posts.length,
        clusters: store.clusters.length,
        opportunities: store.opportunities.length,
        experiments: store.experiments.length,
        products: store.products.length,
        users: store.users.length,
      },
      integrations: {
        redditOAuthConfigured: Boolean(
          process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET
        ),
        openaiConfigured: Boolean(process.env.OPENAI_API_KEY),
        supabaseConfigured: Boolean(
          process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ),
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, timestamp: new Date().toISOString(), error: "health_check_failed" },
      { status: 503 }
    );
  }
}
