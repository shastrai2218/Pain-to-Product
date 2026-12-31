# Test Report — Phase 10 QA Baseline

## 1. Automated Static Checks
| Check | Result |
|---|---|
| `npx tsc --noEmit` | **PASS** (0 errors) |
| `npm run lint` (ESLint) | **PASS** (0 errors, 0 warnings) |
| `npm run build` (Next.js 16 Turbopack) | **PASS** (all routes compiled & prerendered) |
| `python -m py_compile backend/ai_engine.py backend/main.py` | **PASS** |

## 2. AI Clustering Quality Evaluation (`backend/eval_clustering.py`)
- Dataset: **108 varied problem reports** across 12 domains (**5,778 pairs**) + **6 adversarial shared-keyword unrelated pairs**
- Precision: **`0.7803`**
- Recall: **`0.8056`**
- Classification Accuracy: **`0.9685`**
- False Positives: **`98`**
- False Cluster Merges: **`4`** *(human review required below `0.78`)*
- Adversarial Shared-Keyword Unrelated Pairs Passed: **`6/6`**

## 3. End-to-End API & Multi-Account Journey Results
| Workflow | Result | Notes |
|---|---|---|
| Health & readiness (`GET /api/health`) | **PASS** | Returns live DB mode, counts, latency, integration flags |
| Registration / login (local demo flow) | **PASS** | Note: Supabase Auth required before public launch |
| Problem submission + cross-session visibility | **PASS** | Verified User A creates → User B reads |
| Feed filtering & pagination (`tab`, `category`, `limit`) | **PASS** | Returns accurate `meta.total` |
| Duplicate experience prevention | **PASS** | Repeat confirm from same account blocked |
| Likes separate from experience confirmations | **PASS** | Tracked in independent counters |
| Comments, nested replies, bookmarks, shares | **PASS** | Persisted across server reads |
| Notifications & `@mentions` | **PASS** | 3 notifications delivered to User A |
| Content reporting | **PASS** | Stored in moderation reports queue |
| AI semantic matching (`/api/ai/match`) | **PASS** | Drinking water query returned relevant clusters |
| Cluster dispute + moderator RBAC (`403` non-admin) | **PASS** | Non-admin blocked cleanly |
| External intelligence (Reddit ingestion, dedup, review, non-native flags, purge) | **PASS** | 10/10 workflow checks passed; native feed unpolluted |
| Opportunity creation & manual stage progression | **PASS** | 5/5 checks passed; always starts at `discovered` |
| Privacy (zero leaked emails on `/api/v1/store`) | **PASS** | `0` leaked emails |
| Rate limiting (`429`) & URL sanitisation | **PASS** | Verified in Phase 10 QA script |

## 4. Not Yet Automated (Pre-Public-Launch)
- Full headless browser E2E suite (Playwright) across mobile/desktop viewports.
- Live Supabase Auth OAuth & email-verification delivery tests.
- Live Reddit OAuth token fetch tests (requires real `REDDIT_CLIENT_ID` / `REDDIT_CLIENT_SECRET`).
