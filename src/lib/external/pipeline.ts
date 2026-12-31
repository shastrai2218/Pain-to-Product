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

const NEWS_OR_PROMO_PATTERNS = [
  /^show hn:/i,
  /^launch hn:/i,
  /^tell hn:/i,
  /\breleased?\b.*\bv?\d+\.\d+/i,
  /\bintroducing\b/i,
  /\bannouncing\b/i,
  /\bfunding\b|\braised \$|\bseries [a-c]\b/i,
  /\bacquired by\b|\bipo\b|\blayoffs?\b/i,
  /\bpodcast\b|\bnewsletter\b|\bbook review\b/i,
  /\bwritten in (rust|go|python|c\+\+|zig|typescript)\b/i,
];

const FIRST_PERSON_PROBLEM_PATTERNS = [
  /\b(i|we|my|our)\b.*\b(problem|issue|struggl\w*|frustrat\w*|can'?t|cannot|unable|broken|stuck|hate|tired of|annoy\w*|fail\w*|lost|lose|wasting|waste|hard to|difficult|impossible|expensive|overcharg\w*|wait\w*|delay\w*|smell|pothole|dust|water|leak\w*|drain\w*|damage\w*|scam|refund|rent|deposit|landlord|commute|bus|traffic|hospital|doctor|bill|invoice|tax|job|salary|manager|boss)\b/i,
  /\b(pothole|drainage|sewage|dust on the road|waterlogging|power cut|load shedding|garbage|traffic jam|scam|hidden fee|deposit deduction|delayed refund|broken road|no water|dirty water|air pollution)\b/i,
  /\b(i wish there was|why is it so hard|sick of|fed up with|nobody fixes|no easy way to|constantly failing|takes hours to)\b/i,
];

export function isNewsOrPromo(title: string, body: string): boolean {
  const combined = `${title} ${body}`.trim();
  if (NEWS_OR_PROMO_PATTERNS.some((re) => re.test(title.trim()))) return true;
  if (title.trim().length < 18) return true;
  // Reject bare link headlines with no complaint text
  if (body.trim() === title.trim() && !FIRST_PERSON_PROBLEM_PATTERNS.some((re) => re.test(combined))) {
    return true;
  }
  return false;
}

const CATEGORY_HINTS: Array<[string, string[]]> = [
  ["infrastructure", ["pothole", "road", "dust", "drain", "sewage", "streetlight", "power cut", "electricity", "bridge", "footpath", "water supply"]],
  ["transportation", ["bus", "train", "metro", "traffic", "commute", "parking", "flight", "cab", "uber", "auto", "rickshaw", "delay"]],
  ["housing", ["rent", "tenant", "landlord", "deposit", "apartment", "flat", "leak", "plumber", "roof", "heater", "mold", "mould", "electrician", "wall", "pipe", "hvac", "furnace", "drain", "sink", "toilet", "kitchen", "basement", "garage", "drywall", "roofing", "window"]],
  ["finance", ["bank", "credit", "loan", "tax", "invoice", "refund", "overcharge", "fee", "insurance", "billing", "salary", "mortgage", "scam", "budget", "deduct", "charge", "payment"]],
  ["employment", ["boss", "manager", "coworker", "job", "hiring", "interview", "resign", "burnout", "overtime", "hr", "remote", "workplace", "quit", "promotion"]],
  ["healthcare", ["hospital", "doctor", "clinic", "patient", "medicine", "pharmacy", "appointment", "insurance", "diagnosis", "mental health"]],
  ["education", ["school", "college", "student", "teacher", "exam", "degree", "tuition", "course", "university", "homework"]],
  ["agriculture", ["farm", "crop", "soil", "irrigation", "harvest", "mandi", "seed", "pest", "livestock"]],
  ["environment", ["pollution", "smoke", "waste", "garbage", "plastic", "smog", "heat", "flood", "climate", "recycling"]],
  ["consumer", ["warranty", "repair", "appliance", "delivery", "subscription", "cancel", "customer service", "support", "return"]],
  ["government", ["permit", "license", "passport", "visa", "municipal", "government", "court", "portal", "fine"]],
  ["technology", ["software", "app", "bug", "crash", "slow", "login", "password", "cloud", "api", "browser", "wifi", "laptop", "phone"]],
];

export function inferCategory(title: string, body: string): string {
  const lower = `${title} ${body}`.toLowerCase();
  for (const [slug, words] of CATEGORY_HINTS) {
    if (words.some((w) => new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(lower))) {
      return slug;
    }
  }
  return "consumer";
}

/**
 * Reframes a raw post/comment into a concise, understandable problem statement
 * so users & founders immediately grasp the real problem being faced.
 */
export function reframeProblemStatement(title: string, body: string): string {
  const cleanTitle = title
    .replace(/^>\s*/, "")
    .replace(/^(ask hn:|question:|help:|urgent:|rant:)\s*/i, "")
    .replace(/\s+/g, " ")
    .trim();

  // If title is already a clear problem sentence (and not a quoted line), polish it
  if (
    cleanTitle.length >= 24 &&
    cleanTitle.length <= 130 &&
    !title.trim().startsWith(">") &&
    !cleanTitle.startsWith("Comment on")
  ) {
    const clean = cleanTitle.replace(/[?!.]+$/, "");
    return clean.charAt(0).toUpperCase() + clean.slice(1) + ".";
  }

  // Otherwise extract the strongest non-quoted problem sentence from the body
  const sentences = body
    .replace(/(^|\s)>[^.?!]*[.?!]?/g, " ")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25 && s.length <= 180);
  const best =
    sentences.find((s) => FIRST_PERSON_PROBLEM_PATTERNS.some((re) => re.test(s))) ??
    sentences[0] ??
    cleanTitle;
  const polished = best.replace(/[?!.]+$/, "");
  return polished.length > 140
    ? polished.slice(0, 137).trimEnd() + "…"
    : polished.charAt(0).toUpperCase() + polished.slice(1) + ".";
}

/**
 * Strict problem-signal extractor & relevance filter.
 * Rejects news, product launches, Show HN posts, casual chat, and non-problem noise.
 */
export function assessProblemRelevance(
  title: string,
  body: string,
  keywords: string[]
): { isProblemSignal: boolean; relevanceScore: number; extractedStatement: string | null } {
  if (isNewsOrPromo(title, body)) {
    return { isProblemSignal: false, relevanceScore: 0, extractedStatement: null };
  }

  const combined = `${title} ${body}`;
  const lowered = combined.toLowerCase();
  const hasFirstPersonPain = FIRST_PERSON_PROBLEM_PATTERNS.some((re) => re.test(combined));
  const indicatorHits = PROBLEM_INDICATORS.filter((w) => lowered.includes(w)).length;
  const keywordHits = keywords.filter((kw) => kw.trim() && lowered.includes(kw.trim().toLowerCase())).length;

  const rawScore = Math.min(
    1,
    (hasFirstPersonPain ? 0.45 : 0) + indicatorHits * 0.16 + keywordHits * 0.14
  );
  const isProblemSignal = (hasFirstPersonPain || indicatorHits >= 2) && rawScore >= 0.36 && combined.length >= 30;

  return {
    isProblemSignal,
    relevanceScore: Number(rawScore.toFixed(3)),
    extractedStatement: isProblemSignal ? reframeProblemStatement(title, body) : null,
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
