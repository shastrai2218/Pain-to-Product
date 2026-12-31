"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  AlertTriangle,
  FlaskConical,
  Plus,
  X,
  ArrowRight,
  MapPin,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, EmptyState, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { STAGE_LABELS, cn } from "@/lib/utils";
import type { OpportunityStage } from "@/lib/types";

type DiscoveryTab =
  | "discover"
  | "trending"
  | "recent"
  | "research_underway"
  | "demand_tested"
  | "commercially_tested";

const TABS: { id: DiscoveryTab; label: string }[] = [
  { id: "discover", label: "Discover" },
  { id: "trending", label: "Trending" },
  { id: "recent", label: "Recently Discovered" },
  { id: "research_underway", label: "Research Underway" },
  { id: "demand_tested", label: "Demand Testing" },
  { id: "commercially_tested", label: "Commercially Tested" },
];

export default function OpportunitiesPage() {
  const {
    store,
    currentUser,
    toggleBookmarkOpportunity,
    toggleWorkspaceOpportunity,
    toast,
    refreshFromServer,
  } = useStore();

  const [tab, setTab] = useState<DiscoveryTab>("discover");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [locationFilter, setLocationFilter] = useState("all");
  const [evidenceFilter, setEvidenceFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState<OpportunityStage | "all">("all");
  const [createOpen, setCreateOpen] = useState(false);

  // Create opportunity form state
  const [clusterId, setClusterId] = useState(store.clusters[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [problemSummary, setProblemSummary] = useState("");
  const [targetCustomers, setTargetCustomers] = useState("");
  const [industry, setIndustry] = useState("");
  const [severity, setSeverity] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [geographicRelevance, setGeographicRelevance] = useState("");
  const [workaroundsText, setWorkaroundsText] = useState("");
  const [solutionsText, setSolutionsText] = useState("");
  const [businessModelsText, setBusinessModelsText] = useState("");
  const [creating, setCreating] = useState(false);

  const locations = useMemo(() => {
    const set = new Set<string>();
    store.opportunities.forEach((o) => {
      if (o.geographicRelevance) set.add(o.geographicRelevance);
      const cl = store.clusters.find((c) => c.id === o.clusterId);
      cl?.memberships.forEach((m) => {
        const loc = store.posts.find((p) => p.id === m.postId)?.location;
        if (loc) set.add(loc.split(",").pop()?.trim() ?? loc);
      });
    });
    return Array.from(set).sort();
  }, [store.opportunities, store.clusters, store.posts]);

  const filtered = useMemo(() => {
    let list = store.opportunities.map((opp) => {
      const cluster = opp.clusterId ? store.clusters.find((c) => c.id === opp.clusterId) : undefined;
      const category = opp.category ?? cluster?.category ?? "general";
      const evidenceLevel = opp.evidenceLevel ?? cluster?.evidenceLevel ?? "user_reports";
      const reportsCount = cluster?.memberships.length ?? 0;
      const postLocs = (cluster?.memberships ?? [])
        .map((m) => store.posts.find((p) => p.id === m.postId)?.location ?? "")
        .join(" ");
      return { opp, cluster, category, evidenceLevel, reportsCount, geoBlob: `${opp.geographicRelevance ?? ""} ${opp.targetCustomers} ${postLocs}` };
    });

    if (tab === "research_underway") list = list.filter((x) => x.opp.stage === "research_underway");
    if (tab === "demand_tested") list = list.filter((x) => x.opp.stage === "demand_tested");
    if (tab === "commercially_tested") list = list.filter((x) => x.opp.stage === "commercially_tested");
    if (stageFilter !== "all") list = list.filter((x) => x.opp.stage === stageFilter);
    if (categoryFilter !== "all") list = list.filter((x) => x.category === categoryFilter);
    if (evidenceFilter !== "all") list = list.filter((x) => x.evidenceLevel === evidenceFilter);
    if (locationFilter !== "all") {
      list = list.filter((x) => x.geoBlob.toLowerCase().includes(locationFilter.toLowerCase()));
    }

    if (tab === "recent") {
      list.sort((a, b) => new Date(b.opp.createdAt).getTime() - new Date(a.opp.createdAt).getTime());
    } else if (tab === "trending") {
      list.sort(
        (a, b) =>
          b.opp.interestedUserIds.length + b.reportsCount - (a.opp.interestedUserIds.length + a.reportsCount)
      );
    }

    return list;
  }, [store.opportunities, store.clusters, store.posts, tab, stageFilter, categoryFilter, evidenceFilter, locationFilter]);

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
          targetCustomers: targetCustomers || "Affected segment from cluster",
          industry: industry || "Civic / Consumer",
          severity,
          geographicRelevance: geographicRelevance || undefined,
          existingWorkarounds: workaroundsText.split(",").map((s) => s.trim()).filter(Boolean),
          potentialSolutions: solutionsText.split(",").map((s) => s.trim()).filter(Boolean),
          businessModelHypotheses: businessModelsText.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      const payload = (await res.json()) as { error?: { message: string } };
      if (!res.ok) {
        toast("Create failed", payload.error?.message ?? "Invalid opportunity fields", "error");
        return;
      }
      await refreshFromServer();
      toast("Opportunity created", "Added at stage 'Discovered' and linked to your Founder Workspace.", "success");
      setTitle("");
      setProblemSummary("");
      setTargetCustomers("");
      setIndustry("");
      setGeographicRelevance("");
      setWorkaroundsText("");
      setSolutionsText("");
      setBusinessModelsText("");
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
        title="Opportunities Marketplace"
        description="Turn clustered problems into tracked founder opportunities. Stages never auto-validate — no invented market sizes or revenue estimates."
        badge={<DemoBadge />}
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/validation">
              <Button variant="outline" size="sm">
                <FlaskConical className="h-3.5 w-3.5" /> Validation Lab
              </Button>
            </Link>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Create Opportunity
            </Button>
          </div>
        }
      />

      {/* Discovery Tabs */}
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-2xl border border-[#DDE4DA] bg-white p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              tab === t.id ? "bg-[#17211B] text-white" : "text-[#68746B] hover:bg-[#EDF0EB]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-2 text-xs outline-none"
          aria-label="Filter by category"
        >
          <option value="all">All Categories</option>
          {store.categories.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>

        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-2 text-xs outline-none"
          aria-label="Filter by location"
        >
          <option value="all">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>

        <select
          value={stageFilter}
          onChange={(e) => setStageFilter(e.target.value as OpportunityStage | "all")}
          className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-2 text-xs outline-none"
          aria-label="Filter by stage"
        >
          <option value="all">All Stages</option>
          {Object.entries(STAGE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>

        <select
          value={evidenceFilter}
          onChange={(e) => setEvidenceFilter(e.target.value)}
          className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-2 text-xs outline-none"
          aria-label="Filter by evidence level"
        >
          <option value="all">All Evidence Levels</option>
          <option value="user_reports">User Reports</option>
          <option value="mixed">Mixed Evidence</option>
          <option value="verified_research">Verified Research</option>
        </select>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="No opportunities match your filters"
          description="Try resetting filters or create a new opportunity directly from any problem cluster."
          action={<Button size="sm" onClick={() => setCreateOpen(true)}>Create Opportunity</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map(({ opp, cluster, category, evidenceLevel, reportsCount }) => {
            const saved = store.bookmarkedOpportunityIds.includes(opp.id);
            const inWorkspace = store.workspaceOpportunityIds.includes(opp.id);
            return (
              <Card key={opp.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="lime">{STAGE_LABELS[opp.stage]}</Badge>
                      <Badge variant="accent">{category}</Badge>
                      {opp.severity && <Badge variant="outline">Severity: {opp.severity}</Badge>}
                    </div>
                    <Badge variant="neutral">{evidenceLevel.replace("_", " ")}</Badge>
                  </div>

                  <Link href={`/opportunities/${opp.id}`} className="group block">
                    <h2 className="mt-3 text-base font-semibold text-[#17211B] group-hover:text-[#4A6830]">
                      {opp.title}
                    </h2>
                  </Link>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#68746B]">
                    {opp.problemSummary}
                  </p>

                  <div className="mt-3 space-y-1.5 text-xs text-[#38443C]">
                    <div>
                      <strong className="text-[#17211B]">Target audience:</strong> {opp.targetCustomers}
                    </div>
                    {opp.geographicRelevance && (
                      <div className="inline-flex items-center gap-1 text-[#68746B]">
                        <MapPin className="h-3 w-3" /> {opp.geographicRelevance}
                      </div>
                    )}
                    {cluster && (
                      <div>
                        <strong className="text-[#17211B]">Source cluster:</strong>{" "}
                        <Link href={`/clusters/${cluster.id}`} className="text-[#6F914F] hover:underline">
                          {cluster.title}
                        </Link>{" "}
                        <span className="text-[#68746B]">({reportsCount} reports)</span>
                      </div>
                    )}
                    <div className="rounded-xl bg-[#F5F6F3] px-3 py-2 text-[11px] text-[#68746B]">
                      <AlertTriangle className="mr-1 inline h-3 w-3 text-[#8A5A17]" />
                      {opp.evidenceNote}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-3">
                  <div className="flex items-center gap-1.5">
                    <Link href={`/opportunities/${opp.id}`}>
                      <Button size="sm" variant="primary">
                        Investigate <ArrowRight className="h-3 w-3" />
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant={inWorkspace ? "lime" : "outline"}
                      onClick={() => toggleWorkspaceOpportunity(opp.id)}
                    >
                      <Briefcase className="h-3.5 w-3.5" />
                      {inWorkspace ? "In Workspace" : "Workspace"}
                    </Button>
                  </div>
                  <button
                    onClick={() => toggleBookmarkOpportunity(opp.id)}
                    className={cn(
                      "rounded-xl p-1.5 cursor-pointer",
                      saved ? "text-[#6F914F]" : "text-[#68746B] hover:bg-[#EDF0EB]"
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
      )}

      {/* Create Opportunity Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#DDE4DA] bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#17211B]">Create Opportunity from Cluster</h2>
                <p className="text-xs text-[#68746B]">
                  Always starts at stage <strong>Discovered</strong>. Do not enter fabricated market sizes or revenue claims.
                </p>
              </div>
              <button onClick={() => setCreateOpen(false)} className="rounded-lg p-1.5 hover:bg-[#EDF0EB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[#68746B]">Master Problem Cluster</label>
                <select
                  value={clusterId}
                  onChange={(e) => setClusterId(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                  required
                >
                  {store.clusters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} ({c.memberships.length} reports)
                    </option>
                  ))}
                </select>
              </div>

              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Opportunity title (e.g., Geo-tagged drain maintenance log for RWAs)"
                className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
                required
              />

              <textarea
                value={problemSummary}
                onChange={(e) => setProblemSummary(e.target.value)}
                rows={3}
                placeholder="Problem statement grounded in linked reports..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
                required
              />

              <div className="grid gap-2.5 sm:grid-cols-3">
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
                  placeholder="Industry (e.g., CivicTech)"
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                  required
                />
                <select
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as typeof severity)}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                >
                  <option value="low">Severity: Low</option>
                  <option value="medium">Severity: Medium</option>
                  <option value="high">Severity: High</option>
                  <option value="critical">Severity: Critical</option>
                </select>
              </div>

              <input
                value={geographicRelevance}
                onChange={(e) => setGeographicRelevance(e.target.value)}
                placeholder="Geographic relevance (e.g., Pune, Mumbai, Maharashtra)"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
              />

              <div className="grid gap-2.5 sm:grid-cols-3">
                <input
                  value={workaroundsText}
                  onChange={(e) => setWorkaroundsText(e.target.value)}
                  placeholder="Existing workarounds (comma-sep)"
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                />
                <input
                  value={solutionsText}
                  onChange={(e) => setSolutionsText(e.target.value)}
                  placeholder="Potential solutions (comma-sep)"
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                />
                <input
                  value={businessModelsText}
                  onChange={(e) => setBusinessModelsText(e.target.value)}
                  placeholder="Business model hypotheses"
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={creating}>
                  {creating ? "Saving..." : "Create Opportunity"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
