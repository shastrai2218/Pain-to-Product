# Pain-to-Product — API Architecture

## 1. Current Endpoints

### Next.js Route Handlers (`src/app/api/`)

| Method | Path | Auth | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | None | Liveness check + seeded demo counts |
| `POST` | `/api/ai/match` | Public (demo) | Zod (`MatchSchema`) | Returns similar posts + suggested clusters + explanation note |

### FastAPI Service (`backend/main.py`)

| Method | Path | Auth | Validation | Purpose |
|---|---|---|---|---|
| `GET` | `/health` | Public | None | Service health + active embedding model |
| `POST` | `/ai/embed` | Internal / TBD | Pydantic (`EmbedRequest`) | Generate normalized semantic embedding vector |
| `POST` | `/ai/match` | Internal / TBD | Pydantic (`MatchRequest`) | Semantic similarity retrieval and relation labeling |

## 2. Target API Conventions (`/api/v1/*`)

### Response Envelope
```json
// Success
{ "data": { ... }, "meta": { "cursor": null, "total": 33 } }

// Error
{ "error": { "code": "VALIDATION_ERROR", "message": "Title is required", "details": {} } }
```

### Planned Domain Endpoints
- **Auth & Profile:** `GET/PATCH /api/v1/me`, `GET /api/v1/users/:username` (public profile only — never returns `email`)
- **Feed & Posts:** `GET /api/v1/posts?tab=&category=&location=&cursor=`, `POST /api/v1/posts`, `POST /api/v1/posts/:id/experience`, `POST /api/v1/posts/:id/like`, `POST /api/v1/posts/:id/bookmark`, `GET/POST /api/v1/posts/:id/comments`
- **AI & Clusters:** `POST /api/v1/ai/match`, `GET /api/v1/clusters`, `GET /api/v1/clusters/:id`, `POST /api/v1/clusters/:id/disputes`, `POST /api/v1/search`
- **Opportunities & Validation:** `GET /api/v1/opportunities`, `GET /api/v1/opportunities/:id`, `GET/POST /api/v1/experiments`, `POST /api/v1/experiments/:id/responses`
- **Launch & Matching:** `GET/POST /api/v1/products`, `POST /api/v1/products/:id/upvote`, `POST /api/v1/beta-requests`, `PATCH /api/v1/beta-requests/:id`
- **Messaging & Notifications:** `GET/POST /api/v1/conversations`, `GET/POST /api/v1/conversations/:id/messages`, `GET /api/v1/notifications`, `POST /api/v1/notifications/read-all`
- **Organisations & Admin:** `GET/POST /api/v1/challenges`, `GET /api/v1/admin/disputes`, `PATCH /api/v1/admin/disputes/:id`, `GET /api/v1/admin/audit-logs`

## 3. Security Requirements (Pre-Production Checklist)

1. **Strict Input Validation:** Replace `z.array(z.any())` in `/api/ai/match` with typed Zod schemas.
2. **Authentication Middleware:** Verify JWT / session cookie on every mutating route and private read route (`/messages`, `/notifications`, `/workspace`, `/admin`).
3. **RBAC:** Enforce `system_role IN ('moderator', 'admin')` server-side for all `/api/v1/admin/*` routes.
4. **Rate Limiting:** Protect `/api/v1/ai/match`, `/api/v1/posts`, `/api/v1/auth/*`, and `/api/v1/search` using Redis / Upstash sliding window limits.
5. **CORS:** Restrict FastAPI `ALLOWED_ORIGINS` strictly to deployed web origins.
6. **File Uploads:** Validate MIME type, magic bytes, and max size before generating signed storage URLs.
7. **Privacy Projection:** Public user queries must never select or return `users.email`, `users.password_hash`, or private contact fields unless explicit consent is recorded and accepted.
