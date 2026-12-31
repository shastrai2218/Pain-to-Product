# Controlled Pilot Launch Plan (30–50 Real Users)

> No fabricated traction, user counts, or market-validation claims. Track every metric strictly from live database records once pilot users onboard.

## 1. Pilot Cohort Composition (Target: 30–50 Users)
- **15–20 Problem Contributors** (e.g., local residents, housing society volunteers, students, small business owners experiencing real daily friction).
- **10–15 Founders / Developers** actively exploring new product ideas.
- **5–10 Researchers / Civic Moderators** reviewing AI cluster quality, disputes, and external signals.

## 2. Pre-Launch Gates (Must Be Green Before Inviting User #1)
1. Live **Supabase PostgreSQL + Auth** connected (demo reset disabled, `ENABLE_DEMO_DATA=false`).
2. Server-verified JWT session identity enforced across all mutating & admin endpoints.
3. Legal review completed on `/legal` (Terms, Privacy, Retention, Deletion, Attribution).
4. Uptime monitoring active on `GET /api/health` and daily `pg_dump` backups verified.
5. Clear feedback channel & bug report link visible inside the app.

## 3. Pilot Rollout Schedule (4 Weeks)
- **Week 1 — Closed Seed (10 users):** Onboarding, submitting real problems, testing AI matching & explanations, logging UX bugs.
- **Week 2 — Cross-Role Interactions (25 users):** Confirming experiences, discussions, cluster disputes, moderator review, first 2–3 opportunities created.
- **Week 3 — Validation & Beta Matching (40–50 users):** Running 3–5 real customer interview/survey experiments, testing consent-based beta invites.
- **Week 4 — Synthesis & Go/No-Go:** Review honest pilot metrics, AI false-positive rate from human disputes, and retention before opening public signups.

## 4. Pilot Metrics to Track (From Real DB Records Only)
- Active users (weekly & returning)
- Native problems submitted (excluding external intelligence)
- Unique contributors
- Useful AI matches (accepted cluster links ÷ total suggestions)
- Cluster disputes opened & resolved
- Opportunity investigations started (moved to `research_underway`)
- Validation experiments completed (interviews, deposits, purchases — reported separately from likes)
- Beta testing participation (accepted consent-based invitations)
- Products launched & linked to source clusters
