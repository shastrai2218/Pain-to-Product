# Pain-to-Product — System Architecture

> Phase 0 Baseline · Last audited: 2026-12-31

## 1. Purpose

This document defines the **current prototype architecture** and the **target production layered architecture** for **Pain-to-Product** — an AI-powered social problem discovery, semantic clustering, and demand validation platform.

## 2. Current State Snapshot

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, `cacheComponents: true`, `partialPrefetching: true`)
- **UI Stack:** React `19.3.1`, TypeScript `5.x` (`strict: true`), Tailwind CSS `4.3.3`, `lucide-react`, `recharts`, `clsx`, `tailwind-merge`
- **Validation:** `zod` `4.6.7` (currently used in `src/app/api/ai/match/route.ts`)
- **Client State:** Single React Context provider (`src/lib/store.tsx`) backed by `window.localStorage` (`p2p_platform_store_v1`) seeded from `src/lib/seed-data.ts`
- **AI Engine:** Dual local deterministic implementation:
  - TypeScript: `src/lib/ai-engine.ts` (`local-semantic-v1`)
  - Python: `backend/ai_engine.py` (`LocalSemanticEmbeddingProvider`, provider-abstracted)
- **Backend Service (Optional):** FastAPI (`backend/main.py`) with `GET /health`, `POST /ai/embed`, `POST /ai/match`
- **Database Schema (Draft):** PostgreSQL + `pgvector` DDL in `backend/sql/schema.sql` (not yet connected to runtime)

> **Unused dependency noted:** `framer-motion` is declared in `package.json` but not yet imported in `src/`.

## 3. Target Layered Architecture

```mermaid
flowchart TD
  UI["1. Frontend Presentation<br/>(src/app/*, src/components/*)"]
  APP["2. Application / Business Logic<br/>(src/lib/services/*, domain use-cases)"]
  API["3. API & Server-Side Services<br/>(src/app/api/*, backend/main.py)"]
  AUTH["5. Authentication & Authorisation<br/>(Supabase Auth / JWT, RBAC middleware)"]
  REPO["4. Database & Repositories<br/>(PostgreSQL + pgvector, typed repos)"]
  AI["6. AI Services<br/>(Embedding & LLM providers, clustering)"]
  EXT["7. External Integrations<br/>(Email, Storage, OAuth, Analytics)"]
  JOBS["8. Background Jobs<br/>(Embedding queue, cluster recompute, digests)"]

  UI --> APP
  APP --> API
  API --> AUTH
  API --> REPO
  API --> AI
  API --> EXT
  API --> JOBS
  JOBS --> REPO
  JOBS --> AI
```

### Layer Responsibilities & Directory Mapping

| Layer | Responsibility | Current Location | Target Location |
|---|---|---|---|
| **1. Frontend Presentation** | Pages, layouts, reusable UI primitives, accessible forms, loading/empty/error states | `src/app/*/page.tsx`, `src/components/*` | Same (extract feature components as pages grow) |
| **2. Application / Business Logic** | Domain rules, state orchestration, epistemic labeling, consent checks, metric calculations | `src/lib/store.tsx`, inline in pages | `src/lib/services/*`, `src/lib/validators/*`, hooks |
| **3. API & Server-Side Services** | Request validation (Zod/Pydantic), rate limiting, error envelopes, orchestration | `src/app/api/ai/match/route.ts`, `src/app/api/health/route.ts`, `backend/main.py` | Complete REST routes under `src/app/api/v1/*` + FastAPI AI service |
| **4. Database & Repositories** | Parameterized queries, transactions, pgvector similarity queries, RLS enforcement | `backend/sql/schema.sql` (DDL only), `src/lib/seed-data.ts` | `src/lib/repositories/*` (SQL / Drizzle / Supabase client) |
| **5. Authentication & Authorisation** | Session verification, OAuth, email verification, RBAC (`user`, `moderator`, `admin`), route guards | Local demo flag in `src/lib/store.tsx` | Server-verified session middleware + RLS policies |
| **6. AI Services** | Embeddings, cosine retrieval, duplicate/symptom/root-cause labeling, master-problem synthesis | `src/lib/ai-engine.ts`, `backend/ai_engine.py` | Unified FastAPI AI service with pluggable OpenAI/Gemini/local providers |
| **7. External Integrations** | Object storage (uploads), transactional email, Google OAuth, optional webhooks | Not connected yet | `src/lib/integrations/*` (behind interfaces, env-configured) |
| **8. Background Jobs** | Async embedding generation, periodic cluster proposals, notifications, dispute alerts | Not connected yet | Redis + Celery / BullMQ / Supabase Edge Cron |

## 4. Core Architectural Principles

1. **Preserve original submissions:** AI clustering never silently merges, overwrites, or deletes user posts.
2. **Epistemic honesty:** Always distinguish `verified_fact`, `user_report`, and `ai_hypothesis`.
3. **Consent-first privacy:** Private emails and contact details are never returned on public API responses.
4. **Provider abstraction:** AI models, storage, and email sit behind swappable interfaces with zero hardcoded API keys.
5. **Incremental migration:** Replace `localStorage` slices one domain at a time behind repository interfaces so the UI remains working throughout every phase.
