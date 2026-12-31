# Pain-to-Product — Radical Product Experience Redesign Architecture

> **Status:** Active Specification (Incremental Rollout)  
> **Guiding Principle:** Preserve all working infrastructure, routes, API contracts, and data integrity rules while elevating Pain-to-Product into a studio-art-directed, editorial social problem-discovery platform.

---

## 1. Current Codebase Audit & Reuse Strategy

### 1.1 Tech Stack (Already Installed)
- **Framework:** Next.js 16.5.3 (App Router, Turbopack), React 19.3.1, TypeScript 5 (`strict: true`)
- **Styling:** Tailwind CSS 4.3.3 (`@theme inline` in `src/app/globals.css`)
- **Motion:** `framer-motion` 15.0.4 (installed — **underused**, will power signature interactions and subtle editorial transitions)
- **Icons & Charts:** `lucide-react`, `recharts`
- **Validation & Auth/DB:** `zod` 4.6.7, `@supabase/supabase-js`, `@supabase/ssr`
- **Live Cloud DB:** Supabase PostgreSQL (`ap-south-1`, 32 tables, `pgvector` + HNSW index, RLS enabled, Storage buckets `problem-media` & `product-assets`, Google OAuth enabled)
- **AI Microservice:** Python FastAPI (`backend/main.py`, `backend/ai_engine.py`) with deterministic local semantic fallback (`src/lib/ai-engine.ts`)
- **Real External Data Pipeline:** Authorised APIs only (Stack Exchange v2.3, Hacker News Algolia pain comments, Reddit OAuth2 ready pending API approval). Zero news, zero dummy data.

### 1.2 What We Reuse Without Rebuilding
- `src/lib/store.tsx` — live Supabase Auth sync (`getUser()`, `onAuthStateChange()`, `signOut()`), social actions, deduplicated experience confirmations, bookmarks, follows, disputes, notifications, messages.
- `src/lib/problem-grouping.ts` — category classification & automatic synthesis of 2+ related real reports into well-defined Problem Statements paired with Startup Idea Angles.
- `src/lib/ai-engine.ts` — local semantic embedding, similarity matching, and relationship explanations (`duplicate`, `related_symptom`, `shared_root_cause`).
- All 22 existing `/api/**` route handlers — kept backwards-compatible.
- All 3 existing Supabase SQL migrations (`phase1_schema`, `storage_policies`, `phase6_external_intelligence`). We add **one additive migration** for consent-based **Get First Customers** intro requests (`customer_intro_requests` & `user_problem_opt_ins`).

### 1.3 What Needs Redesigning
- Visual hierarchy felt like a clean SaaS/X hybrid instead of an **editorial discovery publication + human community + startup opportunity network**.
- Navigation mixed builder/admin items loosely inside `More` without surfacing signature experiences (**Problem of the Day**, **Communities**, **Get First Customers**, **Visual Problem Explorer**).
- No dedicated **Problem of the Day** magazine-cover experience.
- No dedicated **Communities** directory giving each Problem Statement a warm, human gathering space.
- No dedicated **Visual Problem Explorer** that feels intuitive and exploratory instead of a flat list or dry analytics SVG.
- **Get First Customers** was a modal toast on `/explore` instead of a flagship, consent-first, persisted workflow.
- **Discovery Feed** (`/home`) only showed a single flat post stream + raw external list rather than an art-directed multi-format stream (Problem Stories, Collective Problems, Interesting Discoveries, Startup Idea Reveals, Solution Stories, *"I didn't know others faced this"*).

---

## 2. Design System Proposal

### 2.1 Color Palette (Exact Tokens)
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--bg` | `#F5F6F3` | Warm off-white editorial canvas |
| `--surface` | `#FFFFFF` | Cards, elevated reading sheets, composers |
| `--surface-soft` | `#EDF0EB` | Subtle muted surface, pill tracks, empty states |
| `--surface-tinted` | `#F6FAF0` | Collective Problem & editorial highlight wash |
| `--ink` | `#17211B` | Deep forest charcoal — headings, primary buttons |
| `--ink-body` | `#2B362F` | High-legibility long-form reading copy |
| `--muted-ink` | `#69736B` | Metadata, attribution, captions |
| `--accent` | `#6F914F` | Primary botanical green — active indicators, links |
| `--accent-dark` | `#4E6B33` | Accessible dark green text on light surfaces |
| `--soft-lime` | `#D9F2A2` | Fresh lime — signature `"I face this too."` confirmed state, Problem of the Day accent, AI Hypothesis markers |
| `--border` | `#DDE4DA` | Crisp 1px hairline borders |
| `--warn-bg` / `--warn-ink` | `#F9EFE0` / `#7C5012` | AI-generated hypothesis / disputed status / honesty notices |

**Anti-pattern guardrails:** No heavy neon/purple gradients, no glassmorphism stacking, no glowing AI orbs, no dense KPI boxes masquerading as social content.

### 2.2 Typography System
- **Editorial Display Font:** `Fraunces` (Google Fonts via `next/font/google`, optical-size serif, weights 400–700, variable `--font-display`). Gives headlines, **Problem of the Day**, **Discovery Feed** editorial cards, and **Master Problem Statements** the warmth and authority of a modern magazine (*The Atlantic* / *Kinfolk* meets product design studio).
- **Interface & Reading Font:** `Inter` (already loaded, variable `--font-inter`). Crisp scannability for buttons, navigation, forms, attribution, and counts.
- **Scale:**
  - Magazine Hero / Problem of the Day: `clamp(1.9rem, 3.2vw, 2.75rem)`, `font-display`, leading `1.08`, tracking `-0.025em`
  - Page Display Heading: `1.65rem–2rem`, `font-display`, leading `1.15`, tracking `-0.02em`
  - Statement Card Title: `1.125rem–1.3rem`, `font-display`, leading `1.28`
  - Feed Story Text: `0.95rem–1rem`, `font-sans`, leading `1.5`
  - UI Labels & Metadata: `0.75rem–0.8125rem`, `font-sans`, `tabular-nums` for all real counts

### 2.3 Surfaces, Spacing & Radii
- Card radius: `20px` (`rounded-[20px]`) for editorial feature cards; `16px` (`rounded-2xl`) for standard cards; `999px` for interactive pills & `"I face this too."`.
- Shadows: ultra-restrained paper elevation (`0 1px 2px rgba(23,33,27,0.03)` resting, `0 6px 20px rgba(23,33,27,0.05)` hover).
- Generous breathing room: `p-5 sm:p-6` on feature cards, `gap-5` between editorial stream cards.

### 2.4 Signature Motion Tokens (`framer-motion`)
- Spring for `"I face this too."`: `{ type: "spring", stiffness: 460, damping: 24 }` — tactile, immediate press + lime check expansion, zero gimmicky confetti.
- Editorial card reveal: subtle `opacity: 0, y: 10` → `opacity: 1, y: 0` with `duration: 0.28`, `ease: [0.22, 1, 0.36, 1]`.
- Respect `prefers-reduced-motion` (`<MotionConfig reducedMotion="user">` in root shell).

### 2.5 Epistemic & Data Integrity Badges
Every piece of content clearly declares what it is:
- **Community Story** — native user submission (preserves author & timestamp)
- **Public Signal** — attributed external Q&A/comment (original URL & author handle preserved, never counted as consenting native user)
- **Collective Problem** — 2+ real reports synthesized into a clear statement
- **AI Hypothesis** — AI-generated Startup Idea Angle or root-cause suggestion (never presented as proven demand or validated business)
- **Verified Fact** — traceable to source records

---

## 3. Navigation Architecture & Existing Route Mapping

### 3.1 Desktop Navigation Rail (Exact 10 Destinations)
| # | Label | Route | Role |
| :-: | :--- | :--- | :--- |
| 1 | **Discover** | `/home` | Primary multi-format Discovery Feed |
| 2 | **Problem of the Day** | `/problem-of-the-day` | Daily magazine-cover editorial highlight |
| 3 | **Communities** | `/communities` | Directory of Problem Statement communities |
| 4 | **Explore Problems** | `/explore` | Unified search + merged Problem Statements + link to Visual Problem Explorer |
| 5 | **Startup Opportunities** | `/opportunities` | *"What should be built next?"* opportunity cards |
| 6 | **Build & Launch** | `/launch` | Solution stories & builder launches linked to problems |
| 7 | **Get First Customers** | `/first-customers` | Flagship consent-based founder-to-reporter matching |
| 8 | **Messages** | `/messages` | Direct conversations & intro threads |
| 9 | **Saved** | `/saved` | Saved problems, communities, opportunities & digest |
| 10 | **Profile** | `/profile` | Personal identity, opt-in preferences & contributions |

Secondary utility links (cleanly tucked in a subtle `Tools` drawer at the bottom of the rail so nothing is lost or deleted):
- **Visual Problem Explorer** (`/explorer`) — also prominently linked inside **Explore Problems** and **Communities**
- **AI Intelligence** (`/intelligence`)
- **Live External Signals** (`/intelligence/external`)
- **Trending** (`/trending`)
- **Validation Lab** (`/validation`)
- **Founder Workspace** (`/workspace`)
- **Notifications** (`/notifications` — also accessible via compact bell icon in rail footer / mobile header!)
- **Organisations** (`/organisations`)
- **Moderation & Admin** (`/admin`)

### 3.2 Mobile Bottom Navigation (5 Destinations)
1. **Discover** (`/home`)
2. **Daily** (`/problem-of-the-day`)
3. **Explore** (`/explore`)
4. **Opportunities** (`/opportunities`)
5. **Profile** (`/profile`)

*(Compact mobile top header gives quick access to `Communities`, `First Customers`, `Alerts` bell with unread count, and `Share Problem` composer.)*

### 3.3 Full Existing Route Mapping
| Existing Route | Status | Mapped Redesign Experience |
| :--- | :--- | :--- |
| `/` | Upgraded | Editorial marketing landing page matching new `Fraunces` + forest/lime art direction, honest sample disclosures |
| `/home` | Upgraded | **Discover** — 5-type editorial Discovery Feed + *"I didn't know others faced this"* + inline `"I face this too."` |
| `/problem-of-the-day` | **New** | Magazine-cover daily evidence-backed problem, subproblems, AI startup angle, discussion prompt |
| `/communities` | **New** | Problem Communities directory (synthesized from live DB clusters + real merged external/native groups) |
| `/explorer` | **New** | Interactive **Visual Problem Explorer** (orbital/layered card-map connecting Problems → Subproblems → Shared Causes → Startup Idea Angles, mobile-friendly) |
| `/first-customers` | **New** | Dedicated **Get First Customers** hub: create product profile, see eligible opted-in count (no PII), send transparent intro request, recipient accept/decline inbox, beta tracking |
| `/explore` | Upgraded | Unified **Explore Problems** with natural search, category filters, merged well-defined statements, quick jump to **Visual Explorer** |
| `/clusters/[id]` | Upgraded | Individual **Problem Community** workspace (original reports, discussions, variations, workarounds, causes, solution progress, dispute control) |
| `/problems/[id]` | Upgraded | Editorial **Problem Story** detail with `"I face this too."`, opt-in toggle, replies, attribution |
| `/opportunities` | Upgraded | **"What should be built next?"** discovery grid — honest evidence strength, zero fake TAM/revenue |
| `/opportunities/[id]` | Preserved + Polished | Deep opportunity brief with link to **Get First Customers** & Validation Lab |
| `/launch` | Polished | Solution Stories & Build & Launch showcase linking directly to original Problem Statements |
| `/intelligence` | Preserved | AI semantic clustering sandbox & research overview |
| `/intelligence/external` | Preserved | Authorised external Q&A source manager (Stack Exchange, HN comments, Reddit OAuth ready) |
| `/trending` | Preserved | Real time-series trends without manufactured growth scores |
| `/validation` | Preserved | Demand validation experiment tracker |
| `/workspace` | Preserved | Founder personal workspace |
| `/messages` | Preserved | Direct conversations & consented intro threads |
| `/notifications` | Upgraded | Return-value updates + **Weekly Discovery Digest** preview |
| `/saved` | Upgraded | Saved problems, opportunities & followed communities |
| `/organisations` | Preserved | Municipal / college / NGO challenge portal |
| `/admin` | Preserved | Moderation, cluster splits/merges, dispute resolution |
| `/profile` | Preserved | User profile & explicit consent preferences for solution invitations |
| `/auth` | Preserved | Email/password + Google OAuth |
| `/legal` | Preserved | Privacy, Terms, External Attribution Policy |

---

## 4. Page-by-Page Design Specification

### 4.1 Signature Component: `FaceThisButton` (`"I face this too."`)
- Appears consistently on Problem Stories, Collective Problems, Problem of the Day, Communities, and Visual Explorer.
- Unconfirmed: soft outlined forest pill (`#FFFFFF`, border `#DDE4DA`, ink `#17211B`) with `Hand` icon and `"I face this too."`.
- Confirmed: spring-animated lime pill (`#D9F2A2`, ink `#17211B`, crisp `Check` icon) with `"You face this too"` + deduplicated `tabular-nums` count.
- Separate from likes — never mixes appreciation with lived experience.
- Offers a subtle, dismissible one-tap opt-in chip right after confirming: *"Open to hearing from builders solving this?"* (defaults to explicit choice, never forced).

### 4.2 Discover Feed (`/home`)
- Editorial masthead with greeting + calm inline composer (*"Share a problem in your own words..."*).
- Feed view tabs: `For You`, `Problem Stories`, `Collective`, `Ideas`, `Solutions` (plus `Following`).
- Interleaves **5 authentic content types** strictly from real available data (never fabricated):
  1. **Problem Story** (native post or attributed real Q&A report in human words)
  2. **Collective Problem** (2+ related reports merged with clear explanation & member voices)
  3. **Interesting Discovery** (editorial summary derived strictly from real category patterns in the current dataset — omitted if no real pattern exists)
  4. **Startup Idea Reveal** (paired problem → clearly labelled `AI Hypothesis` startup angle, with *"What needs validation"* note)
  5. **Solution Story** (real founder launches linked to problems, or honest invitation card to start the first build if zero exist)
- **"I didn't know others faced this"** horizontal editorial strip highlighting real problems across diverse everyday contexts (home & repairs, workplace, personal finance, travel, healthcare, education).
- Right contextual rail on desktop: spotlight card for **Problem of the Day**, quick jump to **Visual Problem Explorer**, and **Get First Customers** explainer for founders.

### 4.3 Problem of the Day (`/problem-of-the-day`)
- Full magazine-cover dark forest / warm cream editorial feature highlighting one evidence-backed Problem Statement selected deterministically by calendar date from real available merged/clustered problems (zero fake popularity, zero hardcoded fake stats).
- Displays: date issue number, Problem Statement (`Fraunces` display), Why it matters (derived from report count & real author count), original attributed reports, `"I face this too."` primary action, related subproblems, clearly labelled **AI Hypothesis: Possible Startup Idea**, open community discussion question, and previous issues switcher.
- Honest empty state if zero problems exist.

### 4.4 Problem Communities (`/communities`)
- Warm directory of every Problem Statement community (native clusters + auto-grouped real Problem Statements).
- Each community card shows: domain badge, `Fraunces` title, real contributor/voice count, subproblems, follow toggle, and *"Enter community"* action.
- Clicking a native cluster opens the upgraded `/clusters/[id]`; clicking a real merged external/native group opens an inline community view or `/communities/[slug]` drawer/page with original reports, variations, workarounds, AI hypothesis causes, and follow toggle.

### 4.5 Visual Problem Explorer (`/explorer`)
- Replaces dry analytics node-link diagrams with an intuitive, tactile, desktop-and-mobile-friendly **layered problem map**:
  - **Center Focal Node:** Selected Main Problem Statement (`#17211B` editorial card with `"I face this too."`).
  - **Connected Ring / Columns:**
    - *Related Subproblems* (derived from actual constituent reports)
    - *Possible Shared Causes* (explicitly tagged `AI Hypothesis` + confidence bar)
    - *Startup Idea Angle* (tagged `AI Hypothesis` + *"What needs validation"*)
    - *Related Problem Clusters* (semantic similarity explanation + confidence %)
  - Clicking any related problem smoothly re-centers the explorer using `framer-motion` `layoutId`/transition.
  - On mobile, adapts cleanly to swipeable stacked focus layers.

### 4.6 "What should be built next?" (`/opportunities`)
- Rebranded header & card design using `Fraunces` titles, real distinct confirming people counts, category, audience, geographic relevance, AI Startup Idea Angle (clearly labelled hypothesis), evidence strength badge, and validation status.
- Includes real merged Problem Statements as *discoverable candidate opportunities* alongside saved founder opportunities — zero fake TAM, zero invented revenue projections.

### 4.7 Get First Customers (`/first-customers`)
- Flagship founder workflow backed by a new server API (`/api/v1/first-customers`) with Supabase migration SQL + safe persistent local fallback:
  1. **Choose a Problem Statement & create/select your Solution Profile** (name, short summary, link/prototype, what you're offering to early users).
  2. **Audience Preview (Privacy-Safe):** Shows exact count of eligible **native opted-in users** (`consentBetaMatching` / `consentInterviews` / problem-specific opt-in) vs. non-contactable public external Q&A voices (explicitly states external contributors are **never** exposed or messaged without opting in).
  3. **Draft Transparent Introduction Request:** Founder writes honest message, marks request type (`beta_test`, `interview`, `early_access`), submits.
  4. **Recipient Consent Inbox:** Users see incoming transparent invitations and explicitly choose **Accept** or **Decline** (contact is only shared after acceptance).
  5. **Beta Progress Tracker:** Lists pending / accepted / declined counts and feedback notes without ever leaking non-consenting emails.

---

## 5. Incremental Implementation Modules

| Module | Scope | Verification |
| :---: | :--- | :--- |
| **Module 1** | Design system (`Fraunces` + `Inter`, CSS tokens, `ui.tsx` editorial primitives, animated `FaceThisButton`), `<MotionConfig>`, redesigned `AppShell` (10 desktop nav items, 5 mobile bottom nav items, clean `Tools` drawer) | `tsc`, `lint`, `build` |
| **Module 2** | Redesigned **Discover Feed** (`/home`) with 5 content types + *"I didn't know others faced this"*, new **Problem of the Day** (`/problem-of-the-day`) | `tsc`, `lint`, `build` |
| **Module 3** | New **Problem Communities** (`/communities`) + upgraded **Visual Problem Explorer** (`/explorer`) | `tsc`, `lint`, `build` |
| **Module 4** | Upgraded **Startup Opportunities** (`"What should be built next?"` on `/opportunities`) + new **Get First Customers** (`/first-customers`) with `/api/v1/first-customers` + additive Supabase migration | `tsc`, `lint`, `build` |
| **Module 5** | Landing Page editorial polish (`/`), **Weekly Discovery Digest** inside `/notifications`, full verification & git push to `origin/main` | `tsc`, `lint`, `build`, push |

---

## 6. Non-Negotiable Data & Privacy Rules
1. Zero fabricated users, reports, confirmations, testimonials, growth %, TAM, or revenue estimates.
2. Original submissions and external source URLs/attributions are always preserved intact.
3. Likes are strictly separate from `"I face this too."` lived-experience confirmations (deduplicated 1 per account).
4. AI-generated Startup Idea Angles, root causes, and cluster relationships are always labelled **AI Hypothesis** with explanations/confidence.
5. External-source contributors (Stack Exchange, HN, Reddit) are never exposed or contacted automatically; only explicitly opted-in native users can receive intro requests.
6. Incorrect cluster assignments remain disputable by users.
