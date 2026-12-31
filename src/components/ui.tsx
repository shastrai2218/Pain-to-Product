"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/lib/types";
import { CheckCircle2, Globe, Layers, MessageSquareQuote, Sparkles } from "lucide-react";

export function Button({
  children,
  variant = "primary",
  size = "md",
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "lime" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  return (
    <button
      {...props}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap active:scale-[0.985]",
        size === "sm" && "px-3.5 py-1.5 text-xs",
        size === "md" && "px-4 py-2 text-sm",
        size === "lg" && "px-6 py-2.5 text-sm font-semibold",
        variant === "primary" && "bg-[#17211B] text-white hover:bg-[#25332B]",
        variant === "secondary" && "bg-[#6F914F] text-white hover:bg-[#5B7840]",
        variant === "lime" && "bg-[#D9F2A2] text-[#17211B] hover:bg-[#CBE98D]",
        variant === "outline" && "bg-white border border-[#DDE4DA] text-[#17211B] hover:bg-[#EDF0EB]",
        variant === "ghost" && "text-[#69736B] hover:bg-[#EDF0EB] hover:text-[#17211B]",
        variant === "danger" && "bg-[#FCECEB] text-[#8F2D24] hover:bg-[#F7DCDA]",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Card({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        "bg-white border border-[#DDE4DA] rounded-[20px] shadow-[0_1px_2px_rgba(23,33,27,0.03)]",
        className
      )}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "neutral",
  className,
}: {
  children: React.ReactNode;
  variant?: "neutral" | "accent" | "lime" | "dark" | "warning" | "outline";
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
        variant === "neutral" && "bg-[#EDF0EB] text-[#4E5A51]",
        variant === "accent" && "bg-[#EAF1E2] text-[#4E6B33]",
        variant === "lime" && "bg-[#D9F2A2] text-[#17211B]",
        variant === "dark" && "bg-[#17211B] text-white",
        variant === "warning" && "bg-[#F9EFE0] text-[#7C5012]",
        variant === "outline" && "border border-[#DDE4DA] bg-white text-[#69736B]",
        className
      )}
    >
      {children}
    </span>
  );
}

export type EpistemicKind =
  | "community_story"
  | "public_signal"
  | "collective_problem"
  | "ai_hypothesis"
  | "verified_fact";

export function EpistemicBadge({
  kind,
  className,
}: {
  kind: EpistemicKind;
  className?: string;
}) {
  if (kind === "community_story") {
    return (
      <Badge variant="neutral" className={className}>
        <MessageSquareQuote className="h-3 w-3 text-[#6F914F]" />
        Community Story
      </Badge>
    );
  }
  if (kind === "public_signal") {
    return (
      <Badge variant="outline" className={className}>
        <Globe className="h-3 w-3 text-[#69736B]" />
        Public Q&amp;A Signal
      </Badge>
    );
  }
  if (kind === "collective_problem") {
    return (
      <Badge variant="lime" className={className}>
        <Layers className="h-3 w-3" />
        Collective Problem
      </Badge>
    );
  }
  if (kind === "ai_hypothesis") {
    return (
      <Badge variant="warning" className={className}>
        <Sparkles className="h-3 w-3" />
        AI Hypothesis
      </Badge>
    );
  }
  return (
    <Badge variant="accent" className={className}>
      <CheckCircle2 className="h-3 w-3" />
      Verified Fact
    </Badge>
  );
}

export function Avatar({
  user,
  size = "md",
  className,
}: {
  user?: Pick<UserProfile, "name" | "initials" | "avatarColor">;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const sizeClass =
    size === "xs"
      ? "h-6 w-6 text-[10px]"
      : size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-12 w-12 text-base"
      : "h-10 w-10 text-xs";
  return (
    <div
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        sizeClass,
        className
      )}
      style={{ backgroundColor: user?.avatarColor ?? "#6F914F" }}
      title={user?.name}
    >
      {user?.initials ?? "U"}
    </div>
  );
}

export function DemoBadge() {
  return (
    <span className="inline-flex items-center rounded-md border border-[#DDE4DA] bg-[#EDF0EB] px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#69736B]">
      Sample Data
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[20px] border border-dashed border-[#DDE4DA] bg-white px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EDF0EB] text-[#6F914F]">
        {icon}
      </div>
      <h3 className="font-display text-lg font-medium text-[#17211B]">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#69736B]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  badge,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-2xl">
        {eyebrow && (
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F914F]">
            {eyebrow}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-display text-[1.7rem] font-medium leading-[1.12] tracking-[-0.02em] text-[#17211B] sm:text-[2rem]">
            {title}
          </h1>
          {badge}
        </div>
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-[#69736B]">{description}</p>
        )}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
