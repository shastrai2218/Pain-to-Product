# Pain-to-Product — Database Architecture

> Schema source of truth: [`backend/sql/schema.sql`](../backend/sql/schema.sql) (PostgreSQL + `pgvector`)

## 1. Current Storage Audit

- **Runtime (Prototype):** `window.localStorage` key `p2p_platform_store_v1` in `src/lib/store.tsx` containing the entire `PlatformStore` graph seeded from `src/lib/seed-data.ts`.
- **Target Schema (DDL Ready):** 28 tables defined in `backend/sql/schema.sql` using `pgcrypto` (`gen_random_uuid()`) and `vector(1536)` (`pgvector`).

## 2. Table Domains

| Domain | Tables |
|---|---|
| **Identity** | `users`, `profiles` |
| **Taxonomy** | `categories`, `locations` |
| **Social Feed** | `posts`, `post_media`, `comments`, `likes`, `follows`, `bookmarks` |
| **AI Clustering** | `problem_clusters`, `cluster_subproblems`, `cluster_memberships`, `problem_embeddings`, `cluster_disputes` |
| **Opportunities** | `opportunities`, `opportunity_evidence` |
| **Validation** | `validation_experiments`, `experiment_responses`, `customer_commitments` |
| **Build & Matching** | `projects`, `project_updates`, `beta_tester_requests` |
| **Messaging** | `conversations`, `messages`, `notifications` |
| **Organisations** | `organisations`, `organisation_challenges` |
| **Governance** | `moderation_reports`, `audit_logs` |

## 3. Schema Review Findings & Hardening Recommendations

The current `backend/sql/schema.sql` is a strong relational foundation. Before production deployment, address the following:

1. **Missing RLS coverage:** Only `profiles`, `posts`, `messages`, `notifications`, and `audit_logs` currently have `ENABLE ROW LEVEL SECURITY`. Add policies for `users`, `comments`, `bookmarks`, `cluster_disputes`, `validation_experiments`, `beta_tester_requests`, `conversations`, `moderation_reports`, and `customer_commitments`.
2. **Counter consistency:** `experience_count`, `likes_count`, `comments_count`, `bookmarks_count`, and `upvotes_count` are denormalized integer columns. Add triggers or transactional repository updates so counts never drift.
3. **Missing `research_notes` table:** The prototype includes `researchNotes` in `src/lib/types.ts` and `/workspace` + `/clusters/[id]`. Add a `research_notes` table in the next migration.
4. **Vector index tuning:** `ivfflat ... WITH (lists = 100)` is created before rows exist; for small-to-medium datasets consider `hnsw (embedding vector_cosine_ops)` or building `ivfflat` after initial seeding.
5. **Text search:** Add a `tsvector` GIN index on `posts(title, description)` and `problem_clusters(title, statement)` for hybrid keyword + vector retrieval.
6. **Embedding dimensions:** Verify `vector(1536)` matches your chosen embedding provider (e.g., OpenAI `text-embedding-3-small` = 1536; Gemini `text-embedding-004` = 768).
7. **Soft deletes / retention:** Add `deleted_at TIMESTAMPTZ` where compliance requires audit-safe deletion without breaking foreign-key traceability.
8. **Unique/CHECK refinement:** `locations` `UNIQUE (city, state, country)` allows duplicate `NULL` cities in Postgres unless using `NULLS NOT DISTINCT` (Postgres 15+).

## 4. Migration Strategy (`localStorage` → PostgreSQL)

1. Introduce typed repository interfaces under `src/lib/repositories/` matching `src/lib/types.ts`.
2. Move domains incrementally: Identity → Posts/Comments → Clusters/Embeddings → Opportunities/Validation → Launch/Messaging → Organisations/Admin.
3. Gate demo seed loading behind an explicit CLI script (`scripts/seed.ts`) rather than shipping mock data inside client bundles in production.