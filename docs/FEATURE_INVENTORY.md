# Pain-to-Product — Feature Inventory

> Phase 0 Audit · Every route, component, API endpoint, and persistence mechanism verified directly against the repository.

## 1. Frontend Routes (`src/app/`)

| Route | File | Status | Data Source | Key Interactions |
|---|---|---|---|---|
| `/` | `src/app/page.tsx` | Working (UI) | Static + illustrative copy | Marketing hero, AI cluster preview, journey, FAQ accordion, CTAs |
| `/auth` | `src/app/auth/page.tsx` | Working (Demo) | `StoreContext` (`localStorage`) | Login, signup, forgot-password simulation, Google demo button, 5-role onboarding |
| `/home` | `src/app/home/page.tsx` | Working (Demo) | `StoreContext` (`localStorage`) | 6 feed tabs, inline composer, live AI match panel, like, comment, bookmark, share, *"I experience this too"* |
| `/explore` | `src/app/explore/page.tsx` | Working (Demo) | `StoreContext` + `ai-engine.ts` | Natural language semantic search, example prompts, category pills, location filter, Grid/List toggle |
| `/trending` | `src/app/trending/page.tsx` | Working (Demo) | `StoreContext` + Recharts | Category experience-signal bar chart, KPI cards, ranked clusters from real store counts |
| `/intelligence` | `src/app/intelligence/page.tsx` | Working (Demo) | `StoreContext` + `ai-engine.ts` | Interactive semantic clustering sandbox, epistemic badges, 10 cluster cards |
| `/clusters/[id]` | `src/app/clusters/[id]/page.tsx` | Working (Demo) | `StoreContext` | 7 tabs, SVG relationship graph, follow cluster, dispute modal, research notes |
| `/opportunities` | `src/app/opportunities/page.tsx` | Working (Demo) | `StoreContext` | 5 stage filters, Investigate modal, save, add to Founder Workspace |
| `/validation` | `src/app/validation/page.tsx` | Working (Demo) | `StoreContext` + Recharts | Create experiment modal, commitment hierarchy chart, `+1` metric logging |
| `/workspace` | `src/app/workspace/page.tsx` | Working (Demo) | `StoreContext` | My opportunities, saved problems, research notes, consent-based beta invites (send/accept/decline) |
| `/launch` | `src/app/launch/page.tsx` | Working (Demo) | `StoreContext` | Stage filters, upvotes, publish product modal, beta access requests |
| `/messages` | `src/app/messages/page.tsx` | Working (Demo) | `StoreContext` | 1:1 & group threads, send message |
| `/notifications` | `src/app/notifications/page.tsx` | Working (Demo) | `StoreContext` | Unread count, mark read, mark all read |
| `/saved` | `src/app/saved/page.tsx` | Working (Demo) | `StoreContext` | Bookmarked opportunities and posts |
| `/organisations` | `src/app/organisations/page.tsx` | Working (Demo) | `StoreContext` | Browse & publish public/private challenges |
| `/admin` | `src/app/admin/page.tsx` | Working (Demo) | `StoreContext` | Platform counts, AI dispute queue (resolve/dismiss), audit logs, Reset Demo Data |
| `/profile` | `src/app/profile/page.tsx` | Working (Demo) | `StoreContext` | Edit bio/location, beta/interview consent toggles, user's posted problems |

## 2. Shared Components (`src/components/`)

- `app-shell.tsx`: Desktop 3-column layout, mobile top bar, 5-item bottom nav, modal trigger for composer.
- `problem-card.tsx`: Feed card with author, location, tags, cluster link banner, actions, and expandable comment drawer.
- `problem-composer.tsx`: Inline & modal composer with live semantic matching and optional cluster linking.
- `ui.tsx`: `Button`, `Card`, `Badge`, `Avatar`, `DemoBadge`, `EmptyState`, `SectionHeader`.
- `logo.tsx`: Custom abstract SVG `BrandLogo`.
- `toasts.tsx`: Global toast notification stack.

## 3. API Endpoints & Backend

| Endpoint | File | Status | Notes |
|---|---|---|---|
| `GET /api/health` | `src/app/api/health/route.ts` | Working | Returns seeded store counts |
| `POST /api/ai/match` | `src/app/api/ai/match/route.ts` | Working | Zod-validated semantic match against provided or seeded posts/clusters |
| `GET /health` | `backend/main.py` | Ready (FastAPI) | Returns service status + embedding model name |
| `POST /ai/embed` | `backend/main.py` | Ready (FastAPI) | Returns sparse normalized vector |
| `POST /ai/match` | `backend/main.py` | Ready (FastAPI) | Mirrors Next.js match logic using Python engine |

## 4. Technical Debt & Gaps Identified

1. **All runtime persistence is `localStorage`:** Concentrated exclusively in `src/lib/store.tsx` (lines 120, 140, 801) under key `p2p_platform_store_v1`.
2. **Duplicated AI matching logic:** `src/lib/ai-engine.ts` and `backend/ai_engine.py` implement the same concept-group algorithm separately; long term, FastAPI (or a single shared service) should be the canonical engine.
3. **Loose Zod validation on `/api/ai/match`:** `posts` and `clusters` currently accept `z.array(z.any())` instead of strict schemas.
4. **No real authentication or server RBAC:** `/admin` shows a warning banner when role ≠ admin/moderator, but enforcement is client-side only.
5. **Missing dedicated sub-routes / deep features:** File/image upload storage, real-time messaging websockets, email verification, cluster merge/split execution, and pagination/infinite scroll are not yet wired to a backend.
6. **Unused dependency:** `framer-motion` is installed in `package.json` but not currently used.
7. **Repo hygiene:** `backend/__pycache__/` should be gitignored, and `.gitignore` should allow `!.env.example`.
8. **TypeScript package name:** `package.json` uses `"pain-to-product-app"` (cosmetic).
9. **Date formatting:** `timeAgo()` in `src/lib/utils.ts` intentionally formats UTC dates (e.g., `30 Dec`) to avoid Next.js 16 Cache Components prerender/hydration errors.
