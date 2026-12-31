import fs from "node:fs";
import path from "node:path";
import { readServerStore, writeServerStore } from "@/lib/db/server-store";
import { uid } from "@/lib/utils";
import { getExternalAdapter } from "@/lib/external/adapters";
import { processExternalItem } from "@/lib/external/pipeline";
import type {
  ExternalIntelligenceStore,
  ExternalSourceConfig,
  IngestionJob,
} from "@/lib/external/types";

const DB_DIR = path.join(process.cwd(), ".data");
const EXT_DB_FILE = path.join(DB_DIR, "external-intelligence.db.json");

function ensureDir() {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
}

function buildInitialExternalStore(): ExternalIntelligenceStore {
  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 3600_000).toISOString();
  const sources: ExternalSourceConfig[] = [
    {
      id: "src-reddit-main",
      name: "Reddit Public Discussions (Official API)",
      sourceType: "reddit",
      baseUrl: "https://oauth.reddit.com",
      isActive: true,
      isImplemented: true,
      requiresApprovalNote: "Requires REDDIT_CLIENT_ID & REDDIT_CLIENT_SECRET for live OAuth ingestion; uses clearly labelled sample payloads otherwise.",
      subreddits: ["pune", "bangalore", "india"],
      keywords: ["drainage", "sewage", "deposit", "mandi", "cold storage", "water"],
      includeComments: true,
      scheduleCron: "0 */6 * * *",
      retentionDays: 30,
      ingestionStatus: "succeeded",
      lastSyncedAt: oneHourAgo,
      policyNote: "Authorised Reddit OAuth API only. Preserves original URL, subreddit, and handle. Never counted as native submissions.",
    },
    {
      id: "src-hn-live",
      name: "People's Real Problems (HN Comments — No News)",
      sourceType: "hacker_news",
      baseUrl: "https://hn.algolia.com/api/v1",
      isActive: true,
      isImplemented: true,
      requiresApprovalNote: "Live public API — fetches first-person frustrations & wishes only (filters out news & Show HN).",
      subreddits: [],
      keywords: ["frustrated", "wish there was", "problem", "tired of"],
      includeComments: true,
      scheduleCron: "0 */6 * * *",
      retentionDays: 30,
      ingestionStatus: "idle",
      lastSyncedAt: null,
      policyNote: "Official HN Algolia search API (comments only). Preserves author & original URL.",
    },
    {
      id: "src-se-live",
      name: "Real-World Problems (Stack Exchange — Live)",
      sourceType: "stack_exchange",
      baseUrl: "https://api.stackexchange.com/2.3",
      isActive: true,
      isImplemented: true,
      requiresApprovalNote: "Live public API — NO API key required. Real home, workplace, finance & travel problems.",
      subreddits: [],
      keywords: ["problem", "broken", "issue", "help", "fix"],
      includeComments: false,
      scheduleCron: "0 */6 * * *",
      retentionDays: 30,
      ingestionStatus: "idle",
      lastSyncedAt: null,
      policyNote: "Official Stack Exchange v2.3 API. Preserves author display name & original link.",
    },
    {
      id: "src-youtube-stub",
      name: "YouTube Data API (Adapter Ready)",
      sourceType: "youtube",
      baseUrl: "https://www.googleapis.com/youtube/v3",
      isActive: false,
      isImplemented: false,
      requiresApprovalNote: "Future phase adapter. Requires YOUTUBE_API_KEY and quota compliance.",
      subreddits: [],
      keywords: [],
      includeComments: true,
      scheduleCron: "0 0 * * *",
      retentionDays: 30,
      ingestionStatus: "paused",
      lastSyncedAt: null,
      policyNote: "Stub adapter prepared for authorised comment & transcript extraction.",
    },
    {
      id: "src-gplay-stub",
      name: "Google Play Reviews (Adapter Ready)",
      sourceType: "google_play",
      baseUrl: "https://androidpublisher.googleapis.com",
      isActive: false,
      isImplemented: false,
      requiresApprovalNote: "Future phase adapter. Authorised publisher API access only.",
      subreddits: [],
      keywords: [],
      includeComments: false,
      scheduleCron: "0 2 * * *",
      retentionDays: 60,
      ingestionStatus: "paused",
      lastSyncedAt: null,
      policyNote: "Stub adapter prepared for first-party or authorised app review monitoring.",
    },
    {
      id: "src-x-stub",
      name: "X API (Adapter Ready)",
      sourceType: "x",
      baseUrl: "https://api.x.com/2",
      isActive: false,
      isImplemented: false,
      requiresApprovalNote: "Future phase adapter. Subject to current X API tier & access restrictions.",
      subreddits: [],
      keywords: [],
      includeComments: false,
      scheduleCron: "0 */12 * * *",
      retentionDays: 14,
      ingestionStatus: "paused",
      lastSyncedAt: null,
      policyNote: "No indiscriminate scraping permitted. Authorised tier access required.",
    },
  ];

  // Start cleanly with zero dummy external records (only real authorised API fetches populate this store)
  return {
    sources,
    records: [],
    jobs: [],
    clusterLinks: [],
  };
}

export function readExternalStore(): ExternalIntelligenceStore {
  ensureDir();
  if (!fs.existsSync(EXT_DB_FILE)) {
    const initial = buildInitialExternalStore();
    writeExternalStore(initial);
    return initial;
  }
  const raw = fs.readFileSync(EXT_DB_FILE, "utf-8");
  return JSON.parse(raw) as ExternalIntelligenceStore;
}

export function writeExternalStore(data: ExternalIntelligenceStore): void {
  ensureDir();
  const tmp = `${EXT_DB_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf-8");
  fs.renameSync(tmp, EXT_DB_FILE);
}

export function getExternalOverview(filters?: {
  sourceType?: string;
  reviewStatus?: string;
  processingStatus?: string;
}) {
  const ext = readExternalStore();
  const filteredRecords = ext.records.filter((r) => {
    if (filters?.sourceType && filters.sourceType !== "all" && r.sourceType !== filters.sourceType) {
      return false;
    }
    if (filters?.reviewStatus && filters.reviewStatus !== "all" && r.reviewStatus !== filters.reviewStatus) {
      return false;
    }
    if (
      filters?.processingStatus &&
      filters.processingStatus !== "all" &&
      r.processingStatus !== filters.processingStatus
    ) {
      return false;
    }
    return true;
  });

  return {
    sources: ext.sources,
    jobs: ext.jobs.slice(0, 15),
    records: filteredRecords,
    clusterLinks: ext.clusterLinks,
    stats: {
      totalRecords: ext.records.length,
      pendingReview: ext.records.filter((r) => r.reviewStatus === "pending" && r.isProblemSignal).length,
      approved: ext.records.filter((r) => r.reviewStatus === "approved").length,
      duplicatesCaught: ext.records.filter((r) => r.processingStatus === "duplicate").length,
      filteredIrrelevant: ext.records.filter((r) => r.processingStatus === "filtered_irrelevant").length,
    },
    liveCredentialsConfigured: {
      reddit: Boolean(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET),
      hackerNews: true,
      stackExchange: true,
      youtube: Boolean(process.env.YOUTUBE_API_KEY),
      googlePlay: false,
      x: Boolean(process.env.X_BEARER_TOKEN),
    },
  };
}

export function updateExternalSourceConfig(input: {
  sourceId: string;
  subreddits?: string[];
  keywords?: string[];
  includeComments?: boolean;
  retentionDays?: number;
  scheduleCron?: string;
  isActive?: boolean;
}) {
  const ext = readExternalStore();
  const source = ext.sources.find((s) => s.id === input.sourceId);
  if (!source) return null;

  if (input.subreddits) source.subreddits = input.subreddits.map((s) => s.replace(/^r\//, "").trim()).filter(Boolean);
  if (input.keywords) source.keywords = input.keywords.map((k) => k.trim()).filter(Boolean);
  if (typeof input.includeComments === "boolean") source.includeComments = input.includeComments;
  if (typeof input.retentionDays === "number") source.retentionDays = Math.max(1, Math.min(365, input.retentionDays));
  if (input.scheduleCron) source.scheduleCron = input.scheduleCron;
  if (typeof input.isActive === "boolean") source.isActive = input.isActive;

  writeExternalStore(ext);
  return source;
}

export async function runIngestionJob(input: {
  sourceId: string;
  triggerMode?: "manual" | "scheduled";
  triggeredBy?: string;
}) {
  const ext = readExternalStore();
  const mainStore = readServerStore();
  const source = ext.sources.find((s) => s.id === input.sourceId);
  if (!source) return { ok: false as const, reason: "not_found" as const };
  if (!source.isImplemented) return { ok: false as const, reason: "not_implemented" as const };

  const adapter = getExternalAdapter(source.sourceType);
  const startedAt = new Date().toISOString();
  source.ingestionStatus = "running";
  writeExternalStore(ext);

  const fetchResult = await adapter.fetchPermittedSignals(source);
  const job: IngestionJob = {
    id: uid("job"),
    sourceId: source.id,
    sourceType: source.sourceType,
    triggerMode: input.triggerMode ?? "manual",
    executionMode: fetchResult.executionMode,
    status: fetchResult.errors.length > 0 && fetchResult.items.length === 0 ? "failed" : fetchResult.errors.length > 0 ? "partial" : "succeeded",
    fetchedCount: fetchResult.items.length,
    relevantCount: 0,
    filteredCount: 0,
    duplicateCount: 0,
    needsReviewCount: 0,
    errorLog: [...fetchResult.errors, ...fetchResult.warnings],
    triggeredBy: input.triggeredBy ?? null,
    startedAt,
    finishedAt: null,
  };

  for (const item of fetchResult.items) {
    const { record, outcome } = processExternalItem(
      item,
      source,
      ext.records,
      mainStore.posts,
      mainStore.clusters
    );
    ext.records.unshift(record);
    if (outcome === "duplicate") job.duplicateCount += 1;
    else if (outcome === "filtered") job.filteredCount += 1;
    else if (outcome === "needs_review") {
      job.relevantCount += 1;
      job.needsReviewCount += 1;
    } else {
      job.relevantCount += 1;
    }
  }

  job.finishedAt = new Date().toISOString();
  source.ingestionStatus = job.status;
  source.lastSyncedAt = job.finishedAt;
  ext.jobs.unshift(job);
  writeExternalStore(ext);

  mainStore.auditLogs.unshift({
    id: uid("log"),
    actorId: input.triggeredBy ?? mainStore.currentUserId,
    action: "external.ingestion_completed",
    entityType: "external_source",
    entityId: source.id,
    note: `${job.executionMode}: fetched ${job.fetchedCount}, relevant ${job.relevantCount}, dup ${job.duplicateCount}, filtered ${job.filteredCount}.`,
    createdAt: job.finishedAt,
  });
  writeServerStore(mainStore);

  return { ok: true as const, job, source };
}

export function reviewExternalRecord(
  recordId: string,
  input: {
    reviewerId?: string;
    decision: "approve" | "reject" | "delete";
    clusterId?: string;
    note?: string;
  }
) {
  const mainStore = readServerStore();
  const reviewer = mainStore.users.find((u) => u.id === (input.reviewerId ?? mainStore.currentUserId));
  if (!reviewer || (reviewer.systemRole !== "admin" && reviewer.systemRole !== "moderator")) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  const ext = readExternalStore();
  const idx = ext.records.findIndex((r) => r.id === recordId);
  if (idx === -1) return { ok: false as const, reason: "not_found" as const };

  const record = ext.records[idx];
  const now = new Date().toISOString();

  if (input.decision === "delete") {
    ext.records.splice(idx, 1);
    ext.clusterLinks = ext.clusterLinks.filter((l) => l.recordId !== recordId);
    writeExternalStore(ext);
    mainStore.auditLogs.unshift({
      id: uid("log"),
      actorId: reviewer.id,
      action: "external.record_deleted",
      entityType: "external_source_record",
      entityId: recordId,
      note: input.note ?? "Deleted per retention/moderation policy.",
      createdAt: now,
    });
    writeServerStore(mainStore);
    return { ok: true as const, deleted: true, recordId };
  }

  record.reviewedBy = reviewer.id;
  record.reviewedAt = now;

  if (input.decision === "reject") {
    record.reviewStatus = "rejected";
    record.processingStatus = "rejected";
    ext.clusterLinks = ext.clusterLinks.filter((l) => l.recordId !== recordId);
  } else {
    record.reviewStatus = "approved";
    record.processingStatus = "approved";
    record.publishedAt = now;

    const targetClusterId = input.clusterId ?? record.suggestedClusterId;
    if (targetClusterId) {
      const targetCluster = mainStore.clusters.find((c) => c.id === targetClusterId);
      if (targetCluster) {
        record.suggestedClusterId = targetCluster.id;
        record.suggestedClusterTitle = targetCluster.title;
        ext.clusterLinks = ext.clusterLinks.filter(
          (l) => !(l.recordId === record.id && l.clusterId === targetCluster.id)
        );
        ext.clusterLinks.push({
          id: uid("extlink"),
          recordId: record.id,
          clusterId: targetCluster.id,
          relationType: record.suggestedRelationType ?? "related_symptom",
          similarityScore: record.similarityScore ?? 0.5,
          aiExplanation: record.aiExplanation,
          countsAsUniquePerson: false,
          approvedBy: reviewer.id,
          approvedAt: now,
        });
      }
    }
  }

  writeExternalStore(ext);
  mainStore.auditLogs.unshift({
    id: uid("log"),
    actorId: reviewer.id,
    action: `external.record_${input.decision}d`,
    entityType: "external_source_record",
    entityId: recordId,
    note: input.note ?? `${input.decision} external signal from ${record.attribution.communityName}. Original URL preserved.`,
    createdAt: now,
  });
  writeServerStore(mainStore);

  return { ok: true as const, deleted: false, record };
}

export function purgeExpiredExternalRecords(moderatorId?: string) {
  const mainStore = readServerStore();
  const moderator = mainStore.users.find((u) => u.id === (moderatorId ?? mainStore.currentUserId));
  if (!moderator || (moderator.systemRole !== "admin" && moderator.systemRole !== "moderator")) {
    return { ok: false as const, reason: "forbidden" as const };
  }

  const ext = readExternalStore();
  const now = Date.now();
  const before = ext.records.length;
  const expiredIds = new Set(
    ext.records.filter((r) => new Date(r.expiresAt).getTime() <= now).map((r) => r.id)
  );
  ext.records = ext.records.filter((r) => !expiredIds.has(r.id));
  ext.clusterLinks = ext.clusterLinks.filter((l) => !expiredIds.has(l.recordId));
  writeExternalStore(ext);

  const purgedCount = before - ext.records.length;
  mainStore.auditLogs.unshift({
    id: uid("log"),
    actorId: moderator.id,
    action: "external.retention_purge",
    entityType: "external_source_record",
    entityId: "bulk",
    note: `Purged ${purgedCount} expired external records.`,
    createdAt: new Date().toISOString(),
  });
  writeServerStore(mainStore);

  return { ok: true as const, purgedCount, remaining: ext.records.length };
}
