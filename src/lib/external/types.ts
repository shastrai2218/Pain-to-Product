export type ExternalSourceType = "reddit" | "hacker_news" | "stack_exchange" | "youtube" | "google_play" | "x";

export type ExternalProcessingStatus =
  | "fetched"
  | "filtered_irrelevant"
  | "duplicate"
  | "embedded"
  | "matched"
  | "needs_review"
  | "approved"
  | "rejected";

export type ExternalReviewStatus = "pending" | "approved" | "rejected";

export interface ExternalSourceConfig {
  id: string;
  name: string;
  sourceType: ExternalSourceType;
  baseUrl: string;
  isActive: boolean;
  isImplemented: boolean;
  requiresApprovalNote: string;
  subreddits: string[];
  keywords: string[];
  includeComments: boolean;
  scheduleCron: string;
  retentionDays: number;
  ingestionStatus: "idle" | "running" | "succeeded" | "partial" | "failed" | "paused";
  lastSyncedAt: string | null;
  policyNote: string;
}

export interface ExternalAttribution {
  platform: ExternalSourceType;
  communityName: string;
  authorHandle: string;
  originalUrl: string;
  collectedAt: string;
  attributionNote: string;
}

export interface ExternalSourceRecord {
  id: string;
  sourceId: string;
  sourceType: ExternalSourceType;
  externalId: string;
  recordKind: "post" | "comment";
  rawTitle: string;
  rawBody: string;
  contentHash: string;
  extractedProblemStatement: string | null;
  processingStatus: ExternalProcessingStatus;
  reviewStatus: ExternalReviewStatus;
  isProblemSignal: boolean;
  relevanceScore: number;
  duplicateOfRecordId: string | null;
  countsAsIndependentPerson: false; // Strictly false for external records
  isNativeSubmission: false; // Strictly false — never represent as native
  suggestedClusterId: string | null;
  suggestedClusterTitle: string | null;
  suggestedRelationType: string | null;
  similarityScore: number | null;
  aiExplanation: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  publishedAt: string | null;
  expiresAt: string;
  isDemo: boolean;
  attribution: ExternalAttribution;
  ingestedAt: string;
}

export interface IngestionJob {
  id: string;
  sourceId: string;
  sourceType: ExternalSourceType;
  triggerMode: "manual" | "scheduled";
  executionMode: "live_api" | "demo_sample";
  status: "running" | "succeeded" | "partial" | "failed";
  fetchedCount: number;
  relevantCount: number;
  filteredCount: number;
  duplicateCount: number;
  needsReviewCount: number;
  errorLog: string[];
  triggeredBy: string | null;
  startedAt: string;
  finishedAt: string | null;
}

export interface ExternalSignalClusterLink {
  id: string;
  recordId: string;
  clusterId: string;
  relationType: string;
  similarityScore: number;
  aiExplanation: string;
  countsAsUniquePerson: false;
  approvedBy: string;
  approvedAt: string;
}

export interface ExternalIntelligenceStore {
  sources: ExternalSourceConfig[];
  records: ExternalSourceRecord[];
  jobs: IngestionJob[];
  clusterLinks: ExternalSignalClusterLink[];
}
