"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  Lightbulb,
  MessageSquare,
  Network,
  Rocket,
  Users,
  X,
  Check,
  Plus,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { FaceThisButton } from "@/components/face-this-button";
import { Badge, Button, Card, EmptyState, EpistemicBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems, type MergedProblemGroup } from "@/lib/problem-grouping";
import type { ExternalSourceRecord } from "@/lib/external/types";

export default function CommunitiesPage() {
  const { store, currentUser, toggleFollowCluster, updateProfile, toast } = useStore();
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGroup, setSelectedGroup] = useState<MergedProblemGroup | null>(null);
  const [categoryFilter, setCategoryFilter] = useState("all");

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

  const visibleGroups = useMemo(
    () =>
      grouped.mergedGroups.filter(
        (g) => categoryFilter === "all" || g.category === categoryFilter
      ),
    [grouped.mergedGroups, categoryFilter]
  );

  const handleOptIn = () => {
    updateProfile({ consentBetaMatching: true, consentInterviews: true });
    toast(
      "Opted in to solution invitations",
      "Builders solving problems you follow can send consent-based invites.",
      "success"
    );
  };

  return (
    <AppShell wide>
      <SectionHeader
        eyebrow="Problem Communities"
        title="Gather around shared problems."
        description="Every major Problem Statement forms a living community — original attributed reports, local variations, possible causes, workarounds, and founder build progress."
        action={
          <Link href="/explorer">
            <Button variant="outline" size="sm">
              <Network className="h-3.5 w-3.5 text-[#6F914F]" /> Visual Explorer
            </Button>
          </Link>
        }
      />

      {/* Category Filter */}
      {grouped.mergedGroups.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategoryFilter("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              categoryFilter === "all"
                ? "bg-[#17211B] text-white"
                : "border border-[#DDE4DA] bg-white text-[#4E5A51] hover:border-[#6F914F]"
            }`}
          >
            All Communities ({grouped.mergedGroups.length})
          </button>
          {grouped.mergedGroups.map((g) => (
            <button
              key={g.id}
              onClick={() => setCategoryFilter(g.category)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                categoryFilter === g.category
                  ? "bg-[#17211B] text-white"
                  : "border border-[#DDE4DA] bg-white text-[#4E5A51] hover:border-[#6F914F]"
              }`}
            >
              {g.categoryLabel}
            </button>
          ))}
        </div>
      )}

      {/* Native DB Clusters (if present) */}
      {store.clusters.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-lg font-medium text-[#17211B]">
            Verified Community Clusters ({store.clusters.length})
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {store.clusters.map((cluster) => {
              const following = store.followedClusterIds.includes(cluster.id);
              return (
                <Card key={cluster.id} className="flex flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="lime">{cluster.category}</Badge>
                      <span className="text-xs text-[#69736B] tabular-nums">
                        {cluster.memberships.length} reports · {cluster.followersCount} following
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-[1.28rem] font-medium leading-snug text-[#17211B]">
                      {cluster.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#69736B]">
                      {cluster.statement}
                    </p>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-3.5">
                    <Button
                      size="sm"
                      variant={following ? "lime" : "outline"}
                      onClick={() => toggleFollowCluster(cluster.id)}
                    >
                      {following ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                      {following ? "Following" : "Follow"}
                    </Button>
                    <Link
                      href={`/clusters/${cluster.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E6B33] hover:underline"
                    >
                      Enter community <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Real Synthesized Problem Communities */}
      {loading && visibleGroups.length === 0 ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Card key={i} className="h-52 p-6 animate-pulse bg-white" />
          ))}
        </div>
      ) : visibleGroups.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No communities formed yet"
          description="When two or more real reports share a theme, they automatically form a Problem Community where affected people can gather and guide solutions."
          action={
            <Link href="/home">
              <Button size="sm">Share a Problem</Button>
            </Link>
          }
        />
      ) : (
        <section>
          <div className="grid gap-5 md:grid-cols-2">
            {visibleGroups.map((group) => {
              const following = store.followedClusterIds.includes(group.id);
              const linkedProducts = store.products.filter(
                (p) => p.category === group.category
              );
              return (
                <Card
                  key={group.id}
                  className="flex flex-col justify-between p-5 sm:p-6 transition-colors hover:border-[#C7DFB1]"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <EpistemicBadge kind="collective_problem" />
                        <Badge variant="outline">{group.categoryLabel}</Badge>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6B33] tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {group.peopleCount} voices
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-[1.35rem] font-medium leading-snug text-[#17211B]">
                      {group.title}
                    </h2>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#2B362F]">
                      {group.wellDefinedStatement}
                    </p>

                    {/* Voices preview */}
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {group.items.slice(0, 3).map((item) => (
                        <span
                          key={item.id}
                          className="rounded-full bg-[#EDF0EB] px-2.5 py-1 text-[11px] font-medium text-[#2B362F]"
                        >
                          {item.authorName}
                        </span>
                      ))}
                      {group.items.length > 3 && (
                        <span className="rounded-full bg-[#F5F6F3] px-2.5 py-1 text-[11px] text-[#69736B]">
                          +{group.items.length - 3} more
                        </span>
                      )}
                    </div>

                    {linkedProducts.length > 0 && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#F6FAF0] px-3 py-1 text-[11px] font-medium text-[#4E6B33]">
                        <Rocket className="h-3 w-3" /> {linkedProducts.length} active build
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-4">
                    <FaceThisButton
                      confirmed={following}
                      count={group.totalConfirmations + (following ? 1 : 0)}
                      onToggle={() => toggleFollowCluster(group.id)}
                      size="sm"
                      showOptInPrompt={Boolean(currentUser.id)}
                      optedIn={currentUser.consentBetaMatching}
                      onOptIn={handleOptIn}
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedGroup(group)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E6B33] hover:underline cursor-pointer"
                    >
                      Open space <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {/* Community Drawer */}
      <AnimatePresence>
        {selectedGroup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex justify-end bg-[#17211B]/40 backdrop-blur-[2px]"
            onClick={() => setSelectedGroup(null)}
          >
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-full max-w-xl overflow-y-auto bg-[#F5F6F3] p-5 shadow-2xl sm:p-7"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <EpistemicBadge kind="collective_problem" />
                    <Badge variant="outline" className="bg-white">
                      {selectedGroup.categoryLabel}
                    </Badge>
                  </div>
                  <h2 className="mt-2.5 font-display text-[1.6rem] font-medium leading-tight text-[#17211B]">
                    {selectedGroup.title}
                  </h2>
                </div>
                <button
                  onClick={() => setSelectedGroup(null)}
                  className="rounded-full bg-white p-2 text-[#69736B] border border-[#DDE4DA] hover:text-[#17211B] cursor-pointer"
                  aria-label="Close community drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[#2B362F]">
                {selectedGroup.wellDefinedStatement}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <FaceThisButton
                  confirmed={store.followedClusterIds.includes(selectedGroup.id)}
                  count={
                    selectedGroup.totalConfirmations +
                    (store.followedClusterIds.includes(selectedGroup.id) ? 1 : 0)
                  }
                  onToggle={() => toggleFollowCluster(selectedGroup.id)}
                  size="sm"
                  showOptInPrompt={Boolean(currentUser.id)}
                  optedIn={currentUser.consentBetaMatching}
                  onOptIn={handleOptIn}
                />
                <Link href="/first-customers">
                  <Button size="sm" variant="outline">
                    Get First Customers
                  </Button>
                </Link>
              </div>

              {/* AI Startup Angle */}
              <Card className="mt-5 border-[#C7DFB1] bg-[#F6FAF0] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                    <Lightbulb className="h-4 w-4 text-[#4E6B33]" /> Startup Idea Angle
                  </span>
                  <EpistemicBadge kind="ai_hypothesis" />
                </div>
                <p className="mt-1.5 text-[13.5px] font-medium text-[#17211B]">
                  {selectedGroup.startupIdea}
                </p>
              </Card>

              {/* Original Attributed Reports */}
              <div className="mt-6">
                <h3 className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#69736B]">
                  <MessageSquare className="h-3.5 w-3.5 text-[#6F914F]" />
                  Original Reports &amp; Voices ({selectedGroup.items.length})
                </h3>
                <div className="space-y-3">
                  {selectedGroup.items.map((item) => (
                    <Card key={item.id} className="p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#17211B]">{item.authorName}</span>
                        <span className="text-[#69736B]">{item.sourceLabel}</span>
                      </div>
                      <p className="mt-1.5 text-[13.5px] font-medium text-[#17211B]">
                        {item.statement}
                      </p>
                      {item.originalText && item.originalText !== item.statement && (
                        <p className="mt-1 text-xs leading-relaxed text-[#69736B]">
                          &ldquo;{item.originalText}&rdquo;
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between text-[11px]">
                        <EpistemicBadge
                          kind={item.isExternal ? "public_signal" : "community_story"}
                          className="text-[10px]"
                        />
                        {item.isExternal ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#4E6B33] hover:underline"
                          >
                            Original post <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            className="inline-flex items-center gap-1 font-medium text-[#4E6B33] hover:underline"
                          >
                            Open story <ArrowRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
