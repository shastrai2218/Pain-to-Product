import type { ExternalSourceRecord } from "./external/types";
import type { ProblemPost } from "./types";

export interface UnifiedProblemStatement {
  id: string;
  statement: string;
  originalText: string;
  authorName: string;
  sourceLabel: string;
  category: string;
  href: string;
  isExternal: boolean;
  confirmations: number;
  createdAt: string;
}

export interface MergedProblemGroup {
  id: string;
  category: string;
  categoryLabel: string;
  title: string;
  wellDefinedStatement: string;
  summaryPoints: string[];
  peopleCount: number;
  totalConfirmations: number;
  items: UnifiedProblemStatement[];
}

const CATEGORY_KEYWORDS: Array<[string, string[]]> = [
  ["infrastructure", ["pothole", "road", "dust", "drain", "sewage", "streetlight", "power cut", "electricity", "bridge", "footpath", "water supply", "waterlogging"]],
  ["transportation", ["bus", "train", "metro", "traffic", "commute", "parking", "flight", "cab", "uber", "auto", "rickshaw", "visa", "airport", "travel", "delay"]],
  ["housing", ["rent", "tenant", "landlord", "deposit", "apartment", "flat", "leak", "plumber", "roof", "heater", "mold", "mould", "electrician", "wall", "pipe", "hvac", "furnace", "sink", "toilet", "kitchen", "basement", "garage", "drywall", "window", "home"]],
  ["finance", ["bank", "credit card", "credit", "loan", "tax", "invoice", "refund", "overcharge", "fee", "insurance", "billing", "salary", "mortgage", "scam", "budget", "deduct", "lease", "payment"]],
  ["employment", ["boss", "manager", "coworker", "job", "hiring", "interview", "resign", "burnout", "overtime", "hr", "remote", "workplace", "quit", "promotion", "freelancer", "work"]],
  ["healthcare", ["hospital", "doctor", "clinic", "patient", "medicine", "pharmacy", "appointment", "diagnosis", "mental health", "diet", "fiber", "nutrition", "health"]],
  ["education", ["school", "college", "student", "teacher", "exam", "degree", "tuition", "course", "university", "homework", "marks"]],
  ["agriculture", ["farm", "crop", "soil", "irrigation", "harvest", "mandi", "seed", "pest", "livestock"]],
  ["environment", ["pollution", "smoke", "waste", "garbage", "plastic", "smog", "heat", "flood", "climate", "recycling"]],
  ["consumer", ["warranty", "repair", "appliance", "delivery", "subscription", "cancel", "customer service", "support", "return", "maker", "tool"]],
  ["government", ["permit", "license", "passport", "municipal", "government", "court", "portal", "fine", "law"]],
  ["technology", ["software", "app", "bug", "crash", "slow", "login", "password", "cloud", "api", "browser", "wifi", "laptop", "phone", "marks"]],
];

export function classifyProblemCategory(text: string, fallback = "consumer"): string {
  const lower = text.toLowerCase();
  for (const [slug, words] of CATEGORY_KEYWORDS) {
    if (words.some((w) => lower.includes(w))) return slug;
  }
  return fallback;
}

const WELL_DEFINED_TEMPLATES: Record<string, (n: number) => { title: string; lead: string }> = {
  infrastructure: (n) => ({
    title: "Recurring Infrastructure & Utility Breakdowns",
    lead: `${n} people reported unresolved civic infrastructure friction affecting daily safety and access.`,
  }),
  transportation: (n) => ({
    title: "Travel, Commute & Cross-Border Friction",
    lead: `${n} people reported delays, booking/insurance confusion, or visa and transit obstacles.`,
  }),
  housing: (n) => ({
    title: "Home Maintenance, Repair & Rental Issues",
    lead: `${n} people reported recurring problems maintaining homes, resolving repairs, or navigating rentals.`,
  }),
  finance: (n) => ({
    title: "Tax, Credit, Lease & Billing Complexity",
    lead: `${n} people reported confusion or unexpected costs around taxes, credit cards, leases, or payments.`,
  }),
  employment: (n) => ({
    title: "Workplace, Freelancing & Career Friction",
    lead: `${n} people reported hurdles managing workplace processes, freelancing transitions, or job expectations.`,
  }),
  healthcare: (n) => ({
    title: "Health, Nutrition & Care Access Gaps",
    lead: `${n} people reported practical obstacles maintaining health, accessing clear guidance, or navigating care.`,
  }),
  education: (n) => ({
    title: "Education & Assessment Pain Points",
    lead: `${n} people reported friction with grading transparency, coursework, or learning workflows.`,
  }),
  agriculture: (n) => ({
    title: "Agricultural Operations & Supply-Chain Losses",
    lead: `${n} people reported farm-gate, pricing, or input challenges hurting crop outcomes.`,
  }),
  environment: (n) => ({
    title: "Waste, Pollution & Local Environment Issues",
    lead: `${n} people reported environmental and sanitation problems degrading daily living quality.`,
  }),
  consumer: (n) => ({
    title: "Everyday Consumer Product & Service Gaps",
    lead: `${n} people reported unmet needs around everyday tools, repairs, warranties, or consumer products.`,
  }),
  government: (n) => ({
    title: "Public Service & Regulatory Process Friction",
    lead: `${n} people reported slow, unclear, or rigid legal, permit, or municipal procedures.`,
  }),
  technology: (n) => ({
    title: "Software Usability & Platform Limitations",
    lead: `${n} people reported frustrating workflows, missing features, or reliability limits in digital tools.`,
  }),
};

export function buildUnifiedAndMergedProblems(
  nativePosts: ProblemPost[],
  externalRecords: ExternalSourceRecord[],
  users: { id: string; name: string }[],
  categories: { slug: string; name: string }[]
): {
  allStatements: UnifiedProblemStatement[];
  mergedGroups: MergedProblemGroup[];
  standaloneStatements: UnifiedProblemStatement[];
} {
  const allStatements: UnifiedProblemStatement[] = [];

  for (const p of nativePosts) {
    const author = users.find((u) => u.id === p.authorId)?.name ?? "Community Member";
    allStatements.push({
      id: `native-${p.id}`,
      statement: p.title.endsWith(".") ? p.title : `${p.title}.`,
      originalText: p.description,
      authorName: author,
      sourceLabel: p.location ? `Pain-to-Product · ${p.location}` : "Pain-to-Product",
      category: p.category || classifyProblemCategory(`${p.title} ${p.description}`),
      href: `/problems/${p.id}`,
      isExternal: false,
      confirmations: p.experienceCount,
      createdAt: p.createdAt,
    });
  }

  for (const r of externalRecords) {
    if (r.isDemo || !r.isProblemSignal || !r.extractedProblemStatement) continue;
    allStatements.push({
      id: `ext-${r.id}`,
      statement: r.extractedProblemStatement,
      originalText: r.rawBody,
      authorName: r.attribution.authorHandle,
      sourceLabel: r.attribution.communityName,
      category: classifyProblemCategory(
        `${r.extractedProblemStatement} ${r.attribution.communityName} ${r.rawBody}`
      ),
      href: r.attribution.originalUrl,
      isExternal: true,
      confirmations: 1,
      createdAt: r.attribution.collectedAt,
    });
  }

  // Group related reframed problem statements by inferred category
  const byCategory = new Map<string, UnifiedProblemStatement[]>();
  for (const item of allStatements) {
    const list = byCategory.get(item.category) ?? [];
    list.push(item);
    byCategory.set(item.category, list);
  }

  const mergedGroups: MergedProblemGroup[] = [];
  const standaloneStatements: UnifiedProblemStatement[] = [];

  for (const [slug, items] of byCategory.entries()) {
    const uniqueAuthors = new Set(items.map((i) => i.authorName.toLowerCase()));
    if (items.length >= 2) {
      const catLabel = categories.find((c) => c.slug === slug)?.name ?? slug;
      const tpl = (WELL_DEFINED_TEMPLATES[slug] ?? WELL_DEFINED_TEMPLATES.consumer)(
        uniqueAuthors.size
      );
      const summaryPoints = items.slice(0, 4).map((i) => i.statement.replace(/\.$/, ""));
      mergedGroups.push({
        id: `merged-${slug}`,
        category: slug,
        categoryLabel: catLabel,
        title: tpl.title,
        wellDefinedStatement: `${tpl.lead} Specifically: ${summaryPoints.slice(0, 3).join("; ")}.`,
        summaryPoints,
        peopleCount: uniqueAuthors.size,
        totalConfirmations: items.reduce((sum, i) => sum + i.confirmations, 0),
        items,
      });
    } else {
      standaloneStatements.push(...items);
    }
  }

  mergedGroups.sort((a, b) => b.items.length - a.items.length);

  return { allStatements, mergedGroups, standaloneStatements };
}
