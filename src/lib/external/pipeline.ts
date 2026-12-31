import crypto from "node:crypto";
import { matchProblemSubmission } from "@/lib/ai-engine";
import type { ProblemCluster, ProblemPost } from "@/lib/types";
import type { RawExternalItem } from "./adapters";
import type { ExternalSourceConfig, ExternalSourceRecord } from "./types";

const PROBLEM_INDICATORS = [
  "overflow", "overflowing", "sewage", "drain", "wastewater", "broken",
  "problem", "issue", "struggle", "unable", "cannot", "no way", "fail",
  "failed", "missing", "delay", "delayed", "scam", "deduct", "deducted",
  "deposit", "loss", "lose", "forced", "smell", "stink", "wait", "waiting",
  "overcharg", "spoil", "spoilage", "storage", "lack", "unreliable",
  "stuck", "error", "bug", "frustrat", "complaint", "ticket", "closed",
  "dispute", "help", "fix", "water", "traffic", "pothole", "doctor", "queue",
];

export function normalizeForHash(title: string, body: string): string {
  return `${title} ${body}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function computeContentHash(title: string, body: string): string {
  return crypto.createHash("sha256").update(normalizeForHash(title, body)).digest("hex").slice(0, 24);
}

/**
 * Lightweight problem-signal extractor & relevance filter.
 * Filters out scenic photos, casual chat, and non-problem noise before matching.
 */
export function assessProblemRelevance(
  title: string,
  body: string,
  keywords: string[]
): { isProblemSignal: boolean; relevanceScore: number; extractedStatement: string | null } {
  const lowered = `${title} ${body}`.toLowerCase();
  const indicatorHits = PROBLEM_INDICATORS.filter((w) => lowered.includes(w)).length;
  const keywordHits = keywords.filter((kw) => kw.trim() && lowered.includes(kw.trim().toLowerCase())).length;

  const rawScore = Math.min(1, indicatorHits * 0.22 + keywordHits * 0.25);
  const isProblemSignal = rawScore >= 0.22 && lowered.length >= 20;

  return {
    isProblemSignal,
    relevanceScore: Number(rawScore.toFixed(3)),
    extractedStatement: isProblemSignal ? title.trim() : null,
  };
}

/**
 * Runs steps 2-9 of the External Intelligence pipeline for a single raw item:
 * - Problem signal identification & irrelevant filtering
 * - Exact external ID & content-hash deduplication
 * - Semantic matching against existing Problem Clusters
 * - Uncertain match routing to `needs_review` (never auto-published)
 * - Strict attribution & non-native flags
 */
export function processExternalItem(
  item: RawExternalItem,
  source: ExternalSourceConfig,
  existingRecords: ExternalSourceRecord[],
  posts: ProblemPost[],
  clusters: ProblemCluster[]
): { record: ExternalSourceRecord; outcome: "relevant" | "filtered" | "duplicate" | "needs_review" } {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + source.retentionDays * 86400000).toISOString();
  const contentHash = computeContentHash(item.title, item.body);
  const baseId = `ext-${crypto.randomBytes(5).toString("hex")}`;

  const attribution = {
    platform: source.sourceType,
    communityName: item.communityName,
    authorHandle: item.authorHandle,
    originalUrl: item.originalUrl,
    collectedAt: now.toISOString(),
    attributionNote:
      "External public-source signal — not a native Pain-to-Product submission and not counted as an independent person if duplicated.",
  };

  // Step 1: Duplicate check (external ID OR normalized content hash)
  const existingDup = existingRecords.find(
    (r) =>
      (r.sourceId === source.id && r.externalId === item.externalId) ||
      r.contentHash === contentHash
  );

  if (existingDup) {
    return {
      outcome: "duplicate",
      record: {
        id: baseId,
        sourceId: source.id,
        sourceType: source.sourceType,
        externalId: item.externalId,
        recordKind: item.recordKind,
        rawTitle: item.title,
        rawBody: item.body,
        contentHash,
        extractedProblemStatement: null,
        processingStatus: "duplicate",
        reviewStatus: "rejected",
        isProblemSignal: false,
        relevanceScore: 0,
        duplicateOfRecordId: existingDup.id,
        countsAsIndependentPerson: false,
        isNativeSubmission: false,
        suggestedClusterId: existingDup.suggestedClusterId,
        suggestedClusterTitle: existingDup.suggestedClusterTitle,
        suggestedRelationType: existingDup.suggestedRelationType,
        similarityScore: existingDup.similarityScore,
        aiExplanation: `Duplicate detected (matches record ${existingDup.id}). Excluded from unique-person counts.`,
        reviewedBy: null,
        reviewedAt: null,
        publishedAt: null,
        expiresAt,
        isDemo: item.isDemo,
        attribution,
        ingestedAt: now.toISOString(),
      },
    };
  }

  // Step 2: Relevance & problem-signal extraction
  const relevance = assessProblemRelevance(item.title, item.body, source.keywords);
  if (!relevance.isProblemSignal) {
    return {
      outcome: "filtered",
      record: {
        id: baseId,
        sourceId: source.id,
        sourceType: source.sourceType,
        externalId: item.externalId,
        recordKind: item.recordKind,
        rawTitle: item.title,
        rawBody: item.body,
        contentHash,
        extractedProblemStatement: null,
        processingStatus: "filtered_irrelevant",
        reviewStatus: "rejected",
        isProblemSignal: false,
        relevanceScore: relevance.relevanceScore,
        duplicateOfRecordId: null,
        countsAsIndependentPerson: false,
        isNativeSubmission: false,
        suggestedClusterId: null,
        suggestedClusterTitle: null,
        suggestedRelationType: null,
        similarityScore: null,
        aiExplanation: "Filtered out as non-problem / low-signal content prior to clustering.",
        reviewedBy: null,
        reviewedAt: null,
        publishedAt: null,
        expiresAt,
        isDemo: item.isDemo,
        attribution,
        ingestedAt: now.toISOString(),
      },
    };
  }

  // Step 3: Semantic match against existing problem clusters & native reports
  const match = matchProblemSubmission(item.title, item.body, posts, clusters, 3);
  const topCluster = match.suggestedClusters[0];

  // Step 4: Route every external signal (and especially uncertain matches) through human review
  const autoThreshold = 0.78;
  const needsReview = !topCluster || topCluster.similarity < autoThreshold;

  return {
    outcome: needsReview ? "needs_review" : "relevant",
    record: {
      id: baseId,
      sourceId: source.id,
      sourceType: source.sourceType,
      externalId: item.externalId,
      recordKind: item.recordKind,
      rawTitle: item.title,
      rawBody: item.body,
      contentHash,
      extractedProblemStatement: relevance.extractedStatement,
      processingStatus: "needs_review",
      reviewStatus: "pending",
      isProblemSignal: true,
      relevanceScore: relevance.relevanceScore,
      duplicateOfRecordId: null,
      countsAsIndependentPerson: false,
      isNativeSubmission: false,
      suggestedClusterId: topCluster?.clusterId ?? null,
      suggestedClusterTitle: topCluster?.title ?? null,
      suggestedRelationType: topCluster?.relationType ?? null,
      similarityScore: topCluster?.similarity ?? null,
      aiExplanation: topCluster
        ? `${topCluster.explanation} ${needsReview ? "(Uncertain match — awaiting human review.)" : "(High match — human approval still required before publishing.)"}`
        : "No strong existing cluster match found — review to start a new external signal group or discard.",
      reviewedBy: null,
      reviewedAt: null,
      publishedAt: null,
      expiresAt,
      isDemo: item.isDemo,
      attribution,
      ingestedAt: now.toISOString(),
    },
  };
}
