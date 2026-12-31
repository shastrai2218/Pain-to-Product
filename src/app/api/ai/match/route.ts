import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { matchProblemSubmission } from "@/lib/ai-engine";
import { INITIAL_STORE } from "@/lib/seed-data";
import { checkRateLimit, getClientKey } from "@/lib/security/rate-limit";
import { logEvent } from "@/lib/observability/logger";
import type { ProblemCluster, ProblemPost } from "@/lib/types";

const PostSummarySchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  description: z.string().max(5000).default(""),
  category: z.string().min(1).max(80),
  tags: z.array(z.string().max(60)).max(20).default([]),
  location: z.string().max(160).optional(),
});

const ClusterSummarySchema = z.object({
  id: z.string().min(1).max(120),
  title: z.string().min(1).max(300),
  statement: z.string().max(5000).default(""),
  category: z.string().min(1).max(80),
  tags: z.array(z.string().max(60)).max(20).default([]),
  subproblems: z
    .array(
      z.object({
        id: z.string().max(120),
        title: z.string().max(200),
        description: z.string().max(1000).default(""),
        postIds: z.array(z.string().max(120)).default([]),
      })
    )
    .max(50)
    .default([]),
});

const MatchSchema = z.object({
  title: z.string().min(3).max(240),
  description: z.string().min(5).max(5000),
  topK: z.number().int().min(1).max(20).optional(),
  posts: z.array(PostSummarySchema).max(200).optional(),
  clusters: z.array(ClusterSummarySchema).max(100).optional(),
});

export async function POST(req: NextRequest) {
  const rl = checkRateLimit(getClientKey(req.headers, "ai-match"), 45, 60_000);
  if (!rl.allowed) {
    logEvent("warn", "rate_limit.ai_match");
    return NextResponse.json(
      { error: "Too many similarity requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": "30" } }
    );
  }
  try {
    const body = await req.json();
    const parsed = MatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid request payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { title, description, topK = 5, posts, clusters } = parsed.data;
    const result = matchProblemSubmission(
      title,
      description,
      (posts as ProblemPost[] | undefined) ?? INITIAL_STORE.posts,
      (clusters as ProblemCluster[] | undefined) ?? INITIAL_STORE.clusters,
      topK
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "Failed to run semantic matching" }, { status: 500 });
  }
}
