import fs from "node:fs";
import path from "node:path";
import { INITIAL_STORE } from "@/lib/seed-data";
import { uid } from "@/lib/utils";
import type {
  ClusterDispute,
  PlatformStore,
  ProblemPost,
  UserProfile,
} from "@/lib/types";
import { getActiveDatabaseMode } from "./supabase-config";

const DB_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DB_DIR, "pain-to-product.db.json");

function ensureDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

export function sanitizePublicUser(user: UserProfile): Omit<UserProfile, "email"> {
  const { email: _email, ...publicFields } = user;
  void _email;
  return publicFields;
}

export function readServerStore(): PlatformStore {
  ensureDir();
  if (!fs.existsSync(DB_FILE)) {
    const seeded = structuredClone(INITIAL_STORE);
    writeServerStore(seeded);
    return seeded;
  }
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  return JSON.parse(raw) as PlatformStore;
}

export function writeServerStore(store: PlatformStore): void {
  ensureDir();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), "utf-8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function getPublicStoreSnapshot() {
  const store = readServerStore();
  return {
    mode: getActiveDatabaseMode(),
    store: {
      ...store,
      // Never expose user emails on public snapshot API
      users: store.users.map((u) => ({ ...u, email: "" })),
    },
  };
}

export function resetServerStore(): PlatformStore {
  const fresh = structuredClone(INITIAL_STORE);
  writeServerStore(fresh);
  return fresh;
}

export function listPosts(filters: {
  page: number;
  limit: number;
  tab?: string;
  category?: string;
  location?: string;
  status?: string;
  postType?: string;
  q?: string;
  viewerId?: string;
}) {
  const store = readServerStore();
  const qLower = filters.q?.trim().toLowerCase();
  const viewerId = filters.viewerId ?? store.currentUserId;
  const viewer = store.users.find((u) => u.id === viewerId);
  const followedIds = store.userFollows?.[viewerId] ?? store.followedUserIds;

  const filtered = store.posts.filter((p) => {
    const vis = p.visibility ?? "public";
    if (vis === "private" && p.authorId !== viewerId) return false;
    if (vis === "followers" && p.authorId !== viewerId && !followedIds.includes(p.authorId)) return false;

    if (filters.tab === "following" && !followedIds.includes(p.authorId)) return false;
    if (filters.tab === "unresolved" && p.status !== "open") return false;
    if (filters.category && filters.category !== "all" && p.category !== filters.category) return false;
    if (filters.status && p.status !== filters.status) return false;
    if (filters.postType && p.postType !== filters.postType) return false;
    if (filters.location && !(p.location ?? "").toLowerCase().includes(filters.location.toLowerCase())) {
      return false;
    }
    if (qLower) {
      const hay = `${p.title} ${p.description} ${p.location ?? ""} ${p.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(qLower)) return false;
    }
    return true;
  });

  if (filters.tab === "popular") {
    filtered.sort((a, b) => b.experienceCount + b.likesCount - (a.experienceCount + a.likesCount));
  } else if (filters.tab === "emerging") {
    const latest = filtered.reduce((m, p) => Math.max(m, new Date(p.createdAt).getTime()), 0);
    const cutoff = latest - 8 * 86400000;
    filtered.sort((a, b) => {
      const aRec = new Date(a.createdAt).getTime() >= cutoff ? 1 : 0;
      const bRec = new Date(b.createdAt).getTime() >= cutoff ? 1 : 0;
      if (aRec !== bRec) return bRec - aRec;
      return b.experienceCount - a.experienceCount;
    });
  } else if (filters.tab === "for_you" && viewer) {
    filtered.sort((a, b) => {
      const aScore = (viewer.interests.includes(a.category) ? 40 : 0) + a.experienceCount + a.likesCount * 0.5;
      const bScore = (viewer.interests.includes(b.category) ? 40 : 0) + b.experienceCount + b.likesCount * 0.5;
      return bScore - aScore;
    });
  } else {
    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / filters.limit));
  const start = (filters.page - 1) * filters.limit;
  const items = filtered.slice(start, start + filters.limit);

  return {
    items,
    meta: { page: filters.page, limit: filters.limit, total, totalPages },
  };
}

export function getPostById(postId: string) {
  const store = readServerStore();
  const post = store.posts.find((p) => p.id === postId);
  if (!post) return null;
  const author = store.users.find((u) => u.id === post.authorId);
  const cluster = post.clusterId ? store.clusters.find((c) => c.id === post.clusterId) : undefined;
  const comments = store.comments.filter((c) => c.postId === postId);
  const confirmedUserIds = Object.entries(store.userExperiences ?? {})
    .filter(([, postIds]) => postIds.includes(postId))
    .map(([uid]) => uid);
  return {
    post,
    author: author ? sanitizePublicUser(author) : null,
    cluster: cluster ?? null,
    comments,
    confirmedUserCount: Math.max(post.experienceCount, confirmedUserIds.length),
  };
}

export function createServerPost(input: {
  authorId?: string;
  postType: ProblemPost["postType"];
  title: string;
  description: string;
  category: string;
  location?: string;
  affectedAudience?: string;
  visibility?: "public" | "followers" | "private";
  imageUrl?: string;
  attachments?: { name: string; type: string; url?: string }[];
  tags?: string[];
  joinClusterId?: string;
}): ProblemPost {
  const store = readServerStore();
  const authorId = input.authorId && store.users.some((u) => u.id === input.authorId)
    ? input.authorId
    : store.currentUserId;

  const validCluster = input.joinClusterId
    ? store.clusters.find((c) => c.id === input.joinClusterId)
    : undefined;

  const post: ProblemPost = {
    id: uid("p"),
    authorId,
    postType: input.postType,
    title: input.title,
    description: input.description,
    category: input.category,
    location: input.location,
    affectedAudience: input.affectedAudience,
    visibility: input.visibility ?? "public",
    imageUrl: input.imageUrl,
    attachments: input.attachments,
    tags: input.tags?.length ? input.tags : [input.category],
    status: "open",
    clusterId: validCluster?.id,
    relationType: validCluster ? "related_symptom" : undefined,
    experienceCount: 1,
    likesCount: 0,
    commentsCount: 0,
    bookmarksCount: 0,
    sharesCount: 0,
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  store.posts.unshift(post);

  // Record author's own initial experience confirmation so duplicates are prevented
  store.userExperiences = store.userExperiences ?? {};
  store.userExperiences[authorId] = Array.from(new Set([...(store.userExperiences[authorId] ?? []), post.id]));

  if (validCluster) {
    validCluster.updatedAt = new Date().toISOString();
    validCluster.memberships.push({
      postId: post.id,
      relationType: "related_symptom",
      similarityScore: 0.56,
      confidence: 0.72,
      explanation: "Linked to cluster by explicit author choice.",
      approvedByUser: true,
    });
  }

  store.auditLogs.unshift({
    id: uid("log"),
    actorId: authorId,
    action: validCluster ? "post.created_linked" : "post.created_independent",
    entityType: "problem_post",
    entityId: post.id,
    note: validCluster
      ? `Saved original post & linked to cluster ${validCluster.id}.`
      : "Saved original post independently.",
    createdAt: new Date().toISOString(),
  });

  writeServerStore(store);
  return post;
}

function pushNotification(
  store: PlatformStore,
  recipientId: string,
  actorId: string,
  type: PlatformStore["notifications"][number]["type"],
  title: string,
  body: string,
  linkUrl: string
) {
  if (recipientId === actorId) return;
  store.notifications.unshift({
    id: uid("n"),
    userId: recipientId,
    type,
    title,
    body,
    linkUrl,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

export function applyPostInteraction(
  postId: string,
  payload:
    | { action: "like" | "experience" | "bookmark" | "share"; userId?: string }
    | { action: "comment"; userId?: string; parentId?: string; body: string }
) {
  const store = readServerStore();
  const post = store.posts.find((p) => p.id === postId);
  if (!post) return null;

  const userId = payload.userId && store.users.some((u) => u.id === payload.userId)
    ? payload.userId
    : store.currentUserId;
  const actor = store.users.find((u) => u.id === userId);
  const actorName = actor?.name ?? "Someone";

  store.userLikes = store.userLikes ?? {};
  store.userExperiences = store.userExperiences ?? {};
  store.userBookmarks = store.userBookmarks ?? {};

  let duplicatePrevented = false;

  if (payload.action === "like") {
    const list = store.userLikes[userId] ?? [];
    const active = list.includes(postId);
    store.userLikes[userId] = active ? list.filter((id) => id !== postId) : [...list, postId];
    if (userId === store.currentUserId) store.likedPostIds = store.userLikes[userId];
    post.likesCount = Math.max(0, post.likesCount + (active ? -1 : 1));
    if (!active) {
      pushNotification(store, post.authorId, userId, "like", `${actorName} liked your problem`, post.title, `/problems/${post.id}`);
    }
  } else if (payload.action === "experience") {
    // STRICT deduplication: same account cannot add multiple experience confirmations for the same problem
    const list = store.userExperiences[userId] ?? [];
    if (list.includes(postId)) {
      duplicatePrevented = true;
    } else {
      store.userExperiences[userId] = [...list, postId];
      if (userId === store.currentUserId) store.experiencedPostIds = store.userExperiences[userId];
      post.experienceCount += 1;
      pushNotification(
        store,
        post.authorId,
        userId,
        "experience",
        `${actorName} confirmed experiencing this problem`,
        post.title,
        `/problems/${post.id}`
      );
    }
  } else if (payload.action === "bookmark") {
    const list = store.userBookmarks[userId] ?? [];
    const active = list.includes(postId);
    store.userBookmarks[userId] = active ? list.filter((id) => id !== postId) : [...list, postId];
    if (userId === store.currentUserId) store.bookmarkedPostIds = store.userBookmarks[userId];
    post.bookmarksCount = Math.max(0, post.bookmarksCount + (active ? -1 : 1));
  } else if (payload.action === "share") {
    post.sharesCount += 1;
  } else if (payload.action === "comment") {
    const comment = {
      id: uid("c"),
      postId,
      authorId: userId,
      parentId: payload.parentId,
      body: payload.body,
      likesCount: 0,
      createdAt: new Date().toISOString(),
    };
    store.comments.push(comment);
    post.commentsCount += 1;
    pushNotification(
      store,
      post.authorId,
      userId,
      "comment",
      `${actorName} ${payload.parentId ? "replied on" : "commented on"} your problem`,
      payload.body.slice(0, 140),
      `/problems/${post.id}`
    );

    // Notify any @mentioned users
    const mentionMatches = payload.body.match(/@([a-zA-Z0-9_]+)/g) ?? [];
    for (const rawMention of mentionMatches) {
      const uname = rawMention.slice(1).toLowerCase();
      const targetUser = store.users.find((u) => u.username.toLowerCase() === uname);
      if (targetUser && targetUser.id !== post.authorId) {
        pushNotification(
          store,
          targetUser.id,
          userId,
          "comment",
          `${actorName} mentioned you`,
          payload.body.slice(0, 140),
          `/problems/${post.id}`
        );
      }
    }
  }

  writeServerStore(store);
  return { post, duplicatePrevented, comments: store.comments.filter((c) => c.postId === postId) };
}

export function toggleServerFollowUser(targetUserId: string, followerId?: string) {
  const store = readServerStore();
  const target = store.users.find((u) => u.id === targetUserId);
  if (!target) return null;
  const fId = followerId && store.users.some((u) => u.id === followerId) ? followerId : store.currentUserId;
  if (fId === targetUserId) return { following: false, followersCount: target.followersCount };

  store.userFollows = store.userFollows ?? {};
  const list = store.userFollows[fId] ?? store.followedUserIds;
  const active = list.includes(targetUserId);
  const next = active ? list.filter((id) => id !== targetUserId) : [...list, targetUserId];
  store.userFollows[fId] = next;
  if (fId === store.currentUserId) store.followedUserIds = next;
  target.followersCount = Math.max(0, target.followersCount + (active ? -1 : 1));
  writeServerStore(store);
  return { following: !active, followersCount: target.followersCount };
}

export function createModerationReportRecord(input: {
  reporterId?: string;
  targetType: "post" | "cluster" | "user" | "comment";
  targetId: string;
  reason: string;
}) {
  const store = readServerStore();
  const reporterId = input.reporterId && store.users.some((u) => u.id === input.reporterId)
    ? input.reporterId
    : store.currentUserId;
  const report = {
    id: uid("rep"),
    reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    status: "open" as const,
    createdAt: new Date().toISOString(),
  };
  store.reports.unshift(report);
  store.auditLogs.unshift({
    id: uid("log"),
    actorId: reporterId,
    action: "report.submitted",
    entityType: input.targetType,
    entityId: input.targetId,
    note: input.reason,
    createdAt: new Date().toISOString(),
  });
  writeServerStore(store);
  return report;
}

export function createClusterDisputeRecord(
  clusterId: string,
  input: { reporterId?: string; postId?: string; disputeType: ClusterDispute["disputeType"]; reason: string }
) {
  const store = readServerStore();
  const cluster = store.clusters.find((c) => c.id === clusterId);
  if (!cluster) return null;

  const reporterId = input.reporterId && store.users.some((u) => u.id === input.reporterId)
    ? input.reporterId
    : store.currentUserId;

  const dispute: ClusterDispute = {
    id: uid("d"),
    clusterId,
    postId: input.postId,
    reporterId,
    disputeType: input.disputeType,
    reason: input.reason,
    status: "open",
    createdAt: new Date().toISOString(),
  };

  store.disputes.unshift(dispute);
  cluster.status = "disputed";
  store.auditLogs.unshift({
    id: uid("log"),
    actorId: reporterId,
    action: "cluster.dispute_submitted",
    entityType: "problem_cluster",
    entityId: clusterId,
    note: input.reason,
    createdAt: new Date().toISOString(),
  });

  writeServerStore(store);
  return dispute;
}

export function resolveClusterDisputeRecord(
  disputeId: string,
  input: { moderatorId?: string; status: "resolved" | "dismissed"; note: string }
): { ok: true; dispute: ClusterDispute } | { ok: false; reason: "not_found" | "forbidden" } {
  const store = readServerStore();
  const moderator = store.users.find((u) => u.id === (input.moderatorId ?? store.currentUserId));
  if (!moderator || (moderator.systemRole !== "admin" && moderator.systemRole !== "moderator")) {
    return { ok: false, reason: "forbidden" };
  }

  const dispute = store.disputes.find((d) => d.id === disputeId);
  if (!dispute) return { ok: false, reason: "not_found" };

  dispute.status = input.status;
  dispute.resolutionNote = input.note;

  const cluster = store.clusters.find((c) => c.id === dispute.clusterId);
  if (cluster) cluster.status = "active";

  store.auditLogs.unshift({
    id: uid("log"),
    actorId: moderator.id,
    action: `dispute.${input.status}`,
    entityType: "cluster_dispute",
    entityId: disputeId,
    note: input.note,
    createdAt: new Date().toISOString(),
  });

  writeServerStore(store);
  return { ok: true, dispute };
}

export function mergeClustersRecord(input: {
  sourceClusterId: string;
  targetClusterId: string;
  moderatorId?: string;
  reason: string;
}) {
  const store = readServerStore();
  const moderator = store.users.find((u) => u.id === (input.moderatorId ?? store.currentUserId));
  if (!moderator || (moderator.systemRole !== "admin" && moderator.systemRole !== "moderator")) {
    return { ok: false as const, reason: "forbidden" as const };
  }
  if (input.sourceClusterId === input.targetClusterId) {
    return { ok: false as const, reason: "same_cluster" as const };
  }
  const source = store.clusters.find((c) => c.id === input.sourceClusterId);
  const target = store.clusters.find((c) => c.id === input.targetClusterId);
  if (!source || !target) return { ok: false as const, reason: "not_found" as const };

  // Preserve every original post & membership without deleting source posts
  const existingPostIds = new Set(target.memberships.map((m) => m.postId));
  for (const m of source.memberships) {
    if (!existingPostIds.has(m.postId)) {
      target.memberships.push({ ...m, approvedByUser: true });
      existingPostIds.add(m.postId);
    }
    const post = store.posts.find((p) => p.id === m.postId);
    if (post) post.clusterId = target.id;
  }
  target.updatedAt = new Date().toISOString();
  store.clusters = store.clusters.filter((c) => c.id !== source.id);

  store.auditLogs.unshift({
    id: uid("log"),
    actorId: moderator.id,
    action: "cluster.merged",
    entityType: "problem_cluster",
    entityId: target.id,
    note: `Merged ${source.id} into ${target.id}: ${input.reason}. Original posts preserved.`,
    createdAt: new Date().toISOString(),
  });
  writeServerStore(store);
  return { ok: true as const, cluster: target };
}

export function splitClusterRecord(input: {
  clusterId: string;
  postIds: string[];
  newTitle: string;
  newStatement: string;
  moderatorId?: string;
}) {
  const store = readServerStore();
  const moderator = store.users.find((u) => u.id === (input.moderatorId ?? store.currentUserId));
  if (!moderator || (moderator.systemRole !== "admin" && moderator.systemRole !== "moderator")) {
    return { ok: false as const, reason: "forbidden" as const };
  }
  const source = store.clusters.find((c) => c.id === input.clusterId);
  if (!source) return { ok: false as const, reason: "not_found" as const };

  const moveSet = new Set(input.postIds);
  const movedMemberships = source.memberships.filter((m) => moveSet.has(m.postId));
  if (movedMemberships.length === 0) {
    return { ok: false as const, reason: "no_matching_posts" as const };
  }
  source.memberships = source.memberships.filter((m) => !moveSet.has(m.postId));

  const newClusterId = uid("cl");
  const newCluster = {
    id: newClusterId,
    slug: input.newTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 48),
    title: input.newTitle,
    statement: input.newStatement,
    category: source.category,
    status: "active" as const,
    confidence: 0.8,
    aiExplanation: `Split from cluster ${source.id} after human moderator review. Original posts preserved.`,
    subproblems: [],
    memberships: movedMemberships,
    rootCauseHypotheses: [],
    affectedSegments: source.affectedSegments,
    existingWorkarounds: [],
    verifiedFacts: [`Split from ${source.title} preserving ${movedMemberships.length} original submissions.`],
    evidenceLevel: "user_reports" as const,
    tags: source.tags,
    relatedClusterIds: [source.id],
    followersCount: 0,
    isDemo: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  for (const m of movedMemberships) {
    const post = store.posts.find((p) => p.id === m.postId);
    if (post) post.clusterId = newClusterId;
  }

  store.clusters.unshift(newCluster);
  store.auditLogs.unshift({
    id: uid("log"),
    actorId: moderator.id,
    action: "cluster.split",
    entityType: "problem_cluster",
    entityId: newClusterId,
    note: `Split ${movedMemberships.length} posts from ${source.id} into ${newClusterId}.`,
    createdAt: new Date().toISOString(),
  });
  writeServerStore(store);
  return { ok: true as const, sourceCluster: source, newCluster };
}

export function listOpportunities(filters?: {
  tab?: string;
  stage?: string;
  category?: string;
  location?: string;
  evidenceLevel?: string;
}) {
  const store = readServerStore();
  let items = store.opportunities.map((o) => {
    const cluster = o.clusterId ? store.clusters.find((c) => c.id === o.clusterId) : undefined;
    const category = o.category ?? cluster?.category ?? "general";
    const evidenceLevel = o.evidenceLevel ?? cluster?.evidenceLevel ?? "user_reports";
    const linkedReportsCount = cluster?.memberships.length ?? 0;
    return { opp: o, category, evidenceLevel, linkedReportsCount, cluster };
  });

  if (filters?.stage && filters.stage !== "all") {
    items = items.filter((x) => x.opp.stage === filters.stage);
  }
  if (filters?.category && filters.category !== "all") {
    items = items.filter((x) => x.category === filters.category);
  }
  if (filters?.evidenceLevel && filters.evidenceLevel !== "all") {
    items = items.filter((x) => x.evidenceLevel === filters.evidenceLevel);
  }
  if (filters?.location && filters.location !== "all") {
    const loc = filters.location.toLowerCase();
    items = items.filter((x) => {
      const geo = `${x.opp.geographicRelevance ?? ""} ${x.opp.targetCustomers}`.toLowerCase();
      const postLocs = (x.cluster?.memberships ?? [])
        .map((m) => store.posts.find((p) => p.id === m.postId)?.location ?? "")
        .join(" ")
        .toLowerCase();
      return geo.includes(loc) || postLocs.includes(loc);
    });
  }

  if (filters?.tab === "research_underway") items = items.filter((x) => x.opp.stage === "research_underway");
  else if (filters?.tab === "demand_tested") items = items.filter((x) => x.opp.stage === "demand_tested");
  else if (filters?.tab === "commercially_tested") items = items.filter((x) => x.opp.stage === "commercially_tested");
  else if (filters?.tab === "recent") {
    items.sort((a, b) => new Date(b.opp.createdAt).getTime() - new Date(a.opp.createdAt).getTime());
  } else if (filters?.tab === "trending") {
    items.sort((a, b) => b.opp.interestedUserIds.length + b.linkedReportsCount - (a.opp.interestedUserIds.length + a.linkedReportsCount));
  }

  return items.map((x) => x.opp);
}

export function getOpportunityDetail(oppId: string) {
  const store = readServerStore();
  const opp = store.opportunities.find((o) => o.id === oppId);
  if (!opp) return null;
  const cluster = opp.clusterId ? store.clusters.find((c) => c.id === opp.clusterId) : undefined;
  const supportingPosts = cluster
    ? cluster.memberships
        .map((m) => store.posts.find((p) => p.id === m.postId))
        .filter((p): p is ProblemPost => Boolean(p))
    : [];
  const experiments = store.experiments.filter((e) => e.opportunityId === opp.id);
  const notes = store.researchNotes.filter(
    (n) => n.opportunityId === opp.id || (opp.clusterId && n.clusterId === opp.clusterId)
  );
  const owner = opp.ownerId ? store.users.find((u) => u.id === opp.ownerId) : undefined;
  const interestedFounders = opp.interestedUserIds
    .map((id) => store.users.find((u) => u.id === id))
    .filter((u): u is UserProfile => Boolean(u))
    .map((u) => sanitizePublicUser(u));

  return {
    opportunity: opp,
    owner: owner ? sanitizePublicUser(owner) : null,
    cluster: cluster ?? null,
    supportingPosts,
    experiments,
    notes,
    interestedFounders,
  };
}

export function createOpportunityRecord(input: {
  clusterId: string;
  ownerId?: string;
  title: string;
  problemSummary: string;
  targetCustomers: string;
  industry: string;
  category?: string;
  severity?: "low" | "medium" | "high" | "critical";
  frequencyEvidence?: string;
  geographicRelevance?: string;
  existingWorkarounds?: string[];
  existingAlternatives?: string[];
  potentialSolutions?: string[];
  businessModelHypotheses?: string[];
  researchStatus?: "not_started" | "in_progress" | "synthesized";
  evidenceNote?: string;
}) {
  const store = readServerStore();
  const cluster = store.clusters.find((c) => c.id === input.clusterId);
  if (!cluster) return null;

  const ownerId =
    input.ownerId && store.users.some((u) => u.id === input.ownerId)
      ? input.ownerId
      : store.currentUserId;

  const opp = {
    id: uid("opp"),
    clusterId: cluster.id,
    ownerId,
    title: input.title,
    problemSummary: input.problemSummary,
    targetCustomers: input.targetCustomers,
    industry: input.industry,
    category: input.category ?? cluster.category,
    severity: input.severity ?? "medium",
    frequencyEvidence:
      input.frequencyEvidence ||
      `Grounded in ${cluster.memberships.length} linked reports (unverified external frequency).`,
    geographicRelevance: input.geographicRelevance || "Derived from linked reports",
    existingWorkarounds: input.existingWorkarounds?.length
      ? input.existingWorkarounds
      : cluster.existingWorkarounds,
    existingAlternatives: input.existingAlternatives ?? [],
    potentialSolutions: input.potentialSolutions ?? [],
    businessModelHypotheses: input.businessModelHypotheses ?? [],
    customerPainPoints: cluster.subproblems.map((s) => s.title),
    marketHypotheses: (input.businessModelHypotheses ?? []).map((text) => ({
      text,
      kind: "ai_hypothesis" as const,
    })),
    risks: ["Willingness to pay and market size are NOT yet validated."],
    researchStatus: input.researchStatus ?? "not_started",
    evidenceLevel: cluster.evidenceLevel,
    // Always start at "discovered" — never auto-mark as validated
    stage: "discovered" as const,
    evidenceNote:
      input.evidenceNote ||
      `Created from cluster "${cluster.title}". Not yet demand-validated; no fabricated market size or revenue claims.`,
    interestedUserIds: [ownerId],
    isDemo: false,
    createdAt: new Date().toISOString(),
  };

  store.opportunities.unshift(opp);
  if (!store.workspaceOpportunityIds.includes(opp.id)) {
    store.workspaceOpportunityIds.unshift(opp.id);
  }
  store.auditLogs.unshift({
    id: uid("log"),
    actorId: ownerId,
    action: "opportunity.created",
    entityType: "opportunity",
    entityId: opp.id,
    note: `Created opportunity from cluster ${cluster.id} (stage: discovered).`,
    createdAt: new Date().toISOString(),
  });
  writeServerStore(store);
  return opp;
}

export function updateOpportunityRecord(
  oppId: string,
  input: {
    actorId?: string;
    stage?: PlatformStore["opportunities"][number]["stage"];
    researchStatus?: "not_started" | "in_progress" | "synthesized";
    toggleBookmark?: boolean;
    toggleWorkspace?: boolean;
    noteTitle?: string;
    noteContent?: string;
  }
) {
  const store = readServerStore();
  const opp = store.opportunities.find((o) => o.id === oppId);
  if (!opp) return null;
  const actorId =
    input.actorId && store.users.some((u) => u.id === input.actorId)
      ? input.actorId
      : store.currentUserId;

  if (input.stage) opp.stage = input.stage;
  if (input.researchStatus) opp.researchStatus = input.researchStatus;
  if (input.toggleBookmark) {
    const saved = store.bookmarkedOpportunityIds.includes(oppId);
    store.bookmarkedOpportunityIds = saved
      ? store.bookmarkedOpportunityIds.filter((id) => id !== oppId)
      : [...store.bookmarkedOpportunityIds, oppId];
  }
  if (input.toggleWorkspace) {
    const added = store.workspaceOpportunityIds.includes(oppId);
    store.workspaceOpportunityIds = added
      ? store.workspaceOpportunityIds.filter((id) => id !== oppId)
      : [...store.workspaceOpportunityIds, oppId];
    if (!added && !opp.interestedUserIds.includes(actorId)) {
      opp.interestedUserIds.push(actorId);
    }
  }
  if (input.noteTitle && input.noteContent) {
    store.researchNotes.unshift({
      id: uid("rn"),
      ownerId: actorId,
      clusterId: opp.clusterId,
      opportunityId: opp.id,
      title: input.noteTitle,
      content: input.noteContent,
      updatedAt: new Date().toISOString(),
    });
  }
  writeServerStore(store);
  return getOpportunityDetail(oppId);
}

export function importLegacySnapshot(payload: {
  posts: Array<{
    id: string;
    authorId: string;
    postType: ProblemPost["postType"];
    title: string;
    description: string;
    category: string;
    location?: string;
    affectedAudience?: string;
    tags: string[];
    status: ProblemPost["status"];
    clusterId?: string;
    createdAt?: string;
  }>;
  comments: Array<{
    id: string;
    postId: string;
    authorId: string;
    body: string;
    createdAt?: string;
  }>;
}) {
  const store = readServerStore();
  const existingPostIds = new Set(store.posts.map((p) => p.id));
  const existingCommentIds = new Set(store.comments.map((c) => c.id));

  let importedPosts = 0;
  let skippedPosts = 0;
  let importedComments = 0;

  for (const p of payload.posts) {
    if (existingPostIds.has(p.id)) {
      skippedPosts += 1;
      continue;
    }
    store.posts.unshift({
      ...p,
      experienceCount: 1,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      isDemo: false,
      createdAt: p.createdAt ?? new Date().toISOString(),
    });
    existingPostIds.add(p.id);
    importedPosts += 1;
  }

  for (const c of payload.comments) {
    if (existingCommentIds.has(c.id) || !existingPostIds.has(c.postId)) continue;
    store.comments.push({
      ...c,
      likesCount: 0,
      createdAt: c.createdAt ?? new Date().toISOString(),
    });
    existingCommentIds.add(c.id);
    importedComments += 1;
  }

  store.auditLogs.unshift({
    id: uid("log"),
    actorId: store.currentUserId,
    action: "migration.localstorage_import",
    entityType: "database",
    entityId: "bulk",
    note: `Imported ${importedPosts} posts (skipped ${skippedPosts}) and ${importedComments} comments.`,
    createdAt: new Date().toISOString(),
  });

  writeServerStore(store);
  return { importedPosts, skippedPosts, importedComments };
}
