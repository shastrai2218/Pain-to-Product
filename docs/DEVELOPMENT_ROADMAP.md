# Pain-to-Product — Development Roadmap

> Phased transition from local prototype to production-ready SaaS without breaking existing working flows.

## Phase 0 — Audit & Foundation *(Current)*
- Complete repository, type, lint, build, security, and schema audit.
- Document architecture, feature inventory, API contracts, database design, and roadmap.
- Add root `.env.example`, tighten `.gitignore` (`__pycache__/`, `!.env.example`), and tighten Zod validation schemas.
- **Exit Criteria:** Zero TypeScript/build regressions; clean documented baseline.

## Phase 1 — Backend Persistence & Real Authentication
- Stand up PostgreSQL + `pgvector` (Supabase or managed Postgres) and apply `backend/sql/schema.sql` via versioned migrations.
- Replace demo auth in `/auth` with Supabase Auth (email/password, Google OAuth, password reset, email verification) and server-side middleware guards.
- Implement typed repository modules (`src/lib/repositories/*`) for `users`, `profiles`, `categories`, `posts`, and `comments`.
- Move **Home Feed**, **Profile**, and **Saved** from `localStorage` to API-backed persistence.
- **Exit Criteria:** Users can sign up, persist sessions, post problems, comment, like, and bookmark against PostgreSQL.

## Phase 2 — Production AI Semantic Clustering
- Connect `backend/main.py` (FastAPI) to PostgreSQL + `pgvector` and add real embedding provider adapters (OpenAI `text-embedding-3-small` / Gemini embeddings) behind `BaseEmbeddingProvider`.
- Add background job queue (Redis + Celery or worker) to embed new submissions asynchronously and generate cluster proposals.
- Implement human-in-the-loop moderator actions (approve split, merge clusters, update canonical statement) persisted to `audit_logs`.
- **Exit Criteria:** Semantic retrieval runs against `problem_embeddings` via `ivfflat` cosine search with explainable confidence and dispute resolution.

## Phase 3 — Opportunities, Validation Lab & Founder Workspace
- Back `/opportunities`, `/validation`, and `/workspace` with relational tables (`opportunities`, `opportunity_evidence`, `validation_experiments`, `experiment_responses`, `customer_commitments`).
- Add shareable public survey/waitlist landing URLs that write directly to `experiment_responses`.
- Enforce consent gating and private contact masking on beta tester invitations (`beta_tester_requests`).

## Phase 4 — Ecosystem, Real-Time Messaging & Security Hardening
- Wire `/launch`, `/messages`, `/notifications`, `/organisations`, and `/admin` to PostgreSQL + Supabase Realtime (or WebSockets).
- Add secure media upload validation (MIME/size limits, signed URLs, private buckets where needed).
- Add rate limiting, spam protection, automated API/E2E tests, Sentry error monitoring, and CI checks (`tsc`, `eslint`, `build`, `pytest`).

## Phase 5 — Launch Readiness
- Remove demo seed data from production environments (keep behind explicit `ENABLE_DEMO_SEED=true` flag for staging).
- Load-test vector similarity queries and feed pagination (cursor-based).
- Complete privacy policy, terms, data export/deletion workflows, and deployment runbooks.
