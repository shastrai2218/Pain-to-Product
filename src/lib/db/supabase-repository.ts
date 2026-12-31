import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { ProblemPost, RelationType } from "@/lib/types";

type PostRow = {
  id: string;
  author_id: string;
  post_type: ProblemPost["postType"];
  title: string;
  description: string;
  category_slug: string | null;
  location_label: string | null;
  affected_audience: string | null;
  tags: string[];
  media_urls: string[];
  status: ProblemPost["status"];
  experience_count: number;
  likes_count: number;
  comments_count: number;
  bookmarks_count: number;
  shares_count: number;
  is_demo: boolean;
  created_at: string;
};

function mapPostRow(row: PostRow): ProblemPost {
  return {
    id: row.id,
    authorId: row.author_id,
    postType: row.post_type,
    title: row.title,
    description: row.description,
    category: row.category_slug ?? "infrastructure",
    location: row.location_label ?? undefined,
    affectedAudience: row.affected_audience ?? undefined,
    tags: row.tags ?? [],
    imageUrl: row.media_urls?.[0] ?? undefined,
    status: row.status === "open" || row.status === "investigating" || row.status === "resolved" ? row.status : "open",
    experienceCount: row.experience_count ?? 0,
    likesCount: row.likes_count ?? 0,
    commentsCount: row.comments_count ?? 0,
    bookmarksCount: row.bookmarks_count ?? 0,
    sharesCount: row.shares_count ?? 0,
    isDemo: row.is_demo ?? false,
    createdAt: row.created_at,
  };
}

export async function sbListPosts(filters: {
  page: number;
  limit: number;
  tab?: string;
  category?: string;
  location?: string;
  status?: string;
  postType?: string;
  q?: string;
}) {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client not configured");

  let query = admin
    .from("problem_posts")
    .select("*", { count: "exact" })
    .is("deleted_at", null);

  if (filters.category && filters.category !== "all") {
    query = query.eq("category_slug", filters.category);
  }
  if (filters.status) {
    query = query.eq("status", filters.status);
  }
  if (filters.tab === "unresolved") {
    query = query.eq("status", "open");
  }
  if (filters.postType) {
    query = query.eq("post_type", filters.postType);
  }
  if (filters.location) {
    query = query.ilike("location_label", `%${filters.location}%`);
  }
  if (filters.q?.trim()) {
    query = query.textSearch("search_tsv", filters.q.trim(), { type: "websearch" });
  }

  if (filters.tab === "popular") {
    query = query.order("experience_count", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const from = (filters.page - 1) * filters.limit;
  const to = from + filters.limit - 1;
  const { data, count, error } = await query.range(from, to);
  if (error) throw error;

  const total = count ?? 0;
  return {
    items: ((data as PostRow[]) ?? []).map(mapPostRow),
    meta: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / filters.limit)),
    },
  };
}

export async function sbCreatePost(input: {
  authorId: string;
  postType: ProblemPost["postType"];
  title: string;
  description: string;
  category: string;
  location?: string;
  affectedAudience?: string;
  tags?: string[];
  imageUrl?: string;
  joinClusterId?: string;
}) {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client not configured");

  const { data, error } = await admin
    .from("problem_posts")
    .insert({
      author_id: input.authorId,
      post_type: input.postType,
      title: input.title,
      description: input.description,
      category_slug: input.category,
      location_label: input.location ?? null,
      affected_audience: input.affectedAudience ?? null,
      tags: input.tags?.length ? input.tags : [input.category],
      media_urls: input.imageUrl ? [input.imageUrl] : [],
      experience_count: 1,
      is_demo: false,
    })
    .select("*")
    .single();
  if (error) throw error;
  const row = data as PostRow;

  // Record author's own confirmation for deduplication
  await admin.from("experience_signals").upsert(
    { post_id: row.id, user_id: input.authorId },
    { onConflict: "post_id,user_id" }
  );

  if (input.joinClusterId) {
    await admin.from("cluster_memberships").insert({
      cluster_id: input.joinClusterId,
      post_id: row.id,
      relation_type: "related_symptom" as RelationType,
      similarity_score: 0.56,
      confidence: 0.72,
      explanation: "Linked to cluster by explicit author choice.",
      approved_by_user: true,
    });
  }

  await admin.from("audit_logs").insert({
    actor_id: input.authorId,
    action: input.joinClusterId ? "post.created_linked" : "post.created_independent",
    entity_type: "problem_post",
    entity_id: row.id,
    metadata: { category: input.category },
  });

  return mapPostRow(row);
}

export async function sbGetPostDetail(postId: string) {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client not configured");

  const { data: postData, error } = await admin
    .from("problem_posts")
    .select("*")
    .eq("id", postId)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) throw error;
  if (!postData) return null;

  const row = postData as PostRow;
  const [{ data: profile }, { data: comments }, { count: confirmedCount }] = await Promise.all([
    admin
      .from("profiles")
      .select("user_id, name, username, avatar_url, bio, location, user_role, is_verified")
      .eq("user_id", row.author_id)
      .maybeSingle(),
    admin
      .from("comments")
      .select("id, post_id, author_id, parent_id, body, likes_count, created_at")
      .eq("post_id", postId)
      .is("deleted_at", null)
      .order("created_at", { ascending: true }),
    admin
      .from("experience_signals")
      .select("id", { count: "exact", head: true })
      .eq("post_id", postId),
  ]);

  return {
    post: mapPostRow(row),
    author: profile ?? null,
    cluster: null,
    comments: (comments ?? []).map((c) => ({
      id: c.id as string,
      postId: c.post_id as string,
      authorId: c.author_id as string,
      parentId: (c.parent_id as string | null) ?? undefined,
      body: c.body as string,
      likesCount: (c.likes_count as number) ?? 0,
      createdAt: c.created_at as string,
    })),
    confirmedUserCount: Math.max(row.experience_count, confirmedCount ?? 0),
  };
}

export async function sbApplyPostInteraction(
  postId: string,
  userId: string,
  payload:
    | { action: "like" | "experience" | "bookmark" | "share" }
    | { action: "comment"; parentId?: string; body: string }
) {
  const admin = createSupabaseAdminClient();
  if (!admin) throw new Error("Supabase admin client not configured");

  const { data: postData } = await admin
    .from("problem_posts")
    .select("*")
    .eq("id", postId)
    .maybeSingle();
  if (!postData) return null;
  const row = postData as PostRow;
  let duplicatePrevented = false;

  if (payload.action === "experience") {
    const { data: existing } = await admin
      .from("experience_signals")
      .select("id")
      .eq("post_id", postId)
      .eq("user_id", userId)
      .maybeSingle();
    if (existing) {
      duplicatePrevented = true;
    } else {
      await admin.from("experience_signals").insert({ post_id: postId, user_id: userId });
      await admin
        .from("problem_posts")
        .update({ experience_count: row.experience_count + 1 })
        .eq("id", postId);
      row.experience_count += 1;
      if (row.author_id !== userId) {
        await admin.from("notifications").insert({
          user_id: row.author_id,
          actor_id: userId,
          notification_type: "experience",
          title: "New experience confirmation",
          body: row.title,
          link_url: `/problems/${postId}`,
        });
      }
    }
  } else if (payload.action === "like") {
    const { data: existing } = await admin
      .from("likes")
      .select("id")
      .eq("user_id", userId)
      .eq("target_type", "post")
      .eq("target_id", postId)
      .maybeSingle();
    if (existing) {
      await admin.from("likes").delete().eq("id", existing.id);
      row.likes_count = Math.max(0, row.likes_count - 1);
    } else {
      await admin.from("likes").insert({ user_id: userId, target_type: "post", target_id: postId });
      row.likes_count += 1;
    }
    await admin.from("problem_posts").update({ likes_count: row.likes_count }).eq("id", postId);
  } else if (payload.action === "bookmark") {
    const { data: existing } = await admin
      .from("bookmarks")
      .select("target_id")
      .eq("user_id", userId)
      .eq("target_type", "post")
      .eq("target_id", postId)
      .maybeSingle();
    if (existing) {
      await admin
        .from("bookmarks")
        .delete()
        .eq("user_id", userId)
        .eq("target_type", "post")
        .eq("target_id", postId);
      row.bookmarks_count = Math.max(0, row.bookmarks_count - 1);
    } else {
      await admin.from("bookmarks").insert({ user_id: userId, target_type: "post", target_id: postId });
      row.bookmarks_count += 1;
    }
    await admin.from("problem_posts").update({ bookmarks_count: row.bookmarks_count }).eq("id", postId);
  } else if (payload.action === "share") {
    row.shares_count += 1;
    await admin.from("problem_posts").update({ shares_count: row.shares_count }).eq("id", postId);
  } else if (payload.action === "comment") {
    await admin.from("comments").insert({
      post_id: postId,
      author_id: userId,
      parent_id: payload.parentId ?? null,
      body: payload.body,
    });
    row.comments_count += 1;
    await admin.from("problem_posts").update({ comments_count: row.comments_count }).eq("id", postId);
    if (row.author_id !== userId) {
      await admin.from("notifications").insert({
        user_id: row.author_id,
        actor_id: userId,
        notification_type: "comment",
        title: payload.parentId ? "New reply on your problem" : "New comment on your problem",
        body: payload.body.slice(0, 140),
        link_url: `/problems/${postId}`,
      });
    }
  }

  const { data: comments } = await admin
    .from("comments")
    .select("id, post_id, author_id, parent_id, body, likes_count, created_at")
    .eq("post_id", postId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true });

  return {
    post: mapPostRow(row),
    duplicatePrevented,
    comments: (comments ?? []).map((c) => ({
      id: c.id as string,
      postId: c.post_id as string,
      authorId: c.author_id as string,
      parentId: (c.parent_id as string | null) ?? undefined,
      body: c.body as string,
      likesCount: (c.likes_count as number) ?? 0,
      createdAt: c.created_at as string,
    })),
  };
}
