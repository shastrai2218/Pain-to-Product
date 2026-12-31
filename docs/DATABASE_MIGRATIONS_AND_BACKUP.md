# Database Migration, Seeding & Backup Runbook

## 1. Local Shared Server Database (Zero Setup)

For immediate local development and cross-session testing (two different browser sessions sharing the same data), the Next.js API layer persists to a server-side file database:

- **Path:** `.data/pain-to-product.db.json` (gitignored)
- **Initialized automatically** from `src/lib/seed-data.ts` on the first API request.
- **Reset:** Call `POST /api/v1/admin/reset` (or delete `.data/pain-to-product.db.json`).

## 2. Supabase PostgreSQL + pgvector Setup

1. Create a Supabase project (or PostgreSQL 15+ with `pgvector`).
2. Set environment variables in `.env.local` (see `.env.example`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-side only — never expose to browser)
   - `DATABASE_URL`
3. Apply migrations in order:
   ```bash
   psql "$DATABASE_URL" -f supabase/migrations/20261231000001_phase1_schema.sql
   psql "$DATABASE_URL" -f supabase/migrations/20261231000002_storage_policies.sql
   ```
   Or with Supabase CLI:
   ```bash
   supabase db push
   ```
4. Seed demo data (optional, staging/dev only):
   ```bash
   npx tsx scripts/seed.ts --dry-run
   npx tsx scripts/seed.ts
   ```

## 3. Migrating Legacy `localStorage` Demo Data

- The prototype stored state in `window.localStorage` under `p2p_platform_store_v1`.
- Do **not** treat browser storage as a source of truth in production.
- Use `POST /api/v1/migration/import` with a validated snapshot payload to idempotently import posts, comments, disputes, and research notes **without overwriting existing records or deleting original submissions**.

## 4. Backup & Recovery

- **Automated backups:** Enable Supabase Point-in-Time Recovery (PITR) or daily `pg_dump`:
  ```bash
  pg_dump --format=custom --no-owner "$DATABASE_URL" > backup_$(date +%Y%m%d).dump
  ```
- **Restore verification:** Test restores quarterly into an isolated staging database using:
  ```bash
  pg_restore --clean --if-exists --dbname="$STAGING_DATABASE_URL" backup_YYYYMMDD.dump
  ```
- **Pre-migration rule:** Always take a snapshot before running destructive `ALTER TABLE` or cluster merge/split migrations.
