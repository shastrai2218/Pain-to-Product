# Known Limitations (Honest Pre-Launch Disclosure)

1. **Client-supplied actor IDs in local demo mode:** Because real Supabase Auth JWTs are not yet connected, API routes accept optional `authorId` / `reviewerId` / `moderatorId` fields for testing multi-account workflows. **Must be replaced with server-verified session auth before public launch.**
2. **Local file database (`.data/`):** Ideal for single-node local testing and cross-tab verification, not designed for concurrent multi-instance production traffic. Switch to Supabase PostgreSQL via `supabase/migrations/`.
3. **Deterministic local AI engine:** The default `local-semantic-v2` engine works offline with zero API keys (`96.85%` pairwise accuracy, `6/6` adversarial unrelated pairs kept separate), but **4 false cluster merges** occurred on the 108-report eval set. Configure OpenAI/Gemini embeddings + LLM review for higher semantic nuance while keeping human approval required.
4. **Live Reddit API credentials unset:** Without `REDDIT_CLIENT_ID` & `REDDIT_CLIENT_SECRET`, Reddit ingestion runs with clearly labelled `demo_sample` payloads. YouTube, Google Play, and X adapters are clean stubs returning `501 NOT_IMPLEMENTED`.
5. **In-memory rate limiting:** Works on a single server process; replace with Redis/Upstash when horizontally scaled.
6. **Direct file uploads:** Current UI accepts image URLs and attachment labels; wire signed Supabase Storage uploads (`20261231000002_storage_policies.sql`) before enabling user binary uploads in production.
7. **Messaging transport:** Messages persist in the store; upgrade to Supabase Realtime or WebSockets for instant multi-device push updates.
8. **Demo dataset:** Seeded users, posts, clusters, opportunities, validation metrics, and org challenges are fictional sample records badged `Demo Data`. **Zero real traction or market validation exists yet.**
