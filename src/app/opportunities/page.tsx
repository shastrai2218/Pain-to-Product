"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Handshake,
  Lightbulb,
  MapPin,
  Plus,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { FaceThisButton } from "@/components/face-this-button";
import { Badge, Button, Card, EmptyState, EpistemicBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems } from "@/lib/problem-grouping";
import { STAGE_LABELS, cn } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";

export default function OpportunitiesPage() {
  const {
    store,
    currentUser,
    toggleBookmarkOpportunity,
    toggleWorkspaceOpportunity,
    toggleFollowCluster,
    toast,
    refreshFromServer,
  } = useStore();

  const [categoryFilter, setCategoryFilter] = useState("all");
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [createOpen, setCreateOpen] = useState(false);

  // Create opportunity form
  const [clusterId, setClusterId] = useState(store.clusters[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [problemSummary, setProblemSummary] = useState("");
  const [targetCustomers, setTargetCustomers] = useState("");
  const [industry, setIndustry] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/external/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { records?: ExternalSourceRecord[] } } | null) => {
        if (!active || !payload?.data?.records) return;
        setLiveSignals(
          payload.data.records.filter(
            (r) => !r.isDemo && r.isProblemSignal && Boolean(r.extractedProblemStatement)
          )
        );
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
        liveSignals,
        store.users,
        store.categories
      ),
    [store.posts, liveSignals, store.users, store.categories]
  );

  const candidateOpps = useMemo(
    () =>
      grouped.mergedGroups.filter(
        (g) => categoryFilter === "all" || g.category === categoryFilter
      ),
    [grouped.mergedGroups, categoryFilter]
  );

  const savedOpps = useMemo(
    () =>
      store.opportunities.filter(
        (o) => categoryFilter === "all" || (o.category ?? "general") === categoryFilter
      ),
    [store.opportunities, categoryFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !problemSummary.trim() || !clusterId) return;
    setCreating(true);
    try {
      const res = await fetch("/api/v1/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clusterId,
          ownerId: currentUser.id,
          title,
          problemSummary,
          targetCustomers: targetCustomers || "Affected people from cluster",
          industry: industry || "Consumer / Services",
          severity: "medium",
        }),
      });
      const payload = (await res.json()) as { error?: { message: string } };
      if (!res.ok) {
        toast("Create failed", payload.error?.message ?? "Invalid opportunity fields", "error");
        return;
      }
      await refreshFromServer();
      toast("Opportunity saved", "Added at stage 'Discovered'. No unverified claims attached.", "success");
      setTitle("");
      setProblemSummary("");
      setTargetCustomers("");
      setIndustry("");
      setCreateOpen(false);
    } catch {
      toast("Network error", "Could not save opportunity.", "error");
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppShell wide>
      <SectionHeader
        eyebrow="Startup Opportunities"
        title="What should be built next?"
        description="Real, recurring problems paired with AI-framed Startup Idea Angles. No fake TAM calculations or unverified revenue claims — validate directly with people before building."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/first-customers">
              <Button variant="lime" size="sm">
                <Handshake className="h-3.5 w-3.5" /> Get First Customers
              </Button>
            </Link>
            {store.clusters.length > 0 && (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" /> Track Opportunity
              </Button>
            )}
          </div>
        }
      />

      {/* Category Filter Pills */}
      <div className="mb-6 flex flex-wrap gap-1.5">
        <button
          onClick={() => setCategoryFilter("all")}
          className={cn(
            "rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
            categoryFilter === "all"
              ? "bg-[#17211B] text-white"
              : "border border-[#DDE4DA] bg-white text-[#4E5A51] hover:border-[#6F914F]"
          )}
        >
          All Domains
        </button>
        {Array.from(
          new Set([
            ...grouped.mergedGroups.map((g) => g.category),
            ...store.opportunities.map((o) => o.category ?? "general"),
          ])
        ).map((slug) => {
          const label = store.categories.find((c) => c.slug === slug)?.name ?? slug;
          return (
            <button
              key={slug}
              onClick={() => setCategoryFilter(slug)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer",
                categoryFilter === slug
                  ? "bg-[#17211B] text-white"
                  : "border border-[#DDE4DA] bg-white text-[#4E5A51] hover:border-[#6F914F]"
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Candidate Opportunities derived from Real Recurring Problem Statements */}
      {candidateOpps.length > 0 && (
        <section className="mb-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-medium text-[#17211B]">
              Emerging Opportunity Angles ({candidateOpps.length})
            </h2>
            <span className="text-xs text-[#69736B]">
              Grounded in attributed reports · Idea angles are AI hypotheses
            </span>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {candidateOpps.map((group) => {
              const confirmed = store.followedClusterIds.includes(group.id);
              return (
                <Card
                  key={group.id}
                  className="flex flex-col justify-between p-5 sm:p-6 transition-colors hover:border-[#C7DFB1]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="accent">{group.categoryLabel}</Badge>
                        <Badge variant="outline">Repeated Problem</Badge>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6B33] tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {group.peopleCount} distinct voices
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-[1.3rem] font-medium leading-snug text-[#17211B]">
                      {group.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[#69736B]">
                      {group.wellDefinedStatement}
                    </p>

                    <div className="mt-4 rounded-2xl border border-[#DCE6D0] bg-[#F6FAF0] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#4E6B33]">
                          <Lightbulb className="h-3.5 w-3.5" /> Startup Idea Angle
                        </span>
                        <EpistemicBadge kind="ai_hypothesis" className="px-2 py-0 text-[10px]" />
                      </div>
                      <p className="mt-1.5 text-[13.5px] font-medium leading-snug text-[#17211B]">
                        {group.startupIdea}
                      </p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-3 text-[11.5px] text-[#69736B]">
                      <span>
                        <strong className="text-[#17211B]">Evidence:</strong> {group.items.length} real reports
                      </span>
                      <span>
                        <strong className="text-[#17211B]">Validation:</strong> Needs founder interviews
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-4">
                    <FaceThisButton
                      confirmed={confirmed}
                      count={group.totalConfirmations + (confirmed ? 1 : 0)}
                      onToggle={() => toggleFollowCluster(group.id)}
                      size="sm"
                    />
                    <Link
                      href="/first-customers"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#17211B] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#25332B]"
                    >
                      Get First Customers <ArrowRight className="h-3 w-3 text-[#D9F2A2]" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Saved / Founder-Tracked Opportunities */}
      {savedOpps.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-medium text-[#17211B]">
            Tracked Founder Opportunities ({savedOpps.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {savedOpps.map((opp) => {
              const saved = store.bookmarkedOpportunityIds.includes(opp.id);
              const inWorkspace = store.workspaceOpportunityIds.includes(opp.id);
              return (
                <Card key={opp.id} className="flex flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="lime">{STAGE_LABELS[opp.stage]}</Badge>
                      <Badge variant="outline">{opp.category ?? "general"}</Badge>
                    </div>
                    <Link href={`/opportunities/${opp.id}`}>
                      <h3 className="mt-3 font-display text-xl font-medium text-[#17211B] hover:text-[#4E6B33]">
                        {opp.title}
                      </h3>
                    </Link>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#69736B]">
                      {opp.problemSummary}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#2B362F]">
                      <span>
                        <strong>Audience:</strong> {opp.targetCustomers}
                      </span>
                      {opp.geographicRelevance && (
                        <span className="inline-flex items-center gap-1 text-[#69736B]">
                          <MapPin className="h-3 w-3" /> {opp.geographicRelevance}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-3">
                    <div className="flex gap-2">
                      <Link href={`/opportunities/${opp.id}`}>
                        <Button size="sm">Investigate</Button>
                      </Link>
                      <Button
                        size="sm"
                        variant={inWorkspace ? "lime" : "outline"}
                        onClick={() => toggleWorkspaceOpportunity(opp.id)}
                      >
                        <Briefcase className="h-3.5 w-3.5" />
                        {inWorkspace ? "Saved" : "Workspace"}
                      </Button>
                    </div>
                    <button
                      onClick={() => toggleBookmarkOpportunity(opp.id)}
                      className={cn(
                        "rounded-full p-2 cursor-pointer",
                        saved ? "text-[#4E6B33]" : "text-[#69736B] hover:bg-[#EDF0EB]"
                      )}
                      aria-label="Save opportunity"
                    >
                      <Bookmark className={cn("h-4 w-4", saved && "fill-current")} />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {candidateOpps.length === 0 && savedOpps.length === 0 && (
        <EmptyState
          icon={<Lightbulb className="h-6 w-6" />}
          title="No startup opportunities match yet"
          description="Opportunities surface strictly from repeated real problems — zero fabricated market sizes or invented ideas."
          action={
            <Link href="/home">
              <Button size="sm">Explore Discover Feed</Button>
            </Link>
          }
        />
      )}

      {/* Create Opportunity Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4">
          <Card className="w-full max-w-lg p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-medium text-[#17211B]">
                Track Opportunity from Cluster
              </h2>
              <button onClick={() => setCreateOpen(false)} className="rounded-full p-1.5 hover:bg-[#EDF0EB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <select
                value={clusterId}
                onChange={(e) => setClusterId(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                required
              >
                {store.clusters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Opportunity title"
                className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
                required
              />
              <textarea
                value={problemSummary}
                onChange={(e) => setProblemSummary(e.target.value)}
                rows={3}
                placeholder="Problem statement grounded in real reports..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={targetCustomers}
                  onChange={(e) => setTargetCustomers(e.target.value)}
                  placeholder="Target audience"
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                  required
                />
                <input
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="Industry"
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={creating}>
                  {creating ? "Saving..." : "Save Opportunity"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
