# Pain-to-Product

**Discover pain. Validate demand. Build what people need.**

An AI-powered problem discovery, semantic clustering, and demand validation platform built with **Next.js (App Router, TypeScript, Tailwind CSS)**, **Recharts**, **Lucide icons**, and an optional **Python FastAPI + PostgreSQL/pgvector** backend.

## Features Implemented

- **Landing Page (`/`)**: Editorial SaaS marketing page with live AI cluster preview, platform journey, sample perspectives (clearly labelled), FAQ, and footer.
- **Authentication & Onboarding (`/auth`)**: Sign in, sign up, forgot password flow, role selection, and personalised interest onboarding (local demo session persistence).
- **Home Social Feed (`/home`)**: X-style feed with inline problem composer, live AI semantic similarity matching (*"Similar problems discovered"*), Feed tabs (`For You`, `Following`, `Recent`, `Popular`, `Unresolved`, `Emerging`), comments, likes, bookmarks, and *"I experience this too"* signals.
- **Explore (`/explore`)**: Natural language semantic search (e.g. *"What are the major problems faced by farmers in Maharashtra?"*), category & location filters, and Grid/List view toggle.
- **Trending (`/trending`)**: Signal aggregation charts calculated directly from store data (clearly labelled as demo data).
- **Problem Intelligence (`/intelligence`)**: Interactive live semantic clustering sandbox, epistemic badges (`Verified Fact`, `User Report`, `AI Hypothesis`), and 10 master problem clusters.
- **Master Problem Detail (`/clusters/[id]`)**: Full research view with 7 tabs (`Overview`, `Original Reports`, `Subproblems`, `Locations`, `Discussions`, `Possible Solutions`, `Evidence`), SVG problem relationship map, dispute modal, and research notes.
- **Opportunities Marketplace (`/opportunities`)**: Product Hunt-inspired marketplace with stage filters, investigation detail modal, and Founder Workspace integration.
- **Validation Lab (`/validation`)**: Experiment builder and analytics chart separating weak signals (`Likes`, `Interest`) from real commitments (`Waitlist`, `Interviews`, `Deposits`, `Purchases`).
- **Founder Workspace (`/workspace`)**: Active opportunities, saved problems, research notes, and consent-based beta tester invitations.
- **Build & Launch (`/launch`)**: Product launch feed linked back to source problem clusters, upvoting, beta access requests, and publish product flow.
- **Messages (`/messages`)**, **Notifications (`/notifications`)**, **Saved (`/saved`)**, **Organisation Portal (`/organisations`)**, **Admin Panel (`/admin`)**, and **Profile (`/profile`)**.

## Running Locally

### Frontend (works immediately, zero API keys required)
```bash
npm install
npm run dev
```
Open http://localhost:3000.

### Optional FastAPI AI Microservice
```bash
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload --port 8000
```
Health check: `GET http://localhost:8000/health`  
Semantic match: `POST http://localhost:8000/ai/match`

### Production Database Schema (PostgreSQL + pgvector)
See [`backend/sql/schema.sql`](backend/sql/schema.sql) for all relational tables, foreign keys, `ivfflat` vector cosine index, and Row-Level Security (RLS) policy templates.

### Environment Variables
See [`backend/.env.example`](backend/.env.example) for `OPENAI_API_KEY`, `GEMINI_API_KEY`, `DATABASE_URL`, `SUPABASE_URL`, and `REDIS_URL`. No API keys are hardcoded.

## Honest Demo Data Notice

All seeded users, problem posts, clusters, opportunities, validation metrics, and organisation challenges are clearly marked **Demo Data** (`isDemo: true`). Original submissions are never silently merged or deleted.
