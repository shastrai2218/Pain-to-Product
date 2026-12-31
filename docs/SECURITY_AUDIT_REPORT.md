# Security Audit Report — Phase 10 Baseline

> Scope: Next.js API routes, headers, validation, RBAC, storage policies, FastAPI service, and data privacy.

## 1. Issues Identified & Fixed in Phase 10

| Severity | Finding | Fix Applied |
|---|---|---|
| **High** | `POST /api/v1/admin/reset` had no production safeguard — could wipe database if exposed | Blocked in `NODE_ENV=production` unless `ENABLE_DEMO_RESET=true` (`403 Forbidden`) + audit logged |
| **Medium** | Missing HTTP security headers on Next.js responses | Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and disabled `X-Powered-By` in `next.config.ts` |
| **Medium** | No rate limiting on `/api/ai/match` or `POST /api/v1/posts` | Added sliding-window rate limiter (`src/lib/security/rate-limit.ts`) returning `429` with `Retry-After` |
| **Medium** | Unsanitised user-supplied URLs (`imageUrl`, `attachments[].url`) could allow `javascript:` schemes | Added `sanitizeSafeUrl()` (allows only `http:` / `https:`) and `stripControlChars()` (`src/lib/security/sanitize.ts`) |
| **Low** | `/api/health` returned static seed counts instead of live store health | Upgraded to probe active store mode, latency, record counts, and integration booleans without exposing secrets |

## 2. Verified Controls Already in Place
- **Strict Input Validation:** Zod schemas enforce types, string lengths, and array limits on all `/api/v1/*` and `/api/ai/match` endpoints.
- **No Email Leakage:** `sanitizePublicUser()` and `GET /api/v1/store` strip all `email` fields on public responses (verified `0` leaked emails).
- **RBAC Enforcement on Server:** `PATCH /api/v1/admin/disputes/[id]`, `POST /api/v1/admin/clusters/merge`, `POST /api/v1/admin/clusters/split`, `PATCH /api/v1/external/records/[id]/review`, and `POST /api/v1/external/retention/purge` all return `403 Forbidden` for non-moderator/non-admin callers.
- **Duplicate Experience Signal Guard:** Server strictly deduplicates `(postId, userId)` confirmations.
- **Non-Native External Isolation:** External records always carry `isNativeSubmission: false` and `countsAsIndependentPerson: false`, never polluting native `problem_posts`.
- **Supabase RLS & Storage Policies:** Enabled across all 26+ tables and storage buckets in `supabase/migrations/`.
- **Zero Hardcoded Secrets:** All API keys read strictly from environment variables.

## 3. Remaining Pre-Public-Launch Security Actions (CRITICAL)
1. **Replace Demo Auth with Server-Verified Sessions (Supabase Auth JWT):** Currently RBAC endpoints accept caller identity from payload for local testing. **Before exposing to untrusted public users**, derive `actorId`/`moderatorId`/`reviewerId` strictly from the verified server session JWT cookie/header!
2. **Distributed Rate Limiting:** Replace the single-process in-memory rate limiter with Redis/Upstash in multi-instance deployments.
3. **CAPTCHA / Bot Protection:** Add Turnstile/hCaptcha on public signup & submission forms during public rollout.
4. **CSP Header:** Configure a strict Content-Security-Policy once production asset/API domains are finalised.
