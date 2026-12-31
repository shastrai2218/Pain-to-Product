"""
Phase 4 — AI Clustering Quality Evaluation Suite (108 varied problem reports).

Measures:
- Precision
- Recall
- False-positive matches
- False cluster merges
- Missed related problems
- Classification accuracy

Also explicitly tests adversarial unrelated problems sharing generic keywords
("water", "school", "price", "whatsapp", "road", "delay", "bill").

Run: python backend/eval_clustering.py
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from ai_engine import (
    LocalSemanticEmbeddingProvider,
    classify_relationship,
    cosine_similarity,
    domain_overlap,
)

# 12 domains x 9 differently worded reports = 108 realistic reports
DATASET: dict[str, list[str]] = {
    "sewage_wastewater": [
        "Drainage water is overflowing outside my society gate every morning",
        "Our street is flooded with dirty sewage water even in dry winter",
        "Untreated wastewater is flowing straight into the local river",
        "Open drains beside our neighbourhood park smell terrible",
        "Municipal stormwater drainage is never desilted before monsoon",
        "Gutter manhole keeps leaking foul sludge onto the footpath",
        "Raw effluent enters the canal downstream from residential pockets",
        "Stagnant nullah water behind flats breeds mosquitoes daily",
        "Sewage backup hits ground floor parking after peak morning use",
    ],
    "agri_post_harvest": [
        "Onion farmers near Nashik lose stock waiting for fair mandi prices",
        "Tomato crates spoil before reaching the APMC market due to delays",
        "No transparent grade-wise mandi pricing before farmers hire freight",
        "Smallholder growers forced into distress sale after bumper harvest",
        "Shared cold storage sheds are absent near Lasalgaon farm gates",
        "Middlemen quote lower APMC rates once produce arrives by truck",
        "Grape harvest loses shelf life without farm-gate pre-cooling units",
        "FPOs lack reliable daily vegetable auction price comparisons",
        "High freight cost wipes out margin when mandi rates drop suddenly",
    ],
    "agri_input_power": [
        "Delayed pest identification damages soybean plots in Vidarbha",
        "Irregular night feeder power forces farmers to irrigate at 2 AM",
        "Pesticide dealers recommend unnecessary sprays for minor leaf spots",
        "Cotton growers struggle with unannounced rural electricity cuts",
        "Crop disease advice arrives too late from overloaded extension staff",
        "Drip irrigation schedules break when power shifts randomly overnight",
        "Farmers waste money applying excess fertilizer without soil tests",
        "Counterfeit cotton seed packets reduce germination rates sharply",
        "Unreliable feeder timing creates safety risks during night watering",
    ],
    "edu_employability": [
        "Tier-2 college students graduate without shipping a real project",
        "Syllabus labs focus on memorizing code instead of debugging or git",
        "Recruiters filter purely by college brand over practical portfolios",
        "Students pick engineering degrees with zero placement outcome data",
        "BCA graduates lack internship briefs linked to real local businesses",
        "Bootcamps charge steep fees with unverified job placement claims",
        "Campus curriculum ignores modern industry workflows and APIs",
        "Final-year students struggle to build verifiable GitHub portfolios",
        "Parents lack honest career outcome visibility before paying tuition",
    ],
    "edu_teacher_admin": [
        "School teachers spend six hours weekly formatting paper attendance",
        "Marks are duplicated into three separate paper registers after exams",
        "Budget private schools lack simple digital report card templates",
        "Manual exam sheet tallying delays term feedback for parents",
        "Teachers lose remedial teaching time doing repetitive paperwork",
        "Formatting attendance summaries consumes every Friday afternoon",
        "Grading tallies on paper registers cause avoidable calculation errors",
        "Rural school staff struggle with clunky desktop timetable spreadsheets",
        "Administrators still re-type handwritten marks into Excel sheets",
    ],
    "healthcare_access": [
        "Patients travel twenty km to find the PHC doctor is on leave",
        "Three-hour hospital OPD queues provide zero estimated turn time",
        "Diagnostic lab reports remain locked in incompatible clinic PDFs",
        "Rural families have no SMS alert for doctor availability at clinics",
        "Daily-wage workers lose income sitting in crowded OPD corridors",
        "Token slips at government hospitals do not update live turn status",
        "Chronic patients carry thick folders of printed blood report sheets",
        "Ambulance dispatch arrival time lacks live tracking in small towns",
        "Pharmacy stockouts force patients to visit three clinics for medicine",
    ],
    "transit_mobility": [
        "Metro stations lack predictable feeder buses after 8 PM",
        "City bus timetables online never match actual arrival times",
        "Autos demand triple flat fares for a short two km metro ride",
        "Severe potholes reappear weeks after monsoon road patch repairs",
        "Static bus routes leave commuters stranded during evening bottlenecks",
        "Last-mile commute gaps push office riders back to private bikes",
        "Bus stops lack live arrival boards for rainy evening commutes",
        "Frequent transit delays make rail connections unreliable for students",
        "Poor feeder bus frequency creates unsafe waits near metro exits",
    ],
    "smb_finance_ops": [
        "Tracking customer udhaar across WhatsApp chats misses collections",
        "Small retail shops lose sales from stockout blind spots on staples",
        "Reconciling paper supplier invoices with GST portals takes two Sundays",
        "Hardware shop owners spend hours politely reminding credit buyers",
        "Blurry supplier bills cause HSN code mismatches at GST filing time",
        "Kirana merchants lack simple inventory alerts for fast-moving items",
        "Wholesalers juggle paper ledgers and cash flow surprises monthly",
        "MSME accountants chase missing invoice photos before filing deadlines",
        "Small merchants over-order slow items due to manual bookkeeping",
    ],
    "housing_rental": [
        "Landlords withhold large rental deposits with vague painting deductions",
        "Brokers charge full month fees for recycled misleading flat photos",
        "Tenants lack timestamped move-in condition records at lease start",
        "PG hostel listings show outdated photos of unavailable rooms",
        "Relocating interns face steep security deposit disputes on exit",
        "No mutually signed move-in checklist protects tenant deposits",
        "Apartment lease exit deductions happen without itemized proof",
        "Fake broker flat listings waste weekends during city relocation",
        "Students struggle to recover ₹50,000 security deposits after moving out",
    ],
    "housing_society_water": [
        "Housing societies struggle to track water tanker deliveries cleanly",
        "Committee volunteers juggle Excel sheets for summer tanker billing",
        "Apartment residents suddenly face dry taps when tank levels drop",
        "RWA managers lack transparent records of borewell tanker schedules",
        "Society water tank level checks rely on manual watchman calls",
        "Unlogged private tanker deliveries create monthly billing disputes",
        "Apartment blocks overpay for emergency summer water tankers",
        "No shared alert notifies society flats before tank water runs out",
        "RWA committee members track tanker receipts inside WhatsApp groups",
    ],
    "consumer_services": [
        "Appliance brands take nine days to send a repair technician",
        "Free-trial subscriptions hide cancel buttons behind chatbot loops",
        "Customers cannot verify spare-part PCB pricing before repair visits",
        "UPI autopay mandates continue billing after confusing trial exits",
        "Warranty appliance repairs charge inspection fees without clear quotes",
        "Subscription apps make refund requests deliberately slow to complete",
        "Hidden service fees appear only after technician opens the appliance",
        "Consumers cannot easily locate recurring mandate cancellation links",
        "Delayed washing machine warranty visits leave households stranded",
    ],
    "civic_waste_grievance": [
        "Segregated wet and dry household waste gets mixed inside pickup trucks",
        "Citizens receive generic resolved SMS messages for unfixed tickets",
        "Municipal grievance portals close complaints without geo-tagged photos",
        "Families lose trust sorting garbage when collectors dump bins together",
        "Waste pickup trucks lack separate compartments for dry and wet waste",
        "Civic grievance tickets show resolved while garbage piles remain",
        "No after-photo proof is required before closing municipal complaints",
        "Landfill dumping persists despite neighbourhood compost drives",
        "Residents stop filing civic grievance reports due to fake closures",
    ],
}

ADVERSARIAL_UNRELATED_PAIRS = [
    ("Open drains near our school smell terrible", "School teachers spend six hours weekly formatting paper attendance"),
    ("Untreated wastewater is entering the river", "Housing societies struggle to track water tanker deliveries cleanly"),
    ("Tracking customer udhaar across WhatsApp chats", "No mutually signed move-in checklist protects tenant deposits"),
    ("Onion farmers lose stock waiting for mandi prices", "Hidden service fees appear on appliance repair warranty visits"),
    ("Severe potholes reappear on city bus route", "Landlords withhold rental deposits at lease exit"),
    ("Diagnostics lab reports locked in PDFs", "Reconciling supplier invoices with GST portals takes two Sundays"),
]


def evaluate() -> dict[str, Any]:
    provider = LocalSemanticEmbeddingProvider()
    records = [
        {"domain": dom, "text": text, "vec": provider.embed(text)}
        for dom, items in DATASET.items()
        for text in items
    ]

    tp = fp = fn = tn = 0
    false_merges = 0
    total_pairs = 0

    for i in range(len(records)):
        for j in range(i + 1, len(records)):
            a, b = records[i], records[j]
            sim = cosine_similarity(a["vec"], b["vec"])
            shared_doms, a_doms, b_doms = domain_overlap(a["vec"], b["vec"])
            rel = classify_relationship(sim, shared_doms, a_doms, b_doms, min(len(a["text"]), len(b["text"])))
            predicted_related = rel != "separate_problem" and rel != "insufficient_evidence"
            actual_related = a["domain"] == b["domain"]
            total_pairs += 1

            if predicted_related and actual_related:
                tp += 1
            elif predicted_related and not actual_related:
                fp += 1
                if rel == "probable_duplicate":
                    false_merges += 1
            elif not predicted_related and actual_related:
                fn += 1
            else:
                tn += 1

    # Explicitly test adversarial shared-keyword unrelated pairs
    adversarial_passed = 0
    adversarial_failures: list[tuple[str, str, str]] = []
    for text_a, text_b in ADVERSARIAL_UNRELATED_PAIRS:
        va, vb = provider.embed(text_a), provider.embed(text_b)
        sim = cosine_similarity(va, vb)
        shared_doms, a_doms, b_doms = domain_overlap(va, vb)
        rel = classify_relationship(sim, shared_doms, a_doms, b_doms, min(len(text_a), len(text_b)))
        if rel == "separate_problem":
            adversarial_passed += 1
        else:
            adversarial_failures.append((text_a, text_b, rel))

    precision = tp / (tp + fp) if (tp + fp) else 1.0
    recall = tp / (tp + fn) if (tp + fn) else 1.0
    accuracy = (tp + tn) / total_pairs if total_pairs else 1.0

    return {
        "total_reports": len(records),
        "total_pairs_evaluated": total_pairs,
        "true_positives": tp,
        "false_positives": fp,
        "missed_related_problems": fn,
        "false_cluster_merges": false_merges,
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "classification_accuracy": round(accuracy, 4),
        "adversarial_unrelated_passed": f"{adversarial_passed}/{len(ADVERSARIAL_UNRELATED_PAIRS)}",
        "adversarial_failures": adversarial_failures,
    }


if __name__ == "__main__":
    report = evaluate()
    print(json.dumps(report, indent=2))
    assert not report["adversarial_failures"], f"Adversarial failures: {report['adversarial_failures']}"
