"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Globe,
  Play,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
  CopyCheck,
  Filter,
  Settings2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, EmptyState, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { RELATION_LABELS, cn, timeAgo } from "@/lib/utils";
import type {
  ExternalSourceConfig,
  ExternalSourceRecord,
  IngestionJob,
} from "@/lib/external/types";

interface OverviewResponse {
  sources: ExternalSourceConfig[];
  jobs: IngestionJob[];
  records: ExternalSourceRecord[];
  stats: {
    totalRecords: number;
    pendingReview: number;
    approved: number;
    duplicatesCaught: number;
    filteredIrrelevant: number;
  };
  liveCredentialsConfigured: Record<string, boolean>;
}

export default function ExternalIntelligencePage() {
  const { store, currentUser, toast } = useStore();
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [ingesting, setIngesting] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [sourceFilter, setSourceFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showConfig, setShowConfig] = useState(false);

  const [subredditsInput, setSubredditsInput] = useState("pune, bangalore, india");
  const [keywordsInput, setKeywordsInput] = useState("drainage, sewage, deposit, mandi, cold storage, water");
  const [retentionDays, setRetentionDays] = useState(30);
  const [includeComments, setIncludeComments] = useState(true);
  const [clusterOverride, setClusterOverride] = useState<Record<string, string>>({});

  const loadOverview = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (sourceFilter !== "all") params.set("source", sourceFilter);
      if (statusFilter === "duplicate" || statusFilter === "filtered_irrelevant") {
        params.set("processingStatus", statusFilter);
      } else if (statusFilter !== "all") {
        params.set("reviewStatus", statusFilter);
      }
      const res = await fetch(`/api/v1/external/overview?${params.toString()}`, { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load");
      const payload = (await res.json()) as { data: OverviewResponse };
      setData(payload.data);
      const reddit = payload.data.sources.find((s) => s.sourceType === "reddit");
      if (reddit) {
        setSubredditsInput(reddit.subreddits.join(", "));
        setKeywordsInput(reddit.keywords.join(", "));
        setRetentionDays(reddit.retentionDays);
        setIncludeComments(reddit.includeComments);
      }
    } catch {
      toast("Load error", "Could not fetch external intelligence overview.", "error");
    } finally {
      setLoading(false);
    }
  }, [sourceFilter, statusFilter, toast]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadOverview();
    });
    return () => {
      active = false;
    };
  }, [loadOverview]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const res = await fetch("/api/v1/external/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceId: "src-reddit-main",
          subreddits: subredditsInput.split(",").map((s) => s.trim()).filter(Boolean),
          keywords: keywordsInput.split(",").map((k) => k.trim()).filter(Boolean),
          includeComments,
          retentionDays: Number(retentionDays) || 30,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      toast("Source updated", "Reddit monitoring configuration saved.", "success");
      setShowConfig(false);
      await loadOverview();
    } catch {
      toast("Save failed", "Could not update source settings.", "error");
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRunIngestion = async (sourceId = "src-reddit-main", label = "Reddit") => {
    setIngesting(true);
    try {
      const res = await fetch("/api/v1/external/ingest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sourceId,
          triggerMode: "manual",
          triggeredBy: currentUser.id,
        }),
      });
      const payload = (await res.json()) as {
        data?: { job: IngestionJob };
        error?: { message: string };
      };
      if (!res.ok || !payload.data) {
        toast("Ingestion failed", payload.error?.message ?? "Unexpected error", "error");
        return;
      }
      const j = payload.data.job;
      toast(
        `${label} ingestion complete (${j.executionMode})`,
        `Fetched ${j.fetchedCount} · Relevant ${j.relevantCount} · Duplicates ${j.duplicateCount} · Filtered ${j.filteredCount}`,
        "success"
      );
      await loadOverview();
    } catch {
      toast("Ingestion error", "Failed to execute ingestion job.", "error");
    } finally {
      setIngesting(false);
    }
  };

  const handleReview = async (recordId: string, decision: "approve" | "reject" | "delete") => {
    try {
      const res = await fetch(`/api/v1/external/records/${encodeURIComponent(recordId)}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reviewerId: currentUser.id,
          decision,
          clusterId: clusterOverride[recordId] || undefined,
        }),
      });
      const payload = (await res.json()) as { error?: { message: string } };
      if (!res.ok) {
        toast("Action blocked", payload.error?.message ?? "Review failed", "error");
        return;
      }
      toast(
        decision === "delete" ? "Record deleted" : `Signal ${decision}d`,
        decision === "approve"
          ? "Published as external intelligence with preserved attribution."
          : "Updated external review status.",
        "success"
      );
      await loadOverview();
    } catch {
      toast("Review error", "Could not update external record.", "error");
    }
  };

  const handlePurge = async () => {
    try {
      const res = await fetch("/api/v1/external/retention/purge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moderatorId: currentUser.id }),
      });
      const payload = (await res.json()) as { data?: { purgedCount: number }; error?: { message: string } };
      if (!res.ok) {
        toast("Purge blocked", payload.error?.message ?? "Failed", "error");
        return;
      }
      toast("Retention check complete", `Purged ${payload.data?.purgedCount ?? 0} expired records.`, "success");
      await loadOverview();
    } catch {
      toast("Purge failed", "Could not run retention cleanup.", "error");
    }
  };

  const redditLive = Boolean(data?.liveCredentialsConfigured?.reddit);

  return (
    <AppShell wide>
      <div className="mb-3">
        <Link
          href="/intelligence"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68746B] hover:text-[#17211B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Problem Intelligence
        </Link>
      </div>

      <SectionHeader
        title="External Intelligence"
        description="Discover public problem signals from authorised platforms with strict attribution, deduplication, semantic matching, and human review."
        badge={redditLive ? <Badge variant="accent">Reddit OAuth Connected</Badge> : <DemoBadge />}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowConfig((v) => !v)}>
              <Settings2 className="h-3.5 w-3.5" /> Configure
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => handleRunIngestion("src-se-live", "Stack Exchange")}
              disabled={ingesting}
            >
              {ingesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Fetch Real Problems (SE)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleRunIngestion("src-hn-live", "HN Pain Comments")}
              disabled={ingesting}
            >
              {ingesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Fetch HN Pain Comments
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleRunIngestion("src-reddit-main", "Reddit")}
              disabled={ingesting}
            >
              {ingesting ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Run Reddit Ingestion
            </Button>
          </div>
        }
      />

      {/* Policy & Non-Native Safeguard Notice */}
      <Card className="mb-5 border-[#C7DFB1] bg-[#F8FBF3] p-4">
        <div className="flex items-start gap-2.5 text-xs text-[#2E3A32]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#4A6830]" />
          <div>
            <strong className="text-[#17211B]">Independent Source & Compliance Guarantee:</strong>{" "}
            Imported records are <strong>never</strong> displayed as native Pain-to-Product submissions,
            preserve original URLs and authors, and duplicates are excluded from unique affected-people counts.
            {!redditLive && (
              <span className="ml-1 text-[#68746B]">
                Set <code className="rounded bg-white px-1 py-0.5 text-[10.5px]">REDDIT_CLIENT_ID</code> &{" "}
                <code className="rounded bg-white px-1 py-0.5 text-[10.5px]">REDDIT_CLIENT_SECRET</code>{" "}
                in <code className="rounded bg-white px-1 py-0.5 text-[10.5px]">.env.local</code> for live Reddit OAuth API fetching.
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Card className="p-3.5">
          <div className="text-[11px] text-[#68746B]">Total Records</div>
          <div className="mt-1 text-xl font-semibold tabular-nums">{data?.stats.totalRecords ?? 0}</div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] text-[#68746B]">Needs Review</div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-[#8A5A17]">{data?.stats.pendingReview ?? 0}</div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] text-[#68746B]">Approved</div>
          <div className="mt-1 text-xl font-semibold tabular-nums text-[#4A6830]">{data?.stats.approved ?? 0}</div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] text-[#68746B]">Duplicates Caught</div>
          <div className="mt-1 text-xl font-semibold tabular-nums">{data?.stats.duplicatesCaught ?? 0}</div>
        </Card>
        <Card className="p-3.5">
          <div className="text-[11px] text-[#68746B]">Filtered Noise</div>
          <div className="mt-1 text-xl font-semibold tabular-nums">{data?.stats.filteredIrrelevant ?? 0}</div>
        </Card>
      </div>

      {/* Collapsible Reddit Config */}
      {showConfig && (
        <Card className="mb-5 p-5">
          <h2 className="mb-3 text-sm font-semibold text-[#17211B]">Reddit Source Configuration</h2>
          <form onSubmit={handleSaveConfig} className="grid gap-3 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#68746B]">
                Subreddits (comma-separated)
              </label>
              <input
                value={subredditsInput}
                onChange={(e) => setSubredditsInput(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#68746B]">
                Monitored Keywords
              </label>
              <input
                value={keywordsInput}
                onChange={(e) => setKeywordsInput(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#68746B]">
                Data Retention (days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={retentionDays}
                onChange={(e) => setRetentionDays(Number(e.target.value))}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
              />
            </div>
            <div className="flex items-end gap-4 pb-1.5">
              <label className="flex items-center gap-2 text-xs text-[#38443C]">
                <input
                  type="checkbox"
                  checked={includeComments}
                  onChange={(e) => setIncludeComments(e.target.checked)}
                />
                Extract relevant comments (where permitted)
              </label>
            </div>
            <div className="flex flex-wrap justify-between gap-2 pt-2 md:col-span-2">
              <Button type="button" variant="outline" size="sm" onClick={handlePurge}>
                <Trash2 className="h-3.5 w-3.5" /> Run Retention Purge
              </Button>
              <div className="flex gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowConfig(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={savingConfig}>
                  {savingConfig ? "Saving..." : "Save Configuration"}
                </Button>
              </div>
            </div>
          </form>
        </Card>
      )}

      {/* Adapters Status Row */}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {data?.sources.map((src) => (
          <Card key={src.id} className="p-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                <Globe className="h-3.5 w-3.5 text-[#6F914F]" />
                {src.sourceType.replace("_", " ").toUpperCase()}
              </span>
              <Badge variant={src.isImplemented ? "lime" : "outline"}>
                {src.isImplemented ? "Active" : "Adapter Ready"}
              </Badge>
            </div>
            <p className="mt-1.5 line-clamp-2 text-[11px] text-[#68746B]">{src.requiresApprovalNote}</p>
            <div className="mt-2 text-[10.5px] text-[#68746B]">
              Retention: {src.retentionDays}d · Cron: <code className="font-mono">{src.scheduleCron}</code>
            </div>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-[#68746B]">
            <Filter className="h-3.5 w-3.5" /> Status:
          </span>
          {[
            ["all", "All"],
            ["pending", "Pending Review"],
            ["approved", "Approved"],
            ["duplicate", "Duplicates"],
            ["filtered_irrelevant", "Filtered Noise"],
            ["rejected", "Rejected"],
          ].map(([val, label]) => (
            <button
              key={val}
              onClick={() => setStatusFilter(val)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
                statusFilter === val
                  ? "bg-[#17211B] text-white"
                  : "border border-[#DDE4DA] bg-white text-[#68746B]"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-1.5 text-xs outline-none"
          aria-label="Filter by source"
        >
          <option value="all">All Sources</option>
          <option value="stack_exchange">Stack Exchange (Live)</option>
          <option value="hacker_news">HN Pain Comments (Live)</option>
          <option value="reddit">Reddit</option>
          <option value="youtube">YouTube (stub)</option>
          <option value="google_play">Google Play (stub)</option>
          <option value="x">X (stub)</option>
        </select>
      </div>

      {/* External Signal Cards */}
      <section className="mb-6 space-y-3">
        {loading ? (
          <Card className="p-8 text-center text-xs text-[#68746B]">Loading external intelligence...</Card>
        ) : !data || data.records.length === 0 ? (
          <EmptyState
            icon={<Globe className="h-5 w-5" />}
            title="No external signals match this filter"
            description="Run Reddit Ingestion or switch your status filter to review pending signals."
          />
        ) : (
          data.records.map((rec) => (
            <Card key={rec.id} className="p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="dark">EXTERNAL · {rec.attribution.platform.toUpperCase()}</Badge>
                  <Badge variant="outline">{rec.attribution.communityName}</Badge>
                  <Badge variant="neutral">{rec.recordKind}</Badge>
                  {rec.processingStatus === "duplicate" && (
                    <Badge variant="warning">
                      <CopyCheck className="h-3 w-3" /> Duplicate (not counted)
                    </Badge>
                  )}
                  {rec.processingStatus === "filtered_irrelevant" && (
                    <Badge variant="outline">Filtered · Non-problem</Badge>
                  )}
                  {rec.reviewStatus === "approved" && (
                    <Badge variant="lime">Approved Intelligence</Badge>
                  )}
                  {rec.reviewStatus === "pending" && rec.isProblemSignal && (
                    <Badge variant="warning">Needs Human Review</Badge>
                  )}
                  {rec.isDemo && <DemoBadge />}
                </div>
                <span className="text-[11px] text-[#68746B]">
                  Collected {timeAgo(rec.attribution.collectedAt)}
                </span>
              </div>

              <h3 className="mt-2.5 text-sm font-semibold text-[#17211B]">{rec.rawTitle}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#38443C]">{rec.rawBody}</p>

              {/* Attribution Row */}
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#68746B]">
                <span>Source author: <strong className="text-[#17211B]">{rec.attribution.authorHandle}</strong></span>
                <a
                  href={rec.attribution.originalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#6F914F] hover:underline"
                >
                  Original source <ExternalLink className="h-3 w-3" />
                </a>
                <span>Expires {timeAgo(rec.expiresAt)}</span>
                <span className="font-mono text-[10px]">hash:{rec.contentHash.slice(0, 10)}</span>
              </div>

              {/* AI Suggested Cluster Box */}
              <div className="mt-3 rounded-xl border border-[#DCE5D7] bg-[#F5F6F3] p-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#17211B]">
                    <Sparkles className="h-3.5 w-3.5 text-[#6F914F]" />
                    {rec.suggestedClusterTitle ? (
                      <Link href={`/clusters/${rec.suggestedClusterId}`} className="hover:underline">
                        Suggested cluster: {rec.suggestedClusterTitle}
                      </Link>
                    ) : (
                      <span>No cluster match suggested</span>
                    )}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {rec.suggestedRelationType && (
                      <Badge variant="accent">
                        {RELATION_LABELS[rec.suggestedRelationType] ?? rec.suggestedRelationType}
                      </Badge>
                    )}
                    {rec.similarityScore !== null && (
                      <Badge variant="lime">{Math.round(rec.similarityScore * 100)}% sim</Badge>
                    )}
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-[#68746B]">{rec.aiExplanation}</p>
              </div>

              {/* Human Review Controls */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  {rec.isProblemSignal && rec.reviewStatus === "pending" && (
                    <select
                      value={clusterOverride[rec.id] ?? rec.suggestedClusterId ?? ""}
                      onChange={(e) =>
                        setClusterOverride((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      className="rounded-lg border border-[#DDE4DA] bg-white px-2 py-1 text-[11px] outline-none"
                      aria-label="Select cluster for approval"
                    >
                      <option value="">No cluster link</option>
                      {store.clusters.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title.slice(0, 44)}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {rec.reviewStatus !== "approved" && rec.isProblemSignal && (
                    <Button size="sm" variant="primary" onClick={() => handleReview(rec.id, "approve")}>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                  )}
                  {rec.reviewStatus === "pending" && (
                    <Button size="sm" variant="outline" onClick={() => handleReview(rec.id, "reject")}>
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  )}
                  <Button size="sm" variant="danger" onClick={() => handleReview(rec.id, "delete")}>
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))
        )}
      </section>

      {/* Ingestion Job History */}
      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold text-[#17211B]">Ingestion Job Monitoring</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="border-b border-[#EDF0EB] text-[11px] text-[#68746B]">
                <th className="pb-2 font-medium">Job</th>
                <th className="pb-2 font-medium">Mode</th>
                <th className="pb-2 font-medium">Status</th>
                <th className="pb-2 font-medium">Fetched</th>
                <th className="pb-2 font-medium">Relevant</th>
                <th className="pb-2 font-medium">Duplicates</th>
                <th className="pb-2 font-medium">Filtered</th>
                <th className="pb-2 font-medium">Notes / Errors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF0EB]">
              {data?.jobs.map((job) => (
                <tr key={job.id}>
                  <td className="py-2.5 font-mono text-[10.5px] text-[#17211B]">{job.id}</td>
                  <td className="py-2.5">
                    <Badge variant={job.executionMode === "live_api" ? "accent" : "neutral"}>
                      {job.executionMode}
                    </Badge>
                  </td>
                  <td className="py-2.5">
                    <Badge variant={job.status === "succeeded" ? "lime" : job.status === "failed" ? "warning" : "neutral"}>
                      {job.status}
                    </Badge>
                  </td>
                  <td className="py-2.5 tabular-nums">{job.fetchedCount}</td>
                  <td className="py-2.5 tabular-nums">{job.relevantCount}</td>
                  <td className="py-2.5 tabular-nums">{job.duplicateCount}</td>
                  <td className="py-2.5 tabular-nums">{job.filteredCount}</td>
                  <td className="py-2.5 text-[11px] text-[#68746B]">
                    {job.errorLog.length > 0 ? job.errorLog[0] : "OK"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
