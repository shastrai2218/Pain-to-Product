# Production Deployment Checklist — Pain-to-Product

## 1. Infrastructure & Services
- [ ] Provision **Supabase PostgreSQL** project (with `pgvector` enabled).
- [ ] Run migrations in order:
  - `supabase/migrations/20261231000001_phase1_schema.sql`
  - `supabase/migrations/20261231000002_storage_policies.sql`
  - `supabase/migrations/20261231000003_phase6_external_intelligence.sql`
- [ ] Confirm **Supabase Storage** buckets (`problem-media`, `product-assets`) and policies are active.
- [ ] Deploy **Next.js app** (Vercel or `Dockerfile` container behind HTTPS reverse proxy).
- [ ] Deploy **FastAPI AI service** (`backend/Dockerfile`) on Cloud Run / Fly.io / Railway.
- [ ] Provision **Redis** for distributed rate limiting and background embedding/ingestion queues.

## 2. Environment Variables (No Hardcoded Secrets)
- [ ] `NEXT_PUBLIC_APP_URL` (production HTTPS domain)
- [ ] `NEXT_PUBLIC_API_URL` (deployed FastAPI HTTPS URL)
- [ ] `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server-only)
- [ ] `DATABASE_URL`
- [ ] `EMBEDDING_PROVIDER` (`openai` or `local`), `OPENAI_API_KEY` (if using OpenAI)
- [ ] `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_USER_AGENT` (optional live Reddit API)
- [ ] `REDIS_URL`
- [ ] `ALLOWED_ORIGINS` (exact deployed frontend origin — no wildcard `*`)
- [ ] `ENABLE_DEMO_DATA=false` and `ENABLE_DEMO_RESET=false` for real-user production

## 3. Domain, HTTPS & Monitoring
- [ ] Configure TLS/HTTPS certificates and enable HSTS at edge/CDN.
- [ ] Point uptime monitor at `GET /api/health` (Next.js) and `GET /health` (FastAPI).
- [ ] Route structured JSON stdout logs (`src/lib/observability/logger.ts`) to log aggregator (Datadog / Logtail / Cloud Logging) and connect Sentry for uncaught exceptions.
- [ ] Enable daily automated `pg_dump` / Supabase PITR backups and verify restore procedure quarterly.

## 4. Legal & Pilot Readiness
- [ ] Legal review of `/legal` (Terms of Service, Privacy Policy, Community Guidelines, Retention & Deletion, External Attribution).
- [ ] Replace client-side demo auth with live Supabase Auth + email verification before inviting external pilot users.
- [ ] Run final smoke checks after deploy (`GET /api/health`, `POST /api/ai/match`, auth flow, post creation, RBAC 403).
