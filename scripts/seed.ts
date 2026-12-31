/**
 * Safe idempotent demo-data seeder for the local shared server database.
 * Usage:
 *   node --experimental-strip-types scripts/seed.ts --dry-run
 *   node --experimental-strip-types scripts/seed.ts
 *
 * For Supabase PostgreSQL production seeding, run after applying
 * supabase/migrations/20261231000001_phase1_schema.sql.
 */
import fs from "node:fs";
import path from "node:path";
import { INITIAL_STORE } from "../src/lib/seed-data.ts";

const dryRun = process.argv.includes("--dry-run");
const dbDir = path.join(process.cwd(), ".data");
const dbFile = path.join(dbDir, "pain-to-product.db.json");

console.log("Pain-to-Product Seed Summary:");
console.log({
  users: INITIAL_STORE.users.length,
  categories: INITIAL_STORE.categories.length,
  posts: INITIAL_STORE.posts.length,
  clusters: INITIAL_STORE.clusters.length,
  opportunities: INITIAL_STORE.opportunities.length,
  experiments: INITIAL_STORE.experiments.length,
  products: INITIAL_STORE.products.length,
  challenges: INITIAL_STORE.challenges.length,
  disputes: INITIAL_STORE.disputes.length,
  target: dbFile,
  dryRun,
});

if (!dryRun) {
  if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });
  fs.writeFileSync(dbFile, JSON.stringify(INITIAL_STORE, null, 2), "utf-8");
  console.log("Seeded local shared server database successfully.");
}
