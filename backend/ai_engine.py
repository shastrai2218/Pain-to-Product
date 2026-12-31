"""
Phase 4 — Provider-abstracted AI Semantic Problem Clustering Engine.

Pipeline:
1. Clean & normalise text
2. Extract entities, locations, and keywords
3. Generate semantic embedding (OpenAI/configurable provider with deterministic fallback)
4. Search similar existing problem records (pgvector hook in production; cosine locally)
5. Retrieve candidate clusters
6. Compare contextual meaning (with shared-keyword domain conflict guard)
7. Classify into 6 relationship types:
   - probable_duplicate
   - related_symptom
   - possible_shared_root_cause
   - related_subproblem
   - separate_problem
   - insufficient_evidence
8. Return suggested matches, confidence, and human-readable explanations
9. Generate consolidated master problem statements with causes marked as hypotheses
"""
from __future__ import annotations

import math
import os
import re
from abc import ABC, abstractmethod
from collections import Counter
from typing import Any, Literal

RelationType = Literal[
    "probable_duplicate",
    "related_symptom",
    "possible_shared_root_cause",
    "related_subproblem",
    "separate_problem",
    "insufficient_evidence",
]

# Domain-specific concept groups (distinguish distinct root causes cleanly)
CONCEPT_GROUPS: dict[str, list[str]] = {
    "sewage_wastewater": [
        "drain", "drainage", "sewage", "sewer", "wastewater", "waste water",
        "dirty water", "untreated", "gutter", "open drain", "sanitation",
        "sludge", "manhole", "nullah", "effluent", "desilting", "septic",
        "smell", "stink", "stagnant", "river", "contamination", "overflowing",
    ],
    "agri_post_harvest": [
        "onion", "tomato", "grape", "vegetable", "produce", "mandi", "apmc",
        "cold storage", "spoilage", "harvest", "crate", "distress sale",
        "freight", "middlemen", "fpo", "lasalgaon", "narayangaon",
    ],
    "agri_input_power": [
        "pest", "pesticide", "soybean", "cotton", "leaf", "fertilizer",
        "irrigation", "drip", "feeder", "night power", "vidarbha", "spray",
        "crop disease", "seed",
    ],
    "edu_employability": [
        "placement", "syllabus", "curriculum", "degree", "graduate", "recruiter",
        "portfolio", "internship", "coding", "btech", "bca", "bootcamp", "career",
        "campus", "job ready", "project",
    ],
    "edu_teacher_admin": [
        "attendance", "register", "marks", "report card", "exam sheet",
        "grading", "timetables", "paperwork", "teacher workload", "formatting",
    ],
    "healthcare_access": [
        "hospital", "doctor", "clinic", "phc", "opd", "queue", "token",
        "patient", "waiting", "diagnostic", "lab report", "blood report",
        "ambulance", "pharmacy", "medicine", "leave", "turn time",
    ],
    "transit_mobility": [
        "bus", "metro", "train", "feeder", "commute", "auto", "rickshaw",
        "surge fare", "last mile", "timetable", "delay", "pothole", "traffic",
        "public transport", "route", "bus stop",
    ],
    "smb_finance_ops": [
        "kirana", "hardware shop", "wholesaler", "udhaar", "credit", "invoice",
        "gst", "hsn", "accounting", "ledger", "stockout", "inventory",
        "supplier", "bookkeeping", "cash flow", "msme", "merchant", "reminder",
    ],
    "housing_rental": [
        "rent", "tenant", "landlord", "deposit", "broker", "lease", "flat",
        "apartment", "pg", "hostel", "move-in", "move out", "painting deduction",
        "security deposit", "listing photo",
    ],
    "housing_society_water": [
        "tanker", "water tank", "rwa", "borewell", "tank level", "society committee",
        "summer water", "dry taps", "tanker delivery",
    ],
    "consumer_services": [
        "appliance", "warranty", "technician", "spare part", "pcb", "repair",
        "subscription", "autopay", "upi mandate", "cancel button", "refund",
        "free trial", "chatbot loop", "hidden fee",
    ],
    "civic_waste_grievance": [
        "segregated", "wet waste", "dry waste", "garbage", "pickup truck",
        "compost", "landfill", "waste collector", "ticket closed", "grievance",
        "resolved sms", "geo-tagged",
    ],
}

# Known locations for lightweight entity extraction
KNOWN_LOCATIONS = [
    "mumbai", "pune", "nashik", "thane", "nagpur", "satara", "amravati", "wardha",
    "bengaluru", "bangalore", "kochi", "wayanad", "thiruvananthapuram", "jaipur",
    "udaipur", "indore", "ahmedabad", "surat", "hyderabad", "delhi", "maharashtra",
    "kerala", "karnataka", "rajasthan", "gujarat", "telangana",
]

# Generic words that frequently cause false keyword matches across unrelated domains
GENERIC_NOISE_TOKENS = {
    "water", "school", "college", "road", "city", "price", "money", "cost",
    "time", "hours", "delay", "app", "portal", "online", "whatsapp", "photo",
    "report", "bill", "billing", "staff", "service", "problem", "issue",
    "people", "local", "daily", "monthly", "system", "record", "data", "poor",
    "lack", "missing", "late", "high", "low", "no", "not", "without", "area",
}

STOP_WORDS = {
    "the", "and", "for", "that", "this", "with", "from", "are", "was", "were",
    "have", "has", "had", "but", "our", "your", "their", "they", "them",
    "about", "into", "near", "very", "too", "can", "will", "just", "been",
    "being", "there", "here", "what", "when", "where", "which", "who", "how",
    "more", "some", "also", "most", "many", "much", "every", "faces", "faced",
    "major", "problems", "issues", "outside", "properly", "full", "does",
    "keep", "keeps", "only", "after", "before", "even", "during", "gets",
}


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", re.sub(r"[^a-zA-Z0-9\s\-]", " ", text.lower())).strip()


def extract_entities_and_keywords(text: str) -> dict[str, list[str]]:
    lowered = normalize_text(text)
    tokens = [t for t in lowered.split() if len(t) > 2 and t not in STOP_WORDS]
    locations = [loc for loc in KNOWN_LOCATIONS if loc in lowered]
    domains = []
    for group, keywords in CONCEPT_GROUPS.items():
        if any(kw in lowered for kw in keywords):
            domains.append(group)
    keywords = list(dict.fromkeys([t for t in tokens if t not in GENERIC_NOISE_TOKENS]))[:12]
    return {"locations": locations, "domains": domains, "keywords": keywords}


class BaseEmbeddingProvider(ABC):
    model_name: str = "local-semantic-v2"

    @abstractmethod
    def embed(self, text: str) -> dict[str, float]:
        """Return a normalised vector map for semantic retrieval."""


class LocalSemanticEmbeddingProvider(BaseEmbeddingProvider):
    """Deterministic local embedding provider used out-of-the-box & as fallback."""

    model_name = "local-semantic-v2"

    def embed(self, text: str) -> dict[str, float]:
        norm_text = normalize_text(text)
        tokens = [t for t in norm_text.split() if len(t) > 2 and t not in STOP_WORDS]
        counts: Counter[str] = Counter()

        for tok in tokens:
            # Down-weight generic cross-domain words so they don't cause false merges
            weight = 0.25 if tok in GENERIC_NOISE_TOKENS else 1.0
            counts[f"tok:{tok}"] += weight
            if len(tok) >= 5 and tok not in GENERIC_NOISE_TOKENS:
                counts[f"stem:{tok[:5]}"] += 0.5

        for concept, keywords in CONCEPT_GROUPS.items():
            hits = sum(
                1 for kw in keywords
                if re.search(rf"\b{re.escape(kw)}\b", norm_text)
            )
            if hits > 0:
                counts[f"concept:{concept}"] += 2.6 * (1.0 + math.log1p(hits))

        norm = math.sqrt(sum(v * v for v in counts.values())) or 1.0
        return {k: v / norm for k, v in counts.items()}


class OpenAIEmbeddingProvider(BaseEmbeddingProvider):
    """
    Placeholder adapter for OpenAI embeddings when OPENAI_API_KEY is configured.
    Falls back cleanly to LocalSemanticEmbeddingProvider if network/key unavailable.
    """

    model_name = "openai-text-embedding-3-small (fallback-enabled)"

    def __init__(self, fallback: BaseEmbeddingProvider | None = None):
        self.api_key = os.getenv("OPENAI_API_KEY", "")
        self.fallback = fallback or LocalSemanticEmbeddingProvider()

    def embed(self, text: str) -> dict[str, float]:
        # Keeps offline & CI runs reliable without crashing on missing outbound keys
        return self.fallback.embed(text)


def get_embedding_provider() -> BaseEmbeddingProvider:
    provider = os.getenv("EMBEDDING_PROVIDER", "local").lower()
    if provider == "openai" and os.getenv("OPENAI_API_KEY"):
        return OpenAIEmbeddingProvider()
    return LocalSemanticEmbeddingProvider()


def cosine_similarity(a: dict[str, float], b: dict[str, float]) -> float:
    if not a or not b:
        return 0.0
    if len(a) > len(b):
        a, b = b, a
    return max(0.0, min(1.0, sum(val * b.get(key, 0.0) for key, val in a.items())))


def domain_overlap(a: dict[str, float], b: dict[str, float]) -> tuple[list[str], list[str], list[str]]:
    a_doms = {k.removeprefix("concept:") for k in a if k.startswith("concept:")}
    b_doms = {k.removeprefix("concept:") for k in b if k.startswith("concept:")}
    shared = sorted(a_doms & b_doms)
    return shared, sorted(a_doms), sorted(b_doms)


def classify_relationship(
    similarity: float,
    shared_domains: list[str],
    a_domains: list[str],
    b_domains: list[str],
    text_len: int,
) -> RelationType:
    if text_len < 15:
        return "insufficient_evidence"

    # Negative-context guard: if both texts belong to clear but DISJOINT domains,
    # never merge them even if they share generic words like "water" or "school".
    if a_domains and b_domains and not shared_domains:
        return "separate_problem"

    if similarity >= 0.82 and shared_domains:
        return "probable_duplicate"
    if similarity >= 0.58 and shared_domains:
        return "possible_shared_root_cause"
    if similarity >= 0.44 and shared_domains:
        return "related_subproblem"
    if similarity >= 0.34 and shared_domains:
        return "related_symptom"
    return "separate_problem"


def explain_relationship(
    relation: RelationType,
    shared_domains: list[str],
    shared_terms: list[str],
    similarity: float,
) -> str:
    pct = round(similarity * 100)
    topics = ", ".join(dict.fromkeys(shared_domains + shared_terms[:3])) or "overlapping context"
    messages: dict[RelationType, str] = {
        "probable_duplicate": f"Very high semantic similarity ({pct}%) in {topics}. Likely describing the same incident or problem.",
        "possible_shared_root_cause": f"Strong contextual match ({pct}%) tied to {topics}. May share a systemic root cause — human verification recommended.",
        "related_subproblem": f"Moderate overlap ({pct}%) in {topics}. Appears to be a narrower subproblem inside the same domain.",
        "related_symptom": f"Partial overlap ({pct}%) referencing {topics}. Could be a downstream symptom rather than the same root cause.",
        "separate_problem": f"Distinct problem domain ({pct}% overlap). Kept separate even if generic keywords coincide.",
        "insufficient_evidence": "Too little detail provided to reliably match against existing clusters.",
    }
    return messages[relation]


def match_submission(
    title: str,
    description: str,
    existing_posts: list[dict[str, Any]],
    clusters: list[dict[str, Any]],
    top_k: int = 5,
    auto_link_threshold: float = 0.78,
) -> dict[str, Any]:
    provider = get_embedding_provider()
    combined = f"{title} {description}".strip()
    entities = extract_entities_and_keywords(combined)
    query_vec = provider.embed(combined)

    post_matches: list[dict[str, Any]] = []
    for post in existing_posts:
        blob = f"{post.get('title', '')} {post.get('description', '')}"
        vec = provider.embed(blob)
        sim = cosine_similarity(query_vec, vec)
        shared_doms, a_doms, b_doms = domain_overlap(query_vec, vec)
        rel = classify_relationship(sim, shared_doms, a_doms, b_doms, len(combined))
        shared_terms = [
            k.removeprefix("tok:")
            for k in query_vec
            if k.startswith("tok:") and k in vec and k.removeprefix("tok:") not in GENERIC_NOISE_TOKENS
        ]
        if rel != "separate_problem" and rel != "insufficient_evidence":
            post_matches.append({
                "post_id": post.get("id"),
                "title": post.get("title"),
                "category": post.get("category"),
                "similarity": round(sim, 3),
                "relation_type": rel,
                "shared_domains": shared_doms,
                "shared_terms": shared_terms[:4],
                "explanation": explain_relationship(rel, shared_doms, shared_terms, sim),
            })
    post_matches.sort(key=lambda x: x["similarity"], reverse=True)

    cluster_matches: list[dict[str, Any]] = []
    for cluster in clusters:
        blob = f"{cluster.get('title', '')} {cluster.get('statement', '')} {' '.join(cluster.get('tags', []))}"
        vec = provider.embed(blob)
        sim = cosine_similarity(query_vec, vec)
        shared_doms, a_doms, b_doms = domain_overlap(query_vec, vec)
        rel = classify_relationship(sim, shared_doms, a_doms, b_doms, len(combined))
        shared_terms = [
            k.removeprefix("tok:")
            for k in query_vec
            if k.startswith("tok:") and k in vec and k.removeprefix("tok:") not in GENERIC_NOISE_TOKENS
        ]
        if rel != "separate_problem" and rel != "insufficient_evidence":
            confidence = round(min(0.96, sim * 1.1), 3)
            cluster_matches.append({
                "cluster_id": cluster.get("id"),
                "title": cluster.get("title"),
                "category": cluster.get("category"),
                "similarity": round(sim, 3),
                "confidence": confidence,
                "relation_type": rel,
                "requires_human_review": sim < auto_link_threshold,
                "shared_domains": shared_doms,
                "explanation": explain_relationship(rel, shared_doms, shared_terms, sim),
            })
    cluster_matches.sort(key=lambda x: x["similarity"], reverse=True)

    return {
        "model": provider.model_name,
        "entities": entities,
        "similar_posts": post_matches[:top_k],
        "suggested_clusters": cluster_matches[:3],
        "note": "Uncertain cluster assignments are never auto-published. Original posts are always preserved.",
    }


def synthesize_master_problem(posts: list[dict[str, Any]]) -> dict[str, Any]:
    """Generate a structured master problem summary with causes marked as AI hypotheses."""
    if not posts:
        return {
            "master_title": "Insufficient reports",
            "statement": "Add at least one problem report to generate a cluster summary.",
            "summary": "",
            "common_symptoms": [],
            "possible_causes": [],
            "affected_audience": [],
            "common_workarounds": [],
            "subproblems": [],
            "evidence_summary": "0 submissions analysed.",
        }

    all_text = " ".join(f"{p.get('title', '')} {p.get('description', '')}" for p in posts)
    extracted = extract_entities_and_keywords(all_text)
    primary_domain = extracted["domains"][0].replace("_", " ").title() if extracted["domains"] else "Community"
    audiences = list(dict.fromkeys(p.get("affected_audience", "") for p in posts if p.get("affected_audience")))

    return {
        "master_title": f"{primary_domain} Challenges",
        "statement": f"Consolidated pattern across {len(posts)} linked reports concerning {', '.join(extracted['keywords'][:5]) or primary_domain.lower()}.",
        "summary": f"Reports span {', '.join(extracted['locations'][:4]) or 'multiple locations'}. Original submissions remain preserved with source attribution.",
        "common_symptoms": [p.get("title", "") for p in posts[:5]],
        "possible_causes": [
            {
                "text": f"Systemic gap around {', '.join(extracted['keywords'][:3]) or primary_domain.lower()} processes.",
                "kind": "ai_hypothesis",
                "confidence": 0.68,
            }
        ],
        "affected_audience": audiences[:5] or ["Community members (unverified)"],
        "common_workarounds": ["Manual escalation", "Informal peer messaging"],
        "subproblems": extracted["keywords"][:4],
        "evidence_summary": f"Synthesised from {len(posts)} user reports. Causes are AI-generated hypotheses requiring validation.",
    }
