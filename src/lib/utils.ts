import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function timeAgo(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]}`;
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const STAGE_LABELS: Record<string, string> = {
  discovered: "Discovered",
  repeated_problem: "Repeated Problem",
  research_underway: "Research Underway",
  demand_tested: "Demand Testing",
  commercially_tested: "Commercially Tested",
};

export const PRODUCT_STAGE_LABELS: Record<string, string> = {
  concept: "Concept",
  prototype: "Prototype",
  private_beta: "Private Beta",
  public_launch: "Public Launch",
};

export const POST_TYPE_LABELS: Record<string, string> = {
  problem: "Problem Report",
  discussion: "Discussion",
  solution: "Solution Proposal",
  founder_update: "Founder Update",
  validation_request: "Validation Request",
  product_announcement: "Launch",
};

export const RELATION_LABELS: Record<string, string> = {
  duplicate: "Probable Duplicate",
  shared_root_cause: "Shared Root Cause",
  related_symptom: "Related Symptom",
};
