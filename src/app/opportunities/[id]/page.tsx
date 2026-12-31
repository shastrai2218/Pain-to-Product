"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertTriangle,
  Bookmark,
  Briefcase,
  FileText,
  FlaskConical,
  Sparkles,
  Users,
  MapPin,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Avatar, Badge, Button, Card, DemoBadge, EmptyState } from "@/components/ui";
import { useStore } from "@/lib/store";
import { STAGE_LABELS, cn, timeAgo } from "@/lib/utils";
import type {
  Opportunity,
  OpportunityStage,
  ProblemCluster,
  ProblemPost,
  ResearchNote,
  ValidationExperiment,
} from "@/lib/types";

const PROGRESSION: OpportunityStage[] = [
  "discovered",
  "repeated_problem",
  "research_underway",
  "demand_tested",
  "commercially_tested",
];

interface DetailPayload {
  opportunity: Opportunity;
  owner: { id: string; name: string; username: string; avatarColor: string; initials: string } | null;
  cluster: ProblemCluster | null;
  supportingPosts: ProblemPost[];
  experiments: ValidationExperiment[];
  notes: ResearchNote[];
  interestedFounders: { id: string; name: string; username: string; avatarColor: string; initials: string }[];
}

export default function OpportunityDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F6F3]" />}>
      <OpportunityDetailContent />
    </Suspense>
  );
}

function OpportunityDetailContent() {
  const params = useParams<{ id: string }>();
  const {
    store,
    currentUser,
    toggleBookmarkOpportunity,
    toggleWorkspaceOpportunity,
    refreshFromServer,
    toast,
  } = useStore();

  const [detail, setDetail] = useState<DetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const loadDetail = useCallback(async () => {
    if (!params?.id) return;
    try {
      const res = await fetch(`/api/v1/opportunities/${encodeURIComponent(params.id)}`, { cache: "no-store" });
      if (!res.ok) {
        setDetail(null);
        return;
      }
      const json = (await res.json()) as { data: DetailPayload };
      setDetail(json.data);
    } finally {
      setLoading(false);
    }
  }, [params?.id]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadDetail();
    });
    return () => {
      active = false;
    };
  }, [loadDetail]);

  const handleStageChange = async (stage: OpportunityStage) => {
    if (!detail) return;
    const res = await fetch(`/api/v1/opportunities/${encodeURIComponent(detail.opportunity.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ actorId: currentUser.id, stage }),
    });
    if (res.ok) {
      const json = (await res.json()) as { data: DetailPayload };
      setDetail(json.data);
      await refreshFromServer();
      toast("Stage updated", `Moved to ${STAGE_LABELS[stage]}.`, "success");
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail || !noteTitle.trim() || !noteContent.trim()) return;
    const res = await fetch(`/api/v1/opportunities/${encodeURIComponent(detail.opportunity.id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actorId: currentUser.id,
        noteTitle,
        noteContent,
        researchStatus: "in_progress",
      }),
    });
    if (res.ok) {
      const json = (await res.json()) as { data: DetailPayload };
      setDetail(json.data);
      setNoteTitle("");
      setNoteContent("");
      await refreshFromServer();
      toast("Research note saved", "Attached to this opportunity.", "success");
    }
  };

  if (loading) {
    return (
      <AppShell wide>
        <Card className="p-8 text-center text-xs text-[#68746B]">Loading opportunity...</Card>
      </AppShell>
    );
  }

  if (!detail) {
    return (
      <AppShell wide>
        <EmptyState
          icon={<Briefcase className="h-5 w-5" />}
          title="Opportunity not found"
          description="Return to the marketplace to explore active opportunities."
          action={<Link href="/opportunities"><Button size="sm">Back to Opportunities</Button></Link>}
        />
      </AppShell>
    );
  }

  const { opportunity: opp, cluster, supportingPosts, experiments, notes, interestedFounders } = detail;
  const saved = store.bookmarkedOpportunityIds.includes(opp.id);
  const inWorkspace = store.workspaceOpportunityIds.includes(opp.id);
  const currentIdx = PROGRESSION.indexOf(opp.stage);

  return (
    <AppShell wide>
      <div className="mb-3">
        <Link
          href="/opportunities"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68746B] hover:text-[#17211B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Opportunities
        </Link>
      </div>

      {/* Header Card */}
      <Card className="mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="lime">{STAGE_LABELS[opp.stage]}</Badge>
            <Badge variant="accent">{opp.category ?? opp.industry}</Badge>
            {opp.severity && <Badge variant="outline">Severity: {opp.severity}</Badge>}
            {opp.isDemo && <DemoBadge />}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant={inWorkspace ? "lime" : "primary"}
              onClick={() => toggleWorkspaceOpportunity(opp.id)}
            >
              <Briefcase className="h-3.5 w-3.5" />
              {inWorkspace ? "In Workspace" : "Add to Workspace"}
            </Button>
            <Button size="sm" variant="outline" onClick={() => toggleBookmarkOpportunity(opp.id)}>
              <Bookmark className={cn("h-3.5 w-3.5", saved && "fill-current text-[#6F914F]")} />
              {saved ? "Saved" : "Save"}
            </Button>
            <Link href="/validation">
              <Button size="sm" variant="outline">
                <FlaskConical className="h-3.5 w-3.5" /> Start Experiment
              </Button>
            </Link>
          </div>
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#17211B]">{opp.title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[#38443C]">{opp.problemSummary}</p>

        {/* Stage Progression Control */}
        <div className="mt-5 border-t border-[#EDF0EB] pt-4">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#68746B]">
            Opportunity Stage Progression (Manual — Never Auto-Validated)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PROGRESSION.map((st, idx) => (
              <button
                key={st}
                onClick={() => handleStageChange(st)}
                className={cn(
                  "rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  idx === currentIdx
                    ? "border-[#17211B] bg-[#17211B] text-white"
                    : idx < currentIdx
                    ? "border-[#C7DFB1] bg-[#F4F9EB] text-[#4A6830]"
                    : "border-[#DDE4DA] bg-white text-[#68746B] hover:bg-[#F5F6F3]"
                )}
              >
                {idx + 1}. {STAGE_LABELS[st]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 rounded-xl bg-[#FDF8EE] border border-[#EBD6AE] px-3.5 py-2.5 text-xs text-[#8A5A17]">
          <AlertTriangle className="mr-1.5 inline h-3.5 w-3.5" />
          {opp.evidenceNote}
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Source Cluster & Supporting Reports */}
          {cluster && (
            <Card className="p-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#17211B]">
                  <Sparkles className="h-4 w-4 text-[#6F914F]" /> Original Problem Cluster
                </span>
                <Link href={`/clusters/${cluster.id}`} className="text-xs font-medium text-[#6F914F] hover:underline">
                  Inspect cluster →
                </Link>
              </div>
              <div className="text-sm font-semibold text-[#17211B]">{cluster.title}</div>
              <p className="mt-1 text-xs text-[#68746B]">{cluster.statement}</p>

              <div className="mt-4 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#68746B]">
                  Supporting Reports ({supportingPosts.length})
                </div>
                {supportingPosts.map((p) => (
                  <Link
                    key={p.id}
                    href={`/problems/${p.id}`}
                    className="block rounded-xl border border-[#EDF0EB] bg-[#F5F6F3] p-3 hover:border-[#6F914F]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#17211B]">{p.title}</span>
                      <Badge variant="neutral">{p.experienceCount} confirmations</Badge>
                    </div>
                    {p.location && (
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#68746B]">
                        <MapPin className="h-3 w-3" /> {p.location}
                      </div>
                    )}
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {/* Workarounds, Competitors & Solutions */}
          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
                Existing Alternatives & Workarounds
              </h3>
              <ul className="space-y-1 text-xs text-[#38443C]">
                {[...opp.existingAlternatives, ...(opp.existingWorkarounds ?? [])].map((item, i) => (
                  <li key={i}>• {item}</li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
                Hypotheses & Risks
              </h3>
              <div className="space-y-1.5 text-xs">
                {opp.marketHypotheses.map((h, i) => (
                  <div key={i} className="rounded-lg bg-[#F5F6F3] p-2">
                    <Badge variant={h.kind === "ai_hypothesis" ? "warning" : "neutral"} className="mb-1">
                      {h.kind === "ai_hypothesis" ? "AI Hypothesis" : "User Report"}
                    </Badge>
                    <p className="text-[#38443C]">{h.text}</p>
                  </div>
                ))}
                {opp.risks.map((r, i) => (
                  <p key={i} className="text-[11px] text-[#68746B]">⚠ {r}</p>
                ))}
              </div>
            </Card>
          </div>

          {/* Research Notes */}
          <Card className="p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#17211B]">
              <FileText className="h-4 w-4 text-[#6F914F]" /> Research Notes ({notes.length})
            </h2>
            <form onSubmit={handleAddNote} className="mb-4 space-y-2.5">
              <input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
                required
              />
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={2}
                placeholder="Document interview observations, workaround friction, or next questions..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
                required
              />
              <Button type="submit" size="sm">Save Research Note</Button>
            </form>
            <div className="space-y-2.5">
              {notes.map((n) => (
                <div key={n.id} className="rounded-xl bg-[#F5F6F3] p-3">
                  <div className="flex justify-between text-xs font-semibold text-[#17211B]">
                    <span>{n.title}</span>
                    <span className="font-normal text-[#68746B]">{timeAgo(n.updatedAt)}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#38443C]">{n.content}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Sidebar Info */}
        <div className="space-y-4 lg:col-span-4">
          <Card className="p-4 space-y-2 text-xs">
            <h3 className="font-semibold uppercase tracking-wide text-[#17211B]">Customer & Scope</h3>
            <div><strong className="text-[#17211B]">Target:</strong> <span className="text-[#38443C]">{opp.targetCustomers}</span></div>
            <div><strong className="text-[#17211B]">Industry:</strong> <span className="text-[#38443C]">{opp.industry}</span></div>
            {opp.geographicRelevance && (
              <div><strong className="text-[#17211B]">Geography:</strong> <span className="text-[#38443C]">{opp.geographicRelevance}</span></div>
            )}
            {opp.frequencyEvidence && (
              <div><strong className="text-[#17211B]">Frequency evidence:</strong> <span className="text-[#38443C]">{opp.frequencyEvidence}</span></div>
            )}
          </Card>

          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
              <FlaskConical className="h-3.5 w-3.5 text-[#6F914F]" /> Validation History ({experiments.length})
            </h3>
            {experiments.length === 0 ? (
              <p className="text-xs text-[#68746B]">No experiments linked yet.</p>
            ) : (
              <div className="space-y-2">
                {experiments.map((e) => (
                  <div key={e.id} className="rounded-xl bg-[#F5F6F3] p-2.5 text-xs">
                    <div className="font-semibold text-[#17211B]">{e.name}</div>
                    <div className="mt-1 text-[11px] text-[#68746B]">
                      {e.metrics.completedInterviews} interviews · {e.metrics.deposits} deposits · {e.metrics.actualPurchases} purchases
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
              <Users className="h-3.5 w-3.5 text-[#6F914F]" /> Founder Investigations ({interestedFounders.length})
            </h3>
            <div className="space-y-2">
              {interestedFounders.map((u) => (
                <div key={u.id} className="flex items-center gap-2 text-xs">
                  <Avatar user={u} size="xs" />
                  <span className="font-medium text-[#17211B]">{u.name}</span>
                  <span className="text-[#68746B]">@{u.username}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
