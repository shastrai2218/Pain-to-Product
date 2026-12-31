"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  Hand,
  ExternalLink,
  Layers,
  Users,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  ShieldCheck,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, EmptyState, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems, type MergedProblemGroup } from "@/lib/problem-grouping";
import { cn } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";

export default function ExplorePage() {
  const { store, toggleFollowCluster, toast } = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [externalRecords, setExternalRecords] = useState<ExternalSourceRecord[]>([]);
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);
  const [burstId, setBurstId] = useState<string | null>(null);
  const [introGroup, setIntroGroup] = useState<MergedProblemGroup | null>(null);
  const [founderPitch, setFounderPitch] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/v1/external/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { records?: ExternalSourceRecord[] } } | null) => {
        if (!active || !payload?.data?.records) return;
        setExternalRecords(payload.data.records);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const grouped = useMemo(
    () =>
      buildUnifiedAndMergedProblems(
        store.posts,
        externalRecords,
        store.users,
        store.categories
      ),
    [store.posts, externalRecords, store.users, store.categories]
  );

  const qLower = query.trim().toLowerCase();

  const visibleMerged = useMemo(
    () =>
      grouped.mergedGroups.filter((g) => {
        if (category !== "all" && g.category !== category) return false;
        if (!qLower) return true;
        const blob = `${g.title} ${g.wellDefinedStatement} ${g.categoryLabel} ${g.items
          .map((i) => `${i.statement} ${i.authorName}`)
          .join(" ")}`.toLowerCase();
        return blob.includes(qLower);
      }),
    [grouped.mergedGroups, category, qLower]
  );

  const visibleIndividual = useMemo(
    () =>
      grouped.allStatements.filter((item) => {
        if (category !== "all" && item.category !== category) return false;
        if (!qLower) return true;
        return `${item.statement} ${item.originalText} ${item.authorName} ${item.sourceLabel}`
          .toLowerCase()
          .includes(qLower);
      }),
    [grouped.allStatements, category, qLower]
  );

  const handleDoubleTap = (id: string, alreadyVoted: boolean) => {
    setBurstId(id);
    setTimeout(() => setBurstId(null), 650);
    if (!alreadyVoted) toggleFollowCluster(id);
  };

  return (
    <AppShell wide>
      <SectionHeader
        title="Well-Defined Problem Statements"
        description="Real problems reframed into clear startup ideas. People vote if it's real — founders request consent-based intros to reach their first customers."
      />

      {/* Search bar */}
      <Card className="mb-5 p-3.5">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68746B]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search real problems (e.g., tax, travel, insurance, repair, workplace, pothole)..."
            className="w-full rounded-full border border-[#DDE4DA] bg-[#F5F6F3]/70 py-2.5 pl-10 pr-16 text-sm text-[#17211B] outline-none focus:border-[#6F914F] focus:bg-white"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-[#68746B] hover:text-[#17211B] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </Card>

      {/* Category Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-1.5">
        <button
          onClick={() => setCategory("all")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer",
            category === "all"
              ? "bg-[#17211B] text-white"
              : "border border-[#DDE4DA] bg-white text-[#68746B] hover:text-[#17211B]"
          )}
        >
          All ({grouped.allStatements.length})
        </button>
        {store.categories.map((cat) => {
          const count = grouped.allStatements.filter((s) => s.category === cat.slug).length;
          if (count === 0) return null;
          return (
            <button
              key={cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer",
                category === cat.slug
                  ? "bg-[#17211B] text-white"
                  : "border border-[#DDE4DA] bg-white text-[#68746B] hover:text-[#17211B]"
              )}
            >
              {cat.name} ({count})
            </button>
          );
        })}
      </div>

      {/* SECTION 1: Well-Defined Merged Problem Statements */}
      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#17211B]">
            <Layers className="h-4 w-4 text-[#6F914F]" />
            Merged Problem Statements ({visibleMerged.length})
          </h2>
          <span className="text-xs text-[#68746B]">
            Double-tap any card if you face this problem too
          </span>
        </div>

        {visibleMerged.length === 0 ? (
          <EmptyState
            icon={<Sparkles className="h-5 w-5" />}
            title="No merged problem statements match yet"
            description="When 2 or more people share related problems in the same area, they are automatically synthesized here."
          />
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {visibleMerged.map((group) => {
              const voted = store.followedClusterIds.includes(group.id);
              const expanded = expandedGroupId === group.id;
              return (
                <Card
                  key={group.id}
                  onDoubleClick={() => handleDoubleTap(group.id, voted)}
                  className="relative flex select-none flex-col justify-between border-[#C7DFB1] bg-[#FAFDF6] p-5 transition-colors hover:border-[#6F914F]"
                >
                  {burstId === group.id && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                      <div className="flex flex-col items-center gap-1 rounded-3xl bg-[#17211B]/85 px-6 py-4 text-white shadow-xl animate-bounce">
                        <Hand className="h-8 w-8 text-[#D9F2A2]" />
                        <span className="text-xs font-semibold">Yes, this is real</span>
                      </div>
                    </div>
                  )}

                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="lime">{group.categoryLabel}</Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4A6830]">
                        <Users className="h-3.5 w-3.5" />
                        {group.peopleCount} people · {group.items.length} reports merged
                      </span>
                    </div>

                    <h3 className="mt-3 text-[17px] font-semibold leading-snug text-[#17211B]">
                      {group.title}
                    </h3>

                    <p className="mt-2 text-[13.5px] leading-relaxed text-[#2E3A32]">
                      {group.wellDefinedStatement}
                    </p>

                    {/* Framed Startup Idea Angle */}
                    <div className="mt-3 rounded-xl border border-[#DCE6D0] bg-white px-3 py-2.5 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-[#4A6830]">
                        <Lightbulb className="h-3.5 w-3.5" /> Startup Idea Angle
                      </div>
                      <p className="mt-0.5 leading-relaxed text-[#2E3A32]">{group.startupIdea}</p>
                    </div>

                    {/* Key points extracted */}
                    <ul className="mt-3 space-y-1.5 border-t border-[#E3EBD9] pt-3 text-xs text-[#38443C]">
                      {(expanded ? group.items : group.items.slice(0, 3)).map((item) => (
                        <li key={item.id} className="flex items-start justify-between gap-2">
                          <span className="leading-snug">
                            • <strong className="text-[#17211B]">{item.authorName}:</strong>{" "}
                            {item.statement}
                          </span>
                          {item.isExternal ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 text-[#6F914F] hover:underline"
                              title="Open original post"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <Link
                              href={item.href}
                              className="shrink-0 text-[#6F914F] hover:underline"
                              title="View post"
                            >
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          )}
                        </li>
                      ))}
                    </ul>

                    {group.items.length > 3 && (
                      <button
                        type="button"
                        onClick={() => setExpandedGroupId(expanded ? null : group.id)}
                        className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#4A6830] hover:underline cursor-pointer"
                      >
                        {expanded ? (
                          <>
                            <ChevronUp className="h-3.5 w-3.5" /> Show fewer voices
                          </>
                        ) : (
                          <>
                            <ChevronDown className="h-3.5 w-3.5" /> View all {group.items.length} voices
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#E3EBD9] pt-3">
                    <button
                      onClick={() => toggleFollowCluster(group.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                        voted
                          ? "bg-[#D9F2A2] text-[#17211B]"
                          : "bg-[#17211B] text-white hover:bg-[#26352C]"
                      )}
                    >
                      <Hand className="h-3.5 w-3.5" />
                      {voted ? `Confirmed (${group.totalConfirmations + 1})` : `Yes, I face this too (${group.totalConfirmations})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIntroGroup(group)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#6F914F] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#4A6830] hover:bg-[#EAF1E2] cursor-pointer"
                    >
                      <Users className="h-3.5 w-3.5" />
                      Get First Customers ({group.peopleCount})
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 2: All Reframed Individual Problem Statements */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-[#17211B]">
          All Reframed Problem Statements ({visibleIndividual.length})
        </h2>
        {visibleIndividual.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No problem statements found"
            description="Try another search keyword, or post a new problem on the Home feed."
          />
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleIndividual.map((item) => {
              const voted = store.followedClusterIds.includes(item.id);
              const catLabel =
                store.categories.find((c) => c.slug === item.category)?.name ?? item.category;
              return (
                <Card
                  key={item.id}
                  onDoubleClick={() => handleDoubleTap(item.id, voted)}
                  className="relative flex select-none flex-col justify-between p-4 transition-colors hover:border-[#6F914F]"
                >
                  {burstId === item.id && (
                    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                      <div className="flex flex-col items-center gap-1 rounded-2xl bg-[#17211B]/85 px-4 py-3 text-white shadow-lg animate-bounce">
                        <Hand className="h-6 w-6 text-[#D9F2A2]" />
                        <span className="text-[11px] font-semibold">I face this too</span>
                      </div>
                    </div>
                  )}
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="accent">{catLabel}</Badge>
                      <span className="truncate text-[11px] text-[#68746B]">{item.sourceLabel}</span>
                    </div>
                    <h3 className="mt-2.5 text-[14.5px] font-semibold leading-snug text-[#17211B]">
                      {item.statement}
                    </h3>
                    <p className="mt-1.5 text-xs text-[#68746B]">
                      Reported by <strong className="text-[#17211B]">{item.authorName}</strong>
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#EDF0EB] pt-2.5 text-xs">
                    <button
                      onClick={() => toggleFollowCluster(item.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium cursor-pointer",
                        voted ? "bg-[#D9F2A2] text-[#17211B]" : "bg-[#F5F6F3] text-[#38443C] hover:bg-[#E7ECE4]"
                      )}
                    >
                      <Hand className="h-3 w-3" /> {voted ? "Real" : "Me too"}
                    </button>
                    {item.isExternal ? (
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#6F914F] hover:underline"
                      >
                        Source <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <Link
                        href={item.href}
                        className="inline-flex items-center gap-1 font-medium text-[#6F914F] hover:underline"
                      >
                        Open <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
      {/* Consent-First "Get First Customers" Modal */}
      {introGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4 backdrop-blur-[2px]">
          <Card className="w-full max-w-lg p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge variant="lime">First Customers Marketplace</Badge>
                <h2 className="mt-2 text-lg font-semibold text-[#17211B]">
                  Request Verified Customer Intros
                </h2>
              </div>
              <button
                onClick={() => setIntroGroup(null)}
                className="rounded-full p-1.5 text-[#68746B] hover:bg-[#EDF0EB] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 rounded-xl bg-[#F5F6F3] p-3 text-xs text-[#2E3A32]">
              <strong>Problem:</strong> {introGroup.title} ({introGroup.peopleCount} real voices confirmed)
              <div className="mt-1 text-[#4A6830]">
                <strong>Idea:</strong> {introGroup.startupIdea}
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#C7DFB1] bg-[#F8FBF3] p-3 text-[11.5px] text-[#38443C]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6830]" />
              <span>
                <strong>Privacy &amp; Consent First:</strong> We never sell or expose anyone&apos;s private contact info without consent. When you submit an intro request, affected reporters choose whether to opt in as your first beta user or paid pilot customer.
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                toast(
                  "First-customer intro requested",
                  `Sent for "${introGroup.title}". Opted-in reporters will be notified once verified.`,
                  "success"
                );
                setFounderPitch("");
                setIntroGroup(null);
              }}
              className="mt-4 space-y-3"
            >
              <textarea
                value={founderPitch}
                onChange={(e) => setFounderPitch(e.target.value)}
                rows={3}
                placeholder="Briefly describe what you're building and how it solves this problem..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
                required
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setIntroGroup(null)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Request Consent-Based Intros
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
