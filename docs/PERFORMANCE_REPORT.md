# Performance Report — Phase 10 Baseline

## 1. Build & Route Metrics (Latest Production Build)
- **Framework:** Next.js `16.5.3` (Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- **Total routes compiled:** **38** (including `/legal`, `/intelligence/external`, `/opportunities/[id]`, `/problems/[id]`, `/clusters/[id]`)
- **Static & Partial Prerender coverage:** Marketing, feed, intelligence, marketplace, and workspace shells prerender cleanly; dynamic detail pages stream smoothly inside `<Suspense>`.
- **Server-side pagination:** Implemented on `GET /api/v1/posts` (`page`, `limit` max 100), `GET /api/v1/clusters`, and UI "Load more" pagination on `/home` and `/explore`.

## 2. Database & Indexing Optimisations
- **`problem_posts`:** Indexes on `author_id`, `category_slug`, `created_at DESC`, `status`, and GIN `search_tsv` full-text index.
- **`problem_embeddings`:** `pgvector` **HNSW** cosine index (`idx_problem_embeddings_hnsw`) for low-latency semantic similarity retrieval.
- **`external_source_records`:** Indexes on `content_hash`, `(review_status, processing_status)`, and `expires_at` (for fast retention purges).
- **`notifications` & `messages`:** Composite indexes supporting unread lookups and thread ordering.

## 3. Resilience & Payload Controls
- Added `resilientFetch()` (`src/lib/observability/resilient-fetch.ts`) with `AbortController` timeouts and bounded exponential backoff for FastAPI / external API calls.
- API payload caps enforced via Zod (e.g., max 200 posts on `/api/ai/match`, max 400KB image URL/data).
- Recharts charts render only inside client viewports with responsive containers.

## 4. Recommended Post-Launch Scaling Steps
1. Switch `.data/` local file store to **Supabase PostgreSQL** connection pooling (PgBouncer / Supavisor) before exceeding 25 concurrent writers.
2. Offload embedding generation and scheduled Reddit ingestion to **Redis + Celery / worker queue**.
3. Cache hot `GET /api/v1/clusters` and `GET /api/v1/opportunities` responses briefly at CDN/Redis layer (30–60s).
4. Run `k6` or Artillery load tests against `/api/v1/posts` and `/api/ai/match` after connecting live Postgres.
