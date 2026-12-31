import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { apiError, apiOk } from "@/lib/db/http";
import { sanitizeSafeUrl } from "@/lib/security/sanitize";

export interface StoredIntroRequest {
  id: string;
  founderName: string;
  productName: string;
  productSummary: string;
  demoUrl?: string;
  problemRef: string;
  problemTitle: string;
  requestType: "beta_test" | "interview" | "early_access";
  message: string;
  eligibleOptedInCount: number;
  externalVoicesCount: number;
  status: "pending" | "accepted" | "declined";
  feedbackNote?: string;
  createdAt: string;
  respondedAt?: string;
}

interface FirstCustomersDb {
  requests: StoredIntroRequest[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "first-customers.db.json");

function readDb(): FirstCustomersDb {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return { requests: [] };
    }
    const raw = fs.readFileSync(DB_PATH, "utf-8");
    const parsed = JSON.parse(raw) as FirstCustomersDb;
    return { requests: Array.isArray(parsed.requests) ? parsed.requests : [] };
  } catch {
    return { requests: [] };
  }
}

function writeDb(db: FirstCustomersDb): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

const CreateRequestSchema = z.object({
  founderName: z.string().trim().min(2).max(80),
  productName: z.string().trim().min(2).max(80),
  productSummary: z.string().trim().min(10).max(500),
  demoUrl: z.string().trim().max(300).optional(),
  problemRef: z.string().trim().min(1).max(120),
  problemTitle: z.string().trim().min(3).max(200),
  requestType: z.enum(["beta_test", "interview", "early_access"]),
  message: z.string().trim().min(12).max(800),
  eligibleOptedInCount: z.number().int().min(0).max(100000),
  externalVoicesCount: z.number().int().min(0).max(100000),
});

const RespondSchema = z.object({
  id: z.string().trim().min(1),
  status: z.enum(["accepted", "declined"]),
  feedbackNote: z.string().trim().max(400).optional(),
});

export async function GET() {
  try {
    const db = readDb();
    return apiOk({ requests: db.requests });
  } catch {
    return apiError("READ_FAILED", "Could not load intro requests", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const parsed = CreateRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError(
        "VALIDATION_ERROR",
        "Please complete all required intro request fields.",
        400,
        parsed.error.flatten()
      );
    }

    const safeDemoUrl = sanitizeSafeUrl(parsed.data.demoUrl);

    const record: StoredIntroRequest = {
      id: `intro-${crypto.randomUUID().slice(0, 8)}`,
      founderName: parsed.data.founderName,
      productName: parsed.data.productName,
      productSummary: parsed.data.productSummary,
      demoUrl: safeDemoUrl,
      problemRef: parsed.data.problemRef,
      problemTitle: parsed.data.problemTitle,
      requestType: parsed.data.requestType,
      message: parsed.data.message,
      eligibleOptedInCount: parsed.data.eligibleOptedInCount,
      externalVoicesCount: parsed.data.externalVoicesCount,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    const db = readDb();
    db.requests = [record, ...db.requests];
    writeDb(db);
    return apiOk(record, 201);
  } catch {
    return apiError("WRITE_FAILED", "Could not save intro request", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const parsed = RespondSchema.safeParse(await req.json());
    if (!parsed.success) {
      return apiError("VALIDATION_ERROR", "Invalid response payload", 400, parsed.error.flatten());
    }
    const db = readDb();
    const target = db.requests.find((r) => r.id === parsed.data.id);
    if (!target) {
      return apiError("NOT_FOUND", "Intro request not found", 404);
    }
    target.status = parsed.data.status;
    if (parsed.data.feedbackNote) target.feedbackNote = parsed.data.feedbackNote;
    target.respondedAt = new Date().toISOString();
    writeDb(db);
    return apiOk(target);
  } catch {
    return apiError("WRITE_FAILED", "Could not update intro request", 500);
  }
}
