import type { PlatformStore } from "./types";

/**
 * Reference taxonomy categories (dropdown labels — NOT fake user data).
 */
export const CATEGORIES: PlatformStore["categories"] = [
  { slug: "infrastructure", name: "Infrastructure", description: "Drainage, roads, utilities, and civic upkeep.", color: "#4B6F52" },
  { slug: "agriculture", name: "Agriculture", description: "Irrigation, mandi pricing, cold storage, and farm inputs.", color: "#6F914F" },
  { slug: "education", name: "Education", description: "Schools, colleges, employability, and practical learning.", color: "#4F6D8A" },
  { slug: "healthcare", name: "Healthcare", description: "Clinic access, diagnostics, waiting times, and pharmacy.", color: "#3B7A6D" },
  { slug: "transportation", name: "Transportation", description: "Last-mile commute, transit reliability, and traffic.", color: "#69717B" },
  { slug: "finance", name: "Finance", description: "Small business bookkeeping, credit, GST, and payments.", color: "#7C6E3B" },
  { slug: "housing", name: "Housing", description: "Rental deposits, society maintenance, and water supply.", color: "#805C4B" },
  { slug: "environment", name: "Environment", description: "Waste segregation, water contamination, and air quality.", color: "#4D8059" },
  { slug: "consumer", name: "Consumer products", description: "Appliance repairs, warranties, refunds, and hidden fees.", color: "#6C5D7A" },
  { slug: "government", name: "Government services", description: "Portals, documentation, and grievance redressal.", color: "#55685A" },
  { slug: "technology", name: "Technology", description: "Connectivity, digital literacy, and workflow software.", color: "#4A6572" },
  { slug: "employment", name: "Employment", description: "Hiring friction, internships, and blue-collar discovery.", color: "#735F4B" },
];

export const DEMO_USERS: PlatformStore["users"] = [];

/**
 * Clean real-data baseline store — zero dummy users, posts, clusters,
 * opportunities, experiments, products, challenges, or fake metrics.
 */
export const INITIAL_STORE: PlatformStore = {
  users: [],
  currentUserId: "",
  categories: CATEGORIES,
  posts: [],
  comments: [],
  clusters: [],
  disputes: [],
  opportunities: [],
  experiments: [],
  products: [],
  betaRequests: [],
  conversations: [],
  notifications: [],
  challenges: [],
  reports: [],
  auditLogs: [],
  researchNotes: [],
  likedPostIds: [],
  experiencedPostIds: [],
  bookmarkedPostIds: [],
  bookmarkedOpportunityIds: [],
  followedUserIds: [],
  followedClusterIds: [],
  upvotedProductIds: [],
  workspaceOpportunityIds: [],
};
