"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  Lightbulb,
  Network,
  Sparkles,
  Users,
  GitBranch,
  AlertCircle,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { FaceThisButton } from "@/components/face-this-button";
import { Badge, Button, Card, EmptyState, EpistemicBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems } from "@/lib/problem-grouping";
import { cn } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";

const CAUSE_HYPOTHESES: Record<string, { cause: string; confidence: number }[]> = {
  housing: [
    { cause: "Fragmented local trade pricing with no upfront diagnostic checklist", confidence: 0.72 },
    { cause: "Missing preventive maintenance records between tenants and owners", confidence: 0.64 },
  ],
  finance: [
    { cause: "Complex fee, tax, and lease disclosures written in dense legalese", confidence: 0.76 },
    { cause: "No automated comparison before committing to credit or billing terms", confidence: 0.68 },
  ],
  transportation: [
    { cause: "Unclear cross-border rules and card insurance exclusions prior to booking", confidence: 0.74 },
    { cause: "Disconnected transit updates and manual claim workflows", confidence: 0.61 },
  ],
  employment: [
    { cause: "Lack of standardized onboarding templates for independent/remote transitions", confidence: 0.69 },
    { cause: "Opaque internal processes creating repetitive coordination friction", confidence: 0.63 },
  ],
  healthcare: [
    { cause: "Everyday guidance is scattered across clinical articles rather than simple routines", confidence: 0.67 },
  ],
};

export default function VisualProblemExplorerPage() {
  const { store, toggleFollowCluster } = useStore();
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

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
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoading(false);
      });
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

  const nodes = grouped.mergedGroups;
  const activeNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];
  const relatedNodes = nodes.filter((n) => n.id !== activeNode?.id);

  const causes = activeNode
    ? CAUSE_HYPOTHESES[activeNode.category] ?? [
        {
          cause: "Recurring workflow friction shared independently across multiple people",
          confidence: 0.62,
        },
        {
          cause: "Limited transparency or self-service tooling in existing workarounds",
          confidence: 0.56,
        },
      ]
    : [];

  return (
    <AppShell wide>
      <SectionHeader
        eyebrow="Interactive Map"
        title="Visual Problem Explorer"
        description="Navigate how separate everyday reports connect into Problem Statements, subproblems, possible shared causes, and Startup Idea Angles. Every AI-inferred link includes its explanation and confidence."
        action={
          <Link href="/explore">
            <Button variant="outline" size="sm">List &amp; Search View</Button>
          </Link>
        }
      />

      {loading && nodes.length === 0 ? (
        <Card className="h-72 p-6 animate-pulse" />
      ) : !activeNode ? (
        <EmptyState
          icon={<Network className="h-6 w-6" />}
          title="Not enough real reports to map yet"
          description="Once real problems cluster into groups, you can visually explore their subproblems, shared causes, and startup angles here."
          action={
            <Link href="/intelligence/external">
              <Button size="sm">Sync Live Public Signals</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          {/* Interactive Topic Selector Orbit Rail */}
          <div className="flex flex-wrap gap-2">
            {nodes.map((node) => {
              const active = node.id === activeNode.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "bg-[#17211B] text-white shadow-sm"
                      : "border border-[#DDE4DA] bg-white text-[#2B362F] hover:border-[#6F914F] hover:bg-[#F6FAF0]"
                  )}
                >
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      active ? "bg-[#D9F2A2]" : "bg-[#6F914F]"
                    )}
                  />
                  <span>{node.categoryLabel}</span>
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                      active ? "bg-white/15 text-[#D9F2A2]" : "bg-[#EDF0EB] text-[#69736B]"
                    )}
                  >
                    {node.items.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Layered Visual Explorer Canvas */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeNode.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="grid gap-5 lg:grid-cols-12"
            >
              {/* LEFT BRANCH: Subproblems & Original Voices */}
              <div className="space-y-3 lg:col-span-4">
                <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#69736B]">
                  <GitBranch className="h-3.5 w-3.5 text-[#6F914F]" />
                  Subproblems ({activeNode.items.length})
                </div>
                {activeNode.items.map((item, idx) => (
                  <Card
                    key={item.id}
                    className="relative p-4 transition-colors hover:border-[#6F914F]"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-semibold text-[#6F914F] tabular-nums">
                        Subproblem 0{idx + 1}
                      </span>
                      <span className="text-[#69736B]">{item.authorName}</span>
                    </div>
                    <p className="mt-1.5 text-[13px] font-medium leading-snug text-[#17211B]">
                      {item.statement}
                    </p>
                    <div className="mt-2.5 flex items-center justify-between text-[11px]">
                      <span className="text-[#69736B]">{item.sourceLabel}</span>
                      {item.isExternal ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#4E6B33] hover:underline"
                        >
                          Source <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <Link
                          href={item.href}
                          className="inline-flex items-center gap-1 text-[#4E6B33] hover:underline"
                        >
                          Open <ArrowRight className="h-3 w-3" />
                        </Link>
                      )}
                    </div>
                  </Card>
                ))}
              </div>

              {/* CENTER FOCAL NODE: Master Problem Statement */}
              <div className="lg:col-span-4">
                <div className="lg:sticky lg:top-6 space-y-4">
                  <div className="rounded-[24px] bg-[#17211B] p-6 text-white shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        variant="dark"
                        className="border border-white/20 bg-white/10 text-[#D9F2A2]"
                      >
                        {activeNode.categoryLabel}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs text-[#CBD6CD] tabular-nums">
                        <Users className="h-3.5 w-3.5" /> {activeNode.peopleCount} voices
                      </span>
                    </div>

                    <h2 className="mt-4 font-display text-[1.6rem] font-normal leading-[1.18] text-white">
                      {activeNode.title}
                    </h2>
                    <p className="mt-3 text-[13px] leading-relaxed text-[#D0DBD2]">
                      {activeNode.wellDefinedStatement}
                    </p>

                    <div className="mt-4 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-[11px] text-[#CBD6CD]">
                      <Sparkles className="mr-1 inline h-3 w-3 text-[#D9F2A2]" />
                      <strong>Grouping explanation:</strong> Connected by shared {activeNode.categoryLabel.toLowerCase()} domain signals across {activeNode.items.length} attributed reports.
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      <FaceThisButton
                        confirmed={store.followedClusterIds.includes(activeNode.id)}
                        count={
                          activeNode.totalConfirmations +
                          (store.followedClusterIds.includes(activeNode.id) ? 1 : 0)
                        }
                        onToggle={() => toggleFollowCluster(activeNode.id)}
                        size="sm"
                        tone="dark"
                      />
                    </div>
                  </div>

                  {/* Related Clusters Navigation */}
                  {relatedNodes.length > 0 && (
                    <Card className="p-4">
                      <div className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#69736B]">
                        Jump to Related Cluster
                      </div>
                      <div className="space-y-2">
                        {relatedNodes.map((rel) => (
                          <button
                            key={rel.id}
                            onClick={() => setSelectedId(rel.id)}
                            className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#EDF0EB] bg-[#F5F6F3]/80 px-3 py-2.5 text-left transition-colors hover:border-[#6F914F] cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-[#17211B]">
                                {rel.title}
                              </div>
                              <div className="text-[10.5px] text-[#69736B]">
                                {rel.categoryLabel} · {rel.items.length} reports
                              </div>
                            </div>
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#4E6B33]" />
                          </button>
                        ))}
                      </div>
                    </Card>
                  )}
                </div>
              </div>

              {/* RIGHT BRANCH: Possible Shared Causes + Startup Idea Angle */}
              <div className="space-y-4 lg:col-span-4">
                <div className="flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#69736B]">
                  <AlertCircle className="h-3.5 w-3.5 text-[#7C5012]" />
                  Possible Shared Causes
                </div>

                {causes.map((c, idx) => (
                  <Card key={idx} className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <EpistemicBadge kind="ai_hypothesis" />
                      <span className="text-[11px] font-semibold tabular-nums text-[#4E6B33]">
                        {Math.round(c.confidence * 100)}% est. conf.
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#2B362F]">
                      {c.cause}
                    </p>
                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF0EB]">
                      <div
                        className="h-full rounded-full bg-[#6F914F]"
                        style={{ width: `${Math.round(c.confidence * 100)}%` }}
                      />
                    </div>
                  </Card>
                ))}

                {/* Startup Idea Angle */}
                <Card className="border-[#C7DFB1] bg-[#F6FAF0] p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                      <Lightbulb className="h-4 w-4 text-[#4E6B33]" /> Startup Idea Angle
                    </span>
                    <EpistemicBadge kind="ai_hypothesis" />
                  </div>
                  <p className="mt-2.5 font-display text-[1.15rem] font-medium leading-snug text-[#17211B]">
                    {activeNode.startupIdea}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#4E5A51]">
                    This angle is an AI-generated starting point — validate directly with consenting people before building.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link href="/first-customers">
                      <Button size="sm">Get First Customers</Button>
                    </Link>
                    <Link href="/opportunities">
                      <Button size="sm" variant="outline">Opportunities</Button>
                    </Link>
                  </div>
                </Card>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </AppShell>
  );
}
