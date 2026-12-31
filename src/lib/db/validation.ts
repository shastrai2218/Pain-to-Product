import { z } from "zod";

export const PaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const PostFilterSchema = PaginationQuerySchema.extend({
  tab: z.enum(["all", "for_you", "following", "recent", "popular", "unresolved", "emerging"]).optional(),
  category: z.string().max(60).optional(),
  location: z.string().max(120).optional(),
  status: z.enum(["open", "investigating", "resolved"]).optional(),
  postType: z
    .enum(["problem", "discussion", "solution", "founder_update", "validation_request", "product_announcement"])
    .optional(),
  q: z.string().max(240).optional(),
});

export const CreatePostSchema = z.object({
  authorId: z.string().min(1).max(120).optional(),
  postType: z
    .enum(["problem", "discussion", "solution", "founder_update", "validation_request", "product_announcement"])
    .default("problem"),
  title: z.string().trim().min(3).max(240),
  description: z.string().trim().min(5).max(5000),
  category: z.string().trim().min(1).max(60),
  location: z.string().trim().max(160).optional(),
  affectedAudience: z.string().trim().max(240).optional(),
  visibility: z.enum(["public", "followers", "private"]).default("public"),
  imageUrl: z.string().max(400000).optional(),
  attachments: z
    .array(z.object({ name: z.string().max(160), type: z.string().max(80), url: z.string().max(1000).optional() }))
    .max(5)
    .optional(),
  tags: z.array(z.string().trim().max(50)).max(10).optional(),
  joinClusterId: z.string().min(1).max(120).optional(),
});

export const PostInteractionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("like"), userId: z.string().min(1).max(120).optional() }),
  z.object({ action: z.literal("experience"), userId: z.string().min(1).max(120).optional() }),
  z.object({ action: z.literal("bookmark"), userId: z.string().min(1).max(120).optional() }),
  z.object({ action: z.literal("share"), userId: z.string().min(1).max(120).optional() }),
  z.object({
    action: z.literal("comment"),
    userId: z.string().min(1).max(120).optional(),
    parentId: z.string().min(1).max(120).optional(),
    body: z.string().trim().min(1).max(2000),
  }),
]);

export const FollowUserSchema = z.object({
  followerId: z.string().min(1).max(120).optional(),
});

export const CreateReportSchema = z.object({
  reporterId: z.string().min(1).max(120).optional(),
  targetType: z.enum(["post", "cluster", "user", "comment"]),
  targetId: z.string().min(1).max(120),
  reason: z.string().trim().min(5).max(1000),
});

export const CreateOpportunitySchema = z.object({
  clusterId: z.string().min(1).max(120),
  ownerId: z.string().min(1).max(120).optional(),
  title: z.string().trim().min(4).max(200),
  problemSummary: z.string().trim().min(10).max(3000),
  targetCustomers: z.string().trim().min(3).max(400),
  industry: z.string().trim().min(2).max(100),
  category: z.string().trim().max(60).optional(),
  severity: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  frequencyEvidence: z.string().trim().max(600).optional(),
  geographicRelevance: z.string().trim().max(240).optional(),
  existingWorkarounds: z.array(z.string().trim().max(240)).max(10).default([]),
  existingAlternatives: z.array(z.string().trim().max(240)).max(10).default([]),
  potentialSolutions: z.array(z.string().trim().max(300)).max(10).default([]),
  businessModelHypotheses: z.array(z.string().trim().max(300)).max(10).default([]),
  researchStatus: z.enum(["not_started", "in_progress", "synthesized"]).default("not_started"),
  evidenceNote: z.string().trim().max(1000).optional(),
});

export const UpdateOpportunitySchema = z.object({
  actorId: z.string().min(1).max(120).optional(),
  stage: z
    .enum(["discovered", "repeated_problem", "research_underway", "demand_tested", "commercially_tested"])
    .optional(),
  researchStatus: z.enum(["not_started", "in_progress", "synthesized"]).optional(),
  toggleBookmark: z.boolean().optional(),
  toggleWorkspace: z.boolean().optional(),
  noteTitle: z.string().trim().min(2).max(160).optional(),
  noteContent: z.string().trim().min(5).max(3000).optional(),
});

export const CreateDisputeSchema = z.object({
  reporterId: z.string().min(1).max(120).optional(),
  postId: z.string().min(1).max(120).optional(),
  disputeType: z.enum([
    "unrelated_root_cause",
    "should_split",
    "should_merge",
    "wrong_category",
    "factual_correction",
  ]),
  reason: z.string().trim().min(5).max(2000),
});

export const ResolveDisputeSchema = z.object({
  moderatorId: z.string().min(1).max(120).optional(),
  status: z.enum(["resolved", "dismissed"]),
  note: z.string().trim().min(2).max(1000),
});

export const MigrationImportSchema = z.object({
  posts: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        authorId: z.string().min(1).max(120),
        postType: z
          .enum(["problem", "discussion", "solution", "founder_update", "validation_request", "product_announcement"])
          .default("problem"),
        title: z.string().min(3).max(240),
        description: z.string().min(5).max(5000),
        category: z.string().min(1).max(60),
        location: z.string().max(160).optional(),
        affectedAudience: z.string().max(240).optional(),
        tags: z.array(z.string().max(50)).default([]),
        status: z.enum(["open", "investigating", "resolved"]).default("open"),
        clusterId: z.string().optional(),
        createdAt: z.string().optional(),
      })
    )
    .max(200)
    .default([]),
  comments: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        postId: z.string().min(1).max(120),
        authorId: z.string().min(1).max(120),
        body: z.string().min(1).max(2000),
        createdAt: z.string().optional(),
      })
    )
    .max(500)
    .default([]),
});
