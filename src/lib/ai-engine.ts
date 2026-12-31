import type {
  ProblemCluster,
  ProblemPost,
  RelationType,
  SemanticMatchResult,
} from "./types";

const CONCEPT_GROUPS: Record<string, string[]> = {
  sewage: [
    "drain", "drainage", "sewage", "sewer", "wastewater", "dirty water",
    "untreated", "gutter", "overflow", "open drain", "sanitation", "stink",
    "smell", "sludge", "manhole", "river", "contamination", "nullah", "waste water",
  ],
  agriculture: [
    "farm", "farmer", "farmers", "crop", "irrigation", "mandi", "soil",
    "fertilizer", "pest", "harvest", "seed", "drought", "monsoon", "cold storage",
    "spoilage", "maharashtra", "price", "middlemen", "yield", "onion", "nashik",
    "vidarbha", "cotton", "grape", "produce",
  ],
  education: [
    "school", "college", "student", "students", "teacher", "exam", "tuition",
    "syllabus", "curriculum", "degree", "placement", "skill", "classroom",
    "dropout", "scholarship", "university", "rural school", "attendance", "coding",
  ],
  healthcare: [
    "hospital", "doctor", "clinic", "medicine", "appointment", "wait",
    "ambulance", "pharmacy", "diagnosis", "health", "patient", "insurance",
    "mental health", "opd", "rural clinic", "diagnostic", "billing", "phc",
  ],
  transport: [
    "bus", "metro", "train", "traffic", "commute", "auto", "rickshaw",
    "parking", "pothole", "road", "last mile", "public transport", "delay",
    "route", "timetable", "fare", "surge", "bengaluru", "pune", "mumbai",
  ],
  smb: [
    "shop", "kirana", "small business", "inventory", "invoice", "gst",
    "payment", "credit", "udhaar", "supplier", "staff", "bookkeeping",
    "accounting", "delivery", "stockout", "cash flow", "msme", "vendor", "retail",
  ],
  housing: [
    "rent", "tenant", "landlord", "deposit", "broker", "flat", "apartment",
    "maintenance", "society", "water supply", "drinking water", "reliable water",
    "tanker", "dry tap", "electricity", "lease", "pg",
    "hostel", "housing", "repair", "security deposit",
  ],
  consumer: [
    "refund", "warranty", "service", "scam", "support", "repair",
    "subscription", "cancel", "hidden fee", "counterfeit", "delivery",
    "return", "customer care", "appliance", "technician", "spare part",
  ],
  environment: [
    "plastic", "garbage", "waste", "pollution", "air quality", "river",
    "landfill", "segregation", "dumping", "water", "smog", "trees", "heat",
  ],
  government: [
    "municipal", "government", "ration", "aadhaar", "certificate", "portal",
    "permit", "license", "panchayat", "complaint", "office", "paperwork", "bmc",
  ],
};

const STOP_WORDS = new Set([
  "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "our", "your", "their", "they", "them",
  "about", "into", "near", "very", "too", "can", "will", "just", "been", "being",
  "there", "here", "what", "when", "where", "which", "who", "how", "more", "some",
  "also", "most", "many", "much", "every", "faces", "faced", "major", "problem",
  "problems", "issue", "issues", "people", "outside", "properly", "full", "does",
]);

export function embedText(text: string): Map<string, number> {
  const lowered = text.toLowerCase();
  const tokens = lowered
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOP_WORDS.has(t));

  const counts = new Map<string, number>();
  const bump = (k: string, amount: number) => counts.set(k, (counts.get(k) ?? 0) + amount);

  for (const tok of tokens) {
    bump(`tok:${tok}`, 1);
    if (tok.length >= 5) {
      bump(`stem:${tok.slice(0, 5)}`, 0.55);
    }
  }

  for (const [concept, keywords] of Object.entries(CONCEPT_GROUPS)) {
    let hits = 0;
    for (const kw of keywords) {
      if (lowered.includes(kw)) hits += 1;
    }
    if (hits > 0) {
      bump(`concept:${concept}`, 2.1 * (1 + Math.log1p(hits)));
    }
  }

  let normSq = 0;
  for (const val of counts.values()) normSq += val * val;
  const norm = Math.sqrt(normSq) || 1;
  for (const [k, v] of counts.entries()) counts.set(k, v / norm);
  return counts;
}

export function cosineSimilarity(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0;
  const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
  for (const [k, v] of smaller.entries()) {
    const other = larger.get(k);
    if (other !== undefined) dot += v * other;
  }
  return Math.max(0, Math.min(1, dot));
}

function getSharedConcepts(a: Map<string, number>, b: Map<string, number>): string[] {
  const concepts: string[] = [];
  const terms: string[] = [];
  for (const k of a.keys()) {
    if (!b.has(k)) continue;
    if (k.startsWith("concept:")) concepts.push(k.slice(8));
    else if (k.startsWith("tok:")) terms.push(k.slice(4));
  }
  return Array.from(new Set([...concepts, ...terms.slice(0, 4)])).slice(0, 6);
}

function classifyRelation(similarity: number): RelationType {
  if (similarity >= 0.72) return "duplicate";
  if (similarity >= 0.48) return "shared_root_cause";
  return "related_symptom";
}

function explainMatch(relation: RelationType, shared: string[], similarity: number): string {
  const pct = Math.round(similarity * 100);
  const topics = shared.length > 0 ? shared.slice(0, 4).join(", ") : "overlapping phrasing";
  if (relation === "duplicate") {
    return `High semantic overlap (${pct}%) around ${topics}. Likely describes the same underlying problem.`;
  }
  if (relation === "shared_root_cause") {
    return `Strong conceptual overlap (${pct}%) around ${topics}. Suggests a possible shared root cause — verify before merging.`;
  }
  return `Related symptom (${pct}% similarity) connected via ${topics}. May be a subproblem rather than an identical cause.`;
}

export function matchProblemSubmission(
  title: string,
  description: string,
  posts: ProblemPost[],
  clusters: ProblemCluster[],
  topK = 5
): SemanticMatchResult {
  const queryVec = embedText(`${title} ${description}`);

  const similarPosts = posts
    .map((post) => {
      const vec = embedText(`${post.title} ${post.description} ${post.tags.join(" ")} ${post.location ?? ""}`);
      const sim = cosineSimilarity(queryVec, vec);
      const relationType = classifyRelation(sim);
      const sharedConcepts = getSharedConcepts(queryVec, vec);
      return {
        postId: post.id,
        title: post.title,
        category: post.category,
        similarity: Number(sim.toFixed(3)),
        relationType,
        sharedConcepts,
        explanation: explainMatch(relationType, sharedConcepts, sim),
      };
    })
    .filter((m) => m.similarity >= 0.22)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK);

  const suggestedClusters = clusters
    .map((cluster) => {
      const vec = embedText(
        `${cluster.title} ${cluster.statement} ${cluster.tags.join(" ")} ${cluster.subproblems
          .map((s) => `${s.title} ${s.description}`)
          .join(" ")}`
      );
      const sim = cosineSimilarity(queryVec, vec);
      const relationType = classifyRelation(sim);
      const sharedConcepts = getSharedConcepts(queryVec, vec);
      return {
        clusterId: cluster.id,
        title: cluster.title,
        category: cluster.category,
        similarity: Number(sim.toFixed(3)),
        confidence: Number(Math.min(0.95, sim * 1.15).toFixed(3)),
        relationType,
        sharedConcepts,
        explanation: explainMatch(relationType, sharedConcepts, sim),
      };
    })
    .filter((c) => c.similarity >= 0.18)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);

  return {
    model: "local-semantic-v1 (provider-abstracted)",
    similarPosts,
    suggestedClusters,
    note: "Similarity does not prove identical root causes. Original posts are never silently merged or deleted.",
  };
}

export function semanticSearch(
  query: string,
  posts: ProblemPost[],
  clusters: ProblemCluster[]
): { posts: ProblemPost[]; clusters: ProblemCluster[]; scores: Record<string, number> } {
  const q = query.trim();
  if (!q) return { posts, clusters, scores: {} };
  const qVec = embedText(q);
  const qLower = q.toLowerCase();
  const scores: Record<string, number> = {};

  const scoredPosts = posts
    .map((p) => {
      const blob = `${p.title} ${p.description} ${p.location ?? ""} ${p.category} ${p.tags.join(" ")} ${p.affectedAudience ?? ""}`;
      const sem = cosineSimilarity(qVec, embedText(blob));
      const kwBonus = blob.toLowerCase().includes(qLower) ? 0.35 : 0;
      const total = Math.min(1, sem + kwBonus);
      scores[p.id] = total;
      return { p, total };
    })
    .filter((item) => item.total >= 0.16)
    .sort((a, b) => b.total - a.total)
    .map((item) => item.p);

  const scoredClusters = clusters
    .map((c) => {
      const blob = `${c.title} ${c.statement} ${c.category} ${c.tags.join(" ")} ${c.subproblems
        .map((s) => s.title)
        .join(" ")}`;
      const sem = cosineSimilarity(qVec, embedText(blob));
      const kwBonus = blob.toLowerCase().includes(qLower) ? 0.35 : 0;
      const total = Math.min(1, sem + kwBonus);
      scores[c.id] = total;
      return { c, total };
    })
    .filter((item) => item.total >= 0.16)
    .sort((a, b) => b.total - a.total)
    .map((item) => item.c);

  return { posts: scoredPosts, clusters: scoredClusters, scores };
}
