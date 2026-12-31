"use client";

import React, { Suspense, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  MapPin,
  Users,
  BookmarkCheck,
  Bookmark,
  FileText,
  Lightbulb,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProblemCard } from "@/components/problem-card";
import { Avatar, Badge, Button, Card, DemoBadge, EmptyState } from "@/components/ui";
import { useStore } from "@/lib/store";
import { RELATION_LABELS, cn } from "@/lib/utils";
import type { ClusterDispute } from "@/lib/types";

type TabId =
  | "overview"
  | "reports"
  | "subproblems"
  | "locations"
  | "discussions"
  | "solutions"
  | "evidence";

const TABS: { id: TabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "reports", label: "Original Reports" },
  { id: "subproblems", label: "Subproblems" },
  { id: "locations", label: "Locations" },
  { id: "discussions", label: "Discussions" },
  { id: "solutions", label: "Possible Solutions" },
  { id: "evidence", label: "Evidence" },
];

export default function ClusterDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F6F3]" />}>
      <ClusterDetailContent />
    </Suspense>
  );
}

function ClusterDetailContent() {
  const params = useParams<{ id: string }>();
  const { store, toggleFollowCluster, submitClusterDispute, saveResearchNote } = useStore();
  const [tab, setTab] = useState<TabId>("overview");
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeType, setDisputeType] = useState<ClusterDispute["disputeType"]>("should_split");
  const [disputeReason, setDisputeReason] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");

  const cluster = store.clusters.find((c) => c.id === params?.id);
  const memberPosts = useMemo(
    () =>
      cluster
        ? cluster.memberships
            .map((m) => ({
              membership: m,
              post: store.posts.find((p) => p.id === m.postId),
            }))
            .filter((x) => Boolean(x.post))
        : [],
    [cluster, store.posts]
  );

  const uniqueContributors = useMemo(
    () => Array.from(new Set(memberPosts.map((x) => x.post!.authorId))),
    [memberPosts]
  );

  const totalConfirmedExperiences = useMemo(
    () => memberPosts.reduce((sum, { post }) => sum + (post?.experienceCount ?? 0), 0),
    [memberPosts]
  );

  const locationCounts = useMemo(() => {
    const map = new Map<string, number>();
    memberPosts.forEach(({ post }) => {
      const loc = post?.location ?? "Unspecified";
      map.set(loc, (map.get(loc) ?? 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [memberPosts]);

  if (!cluster) {
    return (
      <AppShell wide>
        <EmptyState
          icon={<Sparkles className="h-5 w-5" />}
          title="No problem cluster found"
          description="Clusters will appear here as real problem submissions are grouped and verified."
          action={
            <Link href="/intelligence">
              <Button size="sm">Back to Problem Intelligence</Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  const linkedOpps = store.opportunities.filter((o) => o.clusterId === cluster.id);
  const linkedProducts = store.products.filter((p) => p.clusterId === cluster.id);
  const clusterDisputes = store.disputes.filter((d) => d.clusterId === cluster.id);
  const clusterNotes = store.researchNotes.filter((n) => n.clusterId === cluster.id);
  const isFollowing = store.followedClusterIds.includes(cluster.id);

  const handleDispute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!disputeReason.trim()) return;
    submitClusterDispute({ clusterId: cluster.id, disputeType, reason: disputeReason });
    setDisputeReason("");
    setDisputeOpen(false);
  };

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

      {/* Header Card */}
      <Card className="mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="accent">{cluster.category}</Badge>
            <Badge variant="lime">AI confidence: {Math.round(cluster.confidence * 100)}%</Badge>
            {cluster.status === "disputed" && <Badge variant="warning">Disputed — Under Review</Badge>}
            <DemoBadge />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={isFollowing ? "lime" : "primary"}
              size="sm"
              onClick={() => toggleFollowCluster(cluster.id)}
            >
              {isFollowing ? <BookmarkCheck className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              {isFollowing ? "Following" : "Follow Cluster"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setDisputeOpen(true)}>
              <AlertTriangle className="h-3.5 w-3.5 text-[#8A5A17]" /> Dispute cluster
            </Button>
          </div>
        </div>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-[#17211B]">
          {cluster.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#38443C]">{cluster.statement}</p>

        {/* Metrics Strip (traceable to linked records) */}
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#EDF0EB] pt-4 sm:grid-cols-5">
          <div>
            <div className="text-[11px] text-[#68746B]">Submissions</div>
            <div className="text-lg font-semibold tabular-nums">{memberPosts.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#68746B]">Unique Contributors</div>
            <div className="text-lg font-semibold tabular-nums">{uniqueContributors.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#68746B]">Confirmed Experiences</div>
            <div className="text-lg font-semibold tabular-nums text-[#4A6830]">{totalConfirmedExperiences}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#68746B]">Subproblems</div>
            <div className="text-lg font-semibold tabular-nums">{cluster.subproblems.length}</div>
          </div>
          <div>
            <div className="text-[11px] text-[#68746B]">Followers</div>
            <div className="text-lg font-semibold tabular-nums">{cluster.followersCount}</div>
          </div>
        </div>
      </Card>

      {/* Dispute Modal */}
      {disputeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4">
          <Card className="w-full max-w-md p-5 shadow-xl">
            <h2 className="text-base font-semibold text-[#17211B]">Dispute AI Clustering</h2>
            <p className="mt-1 text-xs text-[#68746B]">
              Similarity does not prove identical root causes. Flag issues for moderator review.
            </p>
            <form onSubmit={handleDispute} className="mt-4 space-y-3">
              <select
                value={disputeType}
                onChange={(e) => setDisputeType(e.target.value as ClusterDispute["disputeType"])}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
              >
                <option value="should_split">Cluster should be split</option>
                <option value="unrelated_root_cause">Unrelated root cause</option>
                <option value="should_merge">Should merge with another cluster</option>
                <option value="wrong_category">Wrong category</option>
                <option value="factual_correction">Suggest factual correction</option>
              </select>
              <textarea
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                rows={3}
                placeholder="Explain why these submissions should or shouldn't be grouped..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
                required
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setDisputeOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">Submit Dispute</Button>
              </div>
            </form>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-[#DDE4DA] bg-white p-1.5">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
              tab === t.id ? "bg-[#17211B] text-white" : "text-[#68746B] hover:bg-[#EDF0EB]"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === "overview" && (
        <div className="space-y-4">
          {/* Interactive Relationship Graph */}
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                <Sparkles className="h-4 w-4 text-[#6F914F]" />
                Problem Relationship Map
              </div>
              <span className="text-[11px] text-[#68746B]">Source-level traceability</span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-[#EDF0EB] bg-[#F5F6F3] p-4">
              <svg viewBox="0 0 720 220" className="min-w-[580px] w-full h-[210px]">
                {/* Lines from center to subproblems */}
                {cluster.subproblems.map((sp, i) => {
                  const total = cluster.subproblems.length;
                  const y = 35 + (i * 150) / Math.max(1, total - 1);
                  return (
                    <g key={sp.id}>
                      <path
                        d={`M 230 110 C 310 110, 310 ${y}, 395 ${y}`}
                        fill="none"
                        stroke="#6F914F"
                        strokeWidth="1.8"
                        strokeDasharray="4 3"
                      />
                      <rect x="395" y={y - 18} width="295" height="36" rx="10" fill="#FFFFFF" stroke="#DDE4DA" />
                      <text x="410" y={y + 4} fontSize="11.5" fontWeight="600" fill="#17211B">
                        {sp.title} ({sp.postIds.length})
                      </text>
                    </g>
                  );
                })}
                {/* Center master node */}
                <rect x="18" y="72" width="212" height="76" rx="14" fill="#17211B" />
                <text x="34" y="96" fontSize="9.5" fontWeight="600" fill="#D9F2A2">
                  MASTER PROBLEM CLUSTER
                </text>
                <foreignObject x="34" y="102" width="182" height="40">
                  <div className="text-[11px] font-semibold leading-tight text-white">
                    {cluster.title}
                  </div>
                </foreignObject>
              </svg>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#68746B]">
              <strong className="text-[#17211B]">Why AI grouped these:</strong> {cluster.aiExplanation}
            </p>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-5">
              <h3 className="text-sm font-semibold text-[#17211B]">Root-Cause Hypotheses</h3>
              <div className="mt-3 space-y-2.5">
                {cluster.rootCauseHypotheses.map((rc) => (
                  <div key={rc.id} className="rounded-xl bg-[#F5F6F3] p-3">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <Badge variant={rc.kind === "ai_hypothesis" ? "warning" : "neutral"}>
                        {rc.kind === "ai_hypothesis" ? "AI Hypothesis" : "User Report"}
                      </Badge>
                      <span className="text-[10.5px] tabular-nums text-[#68746B]">
                        {Math.round(rc.confidence * 100)}% conf.
                      </span>
                    </div>
                    <p className="text-xs text-[#2E3A32]">{rc.text}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h3 className="text-sm font-semibold text-[#17211B]">Segments & Workarounds</h3>
              <div className="mt-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[#68746B]">
                  <Users className="h-3.5 w-3.5 text-[#6F914F]" /> Affected Segments
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {cluster.affectedSegments.map((seg) => (
                    <Badge key={seg} variant="outline">{seg}</Badge>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 text-xs font-medium text-[#68746B]">Existing Workarounds</div>
                <ul className="space-y-1 text-xs text-[#38443C]">
                  {cluster.existingWorkarounds.map((w) => (
                    <li key={w}>• {w}</li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === "reports" && (
        <div className="space-y-3.5">
          {memberPosts.map(({ membership, post }) => (
            <div key={post!.id} className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 px-1 text-[11px] text-[#68746B]">
                <Badge variant="lime">{RELATION_LABELS[membership.relationType]}</Badge>
                <span className="tabular-nums font-medium text-[#17211B]">
                  {Math.round(membership.similarityScore * 100)}% semantic similarity
                </span>
                <span>· {membership.explanation}</span>
              </div>
              <ProblemCard post={post!} />
            </div>
          ))}
        </div>
      )}

      {tab === "subproblems" && (
        <div className="grid gap-3.5 md:grid-cols-2">
          {cluster.subproblems.map((sp) => (
            <Card key={sp.id} className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#17211B]">{sp.title}</h3>
                <Badge variant="accent">{sp.postIds.length} reports</Badge>
              </div>
              <p className="mt-1.5 text-xs text-[#68746B]">{sp.description}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "locations" && (
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-[#17211B]">Geographic Distribution</h3>
          <div className="space-y-2.5">
            {locationCounts.map(([loc, count]) => (
              <div key={loc} className="flex items-center justify-between rounded-xl bg-[#F5F6F3] px-3.5 py-2.5">
                <span className="flex items-center gap-2 text-xs font-medium text-[#17211B]">
                  <MapPin className="h-3.5 w-3.5 text-[#6F914F]" /> {loc}
                </span>
                <Badge variant="neutral">{count} submission{count > 1 ? "s" : ""}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === "discussions" && (
        <div className="space-y-3">
          {clusterDisputes.length > 0 && (
            <Card className="border-[#EBD6AE] bg-[#FDF8EE] p-4">
              <div className="mb-2 text-xs font-semibold text-[#8A5A17]">Open Cluster Disputes</div>
              {clusterDisputes.map((d) => (
                <div key={d.id} className="text-xs text-[#593D14]">
                  <strong>{d.disputeType.replace("_", " ")}:</strong> {d.reason} ({d.status})
                </div>
              ))}
            </Card>
          )}
          <Card className="p-5">
            <h3 className="mb-2 text-sm font-semibold text-[#17211B]">Add Research Note</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!noteTitle.trim() || !noteContent.trim()) return;
                saveResearchNote({ title: noteTitle, content: noteContent, clusterId: cluster.id });
                setNoteTitle("");
                setNoteContent("");
              }}
              className="space-y-2.5"
            >
              <input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder="Note title..."
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
              />
              <textarea
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                rows={2}
                placeholder="Synthesize observations, interview insights, or follow-up questions..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
              />
              <Button type="submit" size="sm">Save Note</Button>
            </form>
          </Card>

          {clusterNotes.map((note) => (
            <Card key={note.id} className="p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#17211B]">
                <FileText className="h-3.5 w-3.5 text-[#6F914F]" /> {note.title}
              </div>
              <p className="mt-1.5 text-xs text-[#38443C]">{note.content}</p>
            </Card>
          ))}
        </div>
      )}

      {tab === "solutions" && (
        <div className="space-y-4">
          <div className="grid gap-3.5 md:grid-cols-2">
            {linkedOpps.map((opp) => (
              <Card key={opp.id} className="p-4">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6F914F]">
                  <Lightbulb className="h-3.5 w-3.5" /> Linked Opportunity
                </div>
                <h3 className="mt-1 text-sm font-semibold text-[#17211B]">{opp.title}</h3>
                <p className="mt-1 text-xs text-[#68746B]">{opp.problemSummary}</p>
                <Link href="/opportunities" className="mt-3 inline-block text-xs font-medium text-[#6F914F] hover:underline">
                  View in Opportunities →
                </Link>
              </Card>
            ))}
            {linkedProducts.map((prod) => (
              <Card key={prod.id} className="p-4">
                <Badge variant="dark">{prod.stage.replace("_", " ")}</Badge>
                <h3 className="mt-2 text-sm font-semibold text-[#17211B]">{prod.name}</h3>
                <p className="mt-1 text-xs text-[#68746B]">{prod.tagline}</p>
                <Link href="/launch" className="mt-3 inline-block text-xs font-medium text-[#6F914F] hover:underline">
                  View in Build & Launch →
                </Link>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === "evidence" && (
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
              <CheckCircle2 className="h-4 w-4 text-[#6F914F]" /> Evidence Transparency & Source Traceability
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="accent">Verified Fact</Badge>
              <Badge variant="neutral">User Report</Badge>
              <Badge variant="lime">Community-Confirmed ({totalConfirmedExperiences})</Badge>
              <Badge variant="warning">AI Hypothesis</Badge>
              <Badge variant="outline">External Source (0 attached)</Badge>
            </div>
          </div>
          <ul className="space-y-1.5 text-xs text-[#38443C]">
            {cluster.verifiedFacts.map((f) => (
              <li key={f} className="rounded-xl bg-[#F4F9EB] px-3 py-2">{f}</li>
            ))}
          </ul>
          <div className="border-t border-[#EDF0EB] pt-3">
            <div className="mb-2 text-xs font-semibold text-[#17211B]">Dispute History ({clusterDisputes.length})</div>
            {clusterDisputes.length === 0 ? (
              <p className="text-xs text-[#68746B]">No disputes recorded for this cluster.</p>
            ) : (
              <div className="space-y-2">
                {clusterDisputes.map((d) => (
                  <div key={d.id} className="rounded-xl border border-[#DDE4DA] bg-[#F5F6F3] px-3 py-2 text-xs">
                    <div className="flex items-center gap-1.5">
                      <Badge variant={d.status === "open" ? "warning" : "accent"}>{d.status}</Badge>
                      <span className="font-semibold text-[#17211B]">{d.disputeType.replace("_", " ")}</span>
                    </div>
                    <p className="mt-1 text-[#38443C]">{d.reason}</p>
                    {d.resolutionNote && <p className="mt-1 text-[11px] text-[#4A6830]">Resolution: {d.resolutionNote}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="border-t border-[#EDF0EB] pt-3">
            <div className="mb-2 text-xs font-semibold text-[#17211B]">Contributing Profiles</div>
            <div className="flex flex-wrap gap-2">
              {uniqueContributors.map((uid) => {
                const u = store.users.find((x) => x.id === uid);
                return (
                  <div key={uid} className="inline-flex items-center gap-2 rounded-full border border-[#DDE4DA] bg-white px-2.5 py-1 text-xs">
                    <Avatar user={u} size="xs" />
                    <span>{u?.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      )}
    </AppShell>
  );
}
