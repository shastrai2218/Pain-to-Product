export type UserRole =
  | "contributor"
  | "founder"
  | "developer"
  | "researcher"
  | "organisation";

export type SystemRole = "user" | "moderator" | "admin";

export type PostType =
  | "problem"
  | "discussion"
  | "solution"
  | "founder_update"
  | "validation_request"
  | "product_announcement";

export type RelationType = "duplicate" | "related_symptom" | "shared_root_cause";

export type EvidenceKind = "verified_fact" | "user_report" | "ai_hypothesis";

export type OpportunityStage =
  | "discovered"
  | "repeated_problem"
  | "research_underway"
  | "demand_tested"
  | "commercially_tested";

export type ProductStage =
  | "concept"
  | "prototype"
  | "private_beta"
  | "public_launch";

export type ExperimentType =
  | "survey"
  | "interview"
  | "landing_page"
  | "waitlist"
  | "pricing_test"
  | "concept_test"
  | "deposit"
  | "preorder"
  | "paid_pilot";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarColor: string;
  initials: string;
  bio: string;
  location: string;
  locationPublic: boolean;
  userRole: UserRole;
  systemRole: SystemRole;
  interests: string[];
  industries: string[];
  expertise: string[];
  onboardingCompleted: boolean;
  isVerified: boolean;
  consentBetaMatching: boolean;
  consentInterviews: boolean;
  followersCount: number;
  followingCount: number;
  isDemo: boolean;
  createdAt: string;
}

export interface Category {
  slug: string;
  name: string;
  description: string;
  color: string;
}

export interface CommentItem {
  id: string;
  postId: string;
  authorId: string;
  parentId?: string;
  body: string;
  likesCount: number;
  createdAt: string;
}

export interface ProblemPost {
  id: string;
  authorId: string;
  postType: PostType;
  title: string;
  description: string;
  category: string; // category slug
  location?: string;
  affectedAudience?: string;
  visibility?: "public" | "followers" | "private";
  attachments?: { name: string; type: string; url?: string }[];
  tags: string[];
  imageUrl?: string;
  status: "open" | "investigating" | "resolved";
  clusterId?: string;
  relationType?: RelationType;
  experienceCount: number;
  likesCount: number;
  commentsCount: number;
  bookmarksCount: number;
  sharesCount: number;
  isDemo: boolean;
  createdAt: string;
}

export interface ClusterSubproblem {
  id: string;
  title: string;
  description: string;
  postIds: string[];
}

export interface RootCauseHypothesis {
  id: string;
  text: string;
  kind: EvidenceKind;
  confidence: number;
}

export interface ClusterMembership {
  postId: string;
  relationType: RelationType;
  similarityScore: number;
  confidence: number;
  explanation: string;
  approvedByUser: boolean;
  disputed?: boolean;
}

export interface ProblemCluster {
  id: string;
  slug: string;
  title: string;
  statement: string;
  category: string;
  status: "proposed" | "active" | "disputed";
  confidence: number;
  aiExplanation: string;
  subproblems: ClusterSubproblem[];
  memberships: ClusterMembership[];
  rootCauseHypotheses: RootCauseHypothesis[];
  affectedSegments: string[];
  existingWorkarounds: string[];
  verifiedFacts: string[];
  evidenceLevel: "user_reports" | "mixed" | "verified_research";
  tags: string[];
  relatedClusterIds: string[];
  followersCount: number;
  isDemo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClusterDispute {
  id: string;
  clusterId: string;
  postId?: string;
  reporterId: string;
  disputeType:
    | "unrelated_root_cause"
    | "should_split"
    | "should_merge"
    | "wrong_category"
    | "factual_correction";
  reason: string;
  status: "open" | "reviewing" | "resolved" | "dismissed";
  resolutionNote?: string;
  createdAt: string;
}

export interface Opportunity {
  id: string;
  clusterId?: string;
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
  potentialSolutions?: string[];
  businessModelHypotheses?: string[];
  researchStatus?: "not_started" | "in_progress" | "synthesized";
  evidenceLevel?: "user_reports" | "mixed" | "verified_research";
  stage: OpportunityStage;
  existingAlternatives: string[];
  customerPainPoints: string[];
  marketHypotheses: { text: string; kind: EvidenceKind }[];
  risks: string[];
  evidenceNote: string;
  interestedUserIds: string[];
  isDemo: boolean;
  createdAt: string;
}

export interface ValidationExperiment {
  id: string;
  opportunityId?: string;
  ownerId: string;
  experimentType: ExperimentType;
  name: string;
  hypothesis: string;
  targetAudience: string;
  questions: string[];
  startDate: string;
  endDate: string;
  status: "draft" | "active" | "completed" | "paused";
  metrics: {
    likes: number;
    expressionsOfInterest: number;
    waitlistSignups: number;
    completedInterviews: number;
    deposits: number;
    actualPurchases: number;
  };
  conclusion: string;
  isDemo: boolean;
}

export interface ProductLaunch {
  id: string;
  ownerId: string;
  clusterId?: string;
  opportunityId?: string;
  name: string;
  tagline: string;
  description: string;
  stage: ProductStage;
  category: string;
  logoInitials: string;
  logoColor: string;
  websiteUrl?: string;
  upvotesCount: number;
  updates: { id: string; title: string; body: string; createdAt: string }[];
  betaOpen: boolean;
  isDemo: boolean;
  createdAt: string;
}

export interface BetaTesterRequest {
  id: string;
  projectId?: string;
  senderId: string;
  recipientId: string;
  requestType: "interview" | "beta_test" | "collaboration";
  message: string;
  status: "pending" | "accepted" | "declined" | "blocked";
  createdAt: string;
}

export interface Conversation {
  id: string;
  isGroup: boolean;
  title?: string;
  participantIds: string[];
  messages: {
    id: string;
    senderId: string;
    body: string;
    createdAt: string;
  }[];
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: "cluster" | "comment" | "like" | "experience" | "invite" | "launch" | "system";
  title: string;
  body: string;
  linkUrl: string;
  isRead: boolean;
  createdAt: string;
}

export interface OrganisationChallenge {
  id: string;
  organisationName: string;
  orgType: "college" | "municipality" | "company" | "ngo" | "research_institution";
  title: string;
  description: string;
  category: string;
  visibility: "public" | "private";
  status: "open" | "reviewing" | "closed";
  submissionsCount: number;
  deadline: string;
  verified: boolean;
  isDemo: boolean;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: "post" | "cluster" | "user" | "comment";
  targetId: string;
  reason: string;
  status: "open" | "actioned" | "dismissed";
  createdAt: string;
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  note: string;
  createdAt: string;
}

export interface ResearchNote {
  id: string;
  ownerId: string;
  clusterId?: string;
  opportunityId?: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface SemanticMatchResult {
  model: string;
  similarPosts: {
    postId: string;
    title: string;
    category: string;
    similarity: number;
    relationType: RelationType;
    sharedConcepts: string[];
    explanation: string;
  }[];
  suggestedClusters: {
    clusterId: string;
    title: string;
    category: string;
    similarity: number;
    confidence: number;
    relationType: RelationType;
    sharedConcepts: string[];
    explanation: string;
  }[];
  note: string;
}

export interface PlatformStore {
  users: UserProfile[];
  currentUserId: string;
  categories: Category[];
  posts: ProblemPost[];
  comments: CommentItem[];
  clusters: ProblemCluster[];
  disputes: ClusterDispute[];
  opportunities: Opportunity[];
  experiments: ValidationExperiment[];
  products: ProductLaunch[];
  betaRequests: BetaTesterRequest[];
  conversations: Conversation[];
  notifications: NotificationItem[];
  challenges: OrganisationChallenge[];
  reports: ModerationReport[];
  auditLogs: AuditLogItem[];
  researchNotes: ResearchNote[];
  likedPostIds: string[];
  experiencedPostIds: string[];
  bookmarkedPostIds: string[];
  bookmarkedOpportunityIds: string[];
  followedUserIds: string[];
  followedClusterIds: string[];
  upvotedProductIds: string[];
  workspaceOpportunityIds: string[];
  /** Per-user deduplication tables (server-enforced in Phase 3) */
  userLikes?: Record<string, string[]>;
  userExperiences?: Record<string, string[]>;
  userBookmarks?: Record<string, string[]>;
  userFollows?: Record<string, string[]>;
}
