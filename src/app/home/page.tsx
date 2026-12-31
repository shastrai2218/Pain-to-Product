"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  Globe,
  Lightbulb,
  Network,
  Rocket,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProblemCard } from "@/components/problem-card";
import { ProblemComposerForm } from "@/components/problem-composer";
import { FaceThisButton } from "@/components/face-this-button";
import { Badge, Button, Card, EpistemicBadge } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems } from "@/lib/problem-grouping";
import { cn, timeAgo } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";

type DiscoveryFilter = "for_you" | "stories" | "collective" | "ideas" | "solutions" | "following";

const FEED_FILTERS: { id: DiscoveryFilter; label: string }[] = [
  { id: "for_you", label: "For You" },
  { id: "stories", label: "Problem Stories" },
  { id: "collective", label: "Collective" },
  { id: "ideas", label: "Startup Ideas" },
  { id: "solutions", label: "Solutions" },
  { id: "following", label: "Following" },
];

export default function DiscoverFeedPage() {
  const { store, currentUser, toggleFollowCluster, updateProfile, toast } = useStore();
  const [filter, setFilter] = useState<DiscoveryFilter>("for_you");
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [loadingSignals, setLoadingSignals] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/external/overview", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { records?: ExternalSourceRecord[] } } | null) => {
        if (!active) return;
        if (payload?.data?.records) {
          setLiveSignals(
            payload.data.records.filter(
              (r) => !r.isDemo && r.isProblemSignal && Boolean(r.extractedProblemStatement)
            )
          );
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setLoadingSignals(false);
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

  // Featured Problem of the Day preview (derived strictly from real merged groups)
  const dailySpotlight = grouped.mergedGroups[0];

  // Cross-group discovery: pick one distinct real voice per category for "I didn't know others faced this"
  const unexpectedDiscoveries = useMemo(() => {
    const seen = new Set<string>();
    const list: typeof grouped.allStatements = [];
    for (const item of grouped.allStatements) {
      if (seen.has(item.category)) continue;
      seen.add(item.category);
      list.push(item);
      if (list.length >= 6) break;
    }
    return list;
  }, [grouped]);

  // Native posts filtered
  const nativePosts = useMemo(() => {
    const list =
      filter === "following"
        ? store.posts.filter((p) => store.followedUserIds.includes(p.authorId))
        : [...store.posts];
    return list.sort((a, b) => {
      const aScore =
        (currentUser.interests.includes(a.category) ? 40 : 0) +
        a.experienceCount +
        a.likesCount * 0.5;
      const bScore =
        (currentUser.interests.includes(b.category) ? 40 : 0) +
        b.experienceCount +
        b.likesCount * 0.5;
      return bScore - aScore;
    });
  }, [store.posts, store.followedUserIds, filter, currentUser.interests]);

  const handleOptIn = () => {
    updateProfile({ consentBetaMatching: true, consentInterviews: true });
    toast(
      "Opted in to builder invitations",
      "If a founder builds a solution for a problem you confirmed, you can choose whether to accept their intro.",
      "success"
    );
  };

  // Real evidence-backed editorial discovery card (never fabricated)
  const editorialDiscovery = useMemo(() => {
    if (grouped.mergedGroups.length === 0) return null;
    const top = grouped.mergedGroups[0];
    return {
      title: `An everyday pattern emerging across ${top.categoryLabel.toLowerCase()}`,
      body: `${top.peopleCount} distinct contributors raised related frustrations — spanning ${top.items
        .slice(0, 2)
        .map((i) => i.statement.replace(/\.$/, "").toLowerCase())
        .join(" and ")}.`,
      href: `/communities`,
      meta: `${top.items.length} real reports · ${top.peopleCount} distinct voices`,
    };
  }, [grouped.mergedGroups]);

  const showStories = filter === "for_you" || filter === "stories" || filter === "following";
  const showCollective = filter === "for_you" || filter === "collective";
  const showIdeas = filter === "for_you" || filter === "ideas";
  const showSolutions = filter === "for_you" || filter === "solutions";

  const hasAnyContent =
    nativePosts.length > 0 ||
    liveSignals.length > 0 ||
    grouped.mergedGroups.length > 0 ||
    store.products.length > 0;

  return (
    <AppShell flushFeed>
      {/* Editorial Masthead */}
      <div className="mb-5 px-1">
        <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F914F]">
          The Discovery Feed
        </div>
        <h1 className="mt-1 font-display text-[1.9rem] font-medium leading-[1.1] tracking-[-0.025em] text-[#17211B] sm:text-[2.2rem]">
          Everyday problems worth noticing.
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#69736B]">
          Real frustrations from people and public Q&amp;A — synthesized into clear statements and startup angles.
        </p>
      </div>

      {/* Inline Effortless Composer */}
      <Card className="mb-5 p-4 sm:p-5">
        <ProblemComposerForm compact />
      </Card>

      {/* Editorial Filter Pills */}
      <div className="mb-5 flex gap-1.5 overflow-x-auto pb-1">
        {FEED_FILTERS.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setFilter(item.id)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-[#17211B] text-white"
                  : "border border-[#DDE4DA] bg-white text-[#4E5A51] hover:border-[#6F914F] hover:text-[#17211B]"
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <div className="space-y-5">
        {/* Daily Editorial Feature Strip (real data only) */}
        {filter === "for_you" && dailySpotlight && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden rounded-[22px] bg-[#17211B] p-5 text-white sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D9F2A2]">
                <Sun className="h-3.5 w-3.5" /> Problem of the Day
              </span>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#E6ECE4] tabular-nums">
                {dailySpotlight.peopleCount} distinct voices · {dailySpotlight.items.length} reports
              </span>
            </div>

            <Link href="/problem-of-the-day" className="group block">
              <h2 className="mt-3 font-display text-[1.45rem] font-normal leading-[1.2] text-white group-hover:text-[#D9F2A2] transition-colors sm:text-[1.7rem]">
                {dailySpotlight.title}
              </h2>
            </Link>
            <p className="mt-2 text-[13.5px] leading-relaxed text-[#CBD6CD]">
              {dailySpotlight.wellDefinedStatement}
            </p>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
              <FaceThisButton
                confirmed={store.followedClusterIds.includes(dailySpotlight.id)}
                count={
                  dailySpotlight.totalConfirmations +
                  (store.followedClusterIds.includes(dailySpotlight.id) ? 1 : 0)
                }
                onToggle={() => toggleFollowCluster(dailySpotlight.id)}
                size="sm"
                tone="dark"
                showOptInPrompt={Boolean(currentUser.id)}
                optedIn={currentUser.consentBetaMatching}
                onOptIn={handleOptIn}
              />
              <Link
                href="/problem-of-the-day"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D9F2A2] hover:underline"
              >
                Read full edition <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </motion.section>
        )}

        {/* Content Type B: Collective Problem Card */}
        {showCollective && grouped.mergedGroups.length > 0 && (
          <section className="space-y-4">
            {(filter === "collective" ? grouped.mergedGroups : grouped.mergedGroups.slice(0, 2)).map(
              (group) => {
                const confirmed = store.followedClusterIds.includes(group.id);
                return (
                  <Card
                    key={group.id}
                    className="border-[#C7DFB1] bg-[#F6FAF0] p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <EpistemicBadge kind="collective_problem" />
                        <Badge variant="outline" className="bg-white">
                          {group.categoryLabel}
                        </Badge>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#4E6B33] tabular-nums">
                        <Users className="h-3.5 w-3.5" />
                        {group.peopleCount} people · {group.items.length} reports
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-[1.3rem] font-medium leading-snug text-[#17211B]">
                      {group.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#2B362F]">
                      {group.wellDefinedStatement}
                    </p>

                    {/* Voices preview */}
                    <div className="mt-3.5 space-y-1.5 border-t border-[#DCE6D0] pt-3">
                      {group.items.slice(0, 2).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-start justify-between gap-2 text-xs text-[#2B362F]"
                        >
                          <span className="line-clamp-1">
                            <strong className="text-[#17211B]">{item.authorName}:</strong>{" "}
                            &ldquo;{item.statement}&rdquo;
                          </span>
                          {item.isExternal && (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="shrink-0 text-[#4E6B33] hover:underline"
                              aria-label="Open original report"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
                      <FaceThisButton
                        confirmed={confirmed}
                        count={group.totalConfirmations + (confirmed ? 1 : 0)}
                        onToggle={() => toggleFollowCluster(group.id)}
                        size="sm"
                        showOptInPrompt={Boolean(currentUser.id)}
                        optedIn={currentUser.consentBetaMatching}
                        onOptIn={handleOptIn}
                      />
                      <div className="flex items-center gap-3 text-xs font-semibold">
                        <Link
                          href="/explorer"
                          className="inline-flex items-center gap-1 text-[#69736B] hover:text-[#17211B]"
                        >
                          <Network className="h-3.5 w-3.5" /> Map
                        </Link>
                        <Link
                          href="/communities"
                          className="inline-flex items-center gap-1 text-[#4E6B33] hover:underline"
                        >
                          Join community <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </Card>
                );
              }
            )}
          </section>
        )}

        {/* Content Type C: Interesting Discovery (Real data pattern only) */}
        {filter === "for_you" && editorialDiscovery && (
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6F914F]">
                Interesting Discovery
              </span>
              <span className="text-[11px] text-[#69736B]">{editorialDiscovery.meta}</span>
            </div>
            <h3 className="mt-2 font-display text-[1.28rem] font-medium leading-snug text-[#17211B]">
              {editorialDiscovery.title}
            </h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#2B362F]">
              {editorialDiscovery.body}
            </p>
            <div className="mt-3.5">
              <Link
                href={editorialDiscovery.href}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E6B33] hover:underline"
              >
                Explore the community <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </Card>
        )}

        {/* Cross-Group Discovery: "I didn't know others faced this" */}
        {filter === "for_you" && unexpectedDiscoveries.length >= 2 && (
          <section>
            <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
              <div>
                <h2 className="font-display text-[1.2rem] font-medium text-[#17211B]">
                  I didn&apos;t know others faced this
                </h2>
                <p className="text-xs text-[#69736B]">
                  Real experiences outside your usual corner of life.
                </p>
              </div>
              <Link
                href="/explore"
                className="shrink-0 text-xs font-semibold text-[#4E6B33] hover:underline"
              >
                Browse all →
              </Link>
            </div>
            <div className="-mx-3 flex gap-3 overflow-x-auto px-3 pb-2 sm:mx-0 sm:px-0">
              {unexpectedDiscoveries.map((item) => {
                const catLabel =
                  store.categories.find((c) => c.slug === item.category)?.name ?? item.category;
                const confirmed = store.followedClusterIds.includes(item.id);
                return (
                  <Card
                    key={item.id}
                    className="flex w-[264px] shrink-0 flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">{catLabel}</Badge>
                        <span className="truncate text-[10.5px] text-[#69736B]">
                          {item.sourceLabel}
                        </span>
                      </div>
                      <p className="mt-2.5 line-clamp-3 font-display text-[1rem] font-medium leading-snug text-[#17211B]">
                        {item.statement}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#69736B]">
                        Shared by {item.authorName}
                      </p>
                    </div>
                    <div className="mt-3 pt-2.5 border-t border-[#EDF0EB]">
                      <FaceThisButton
                        confirmed={confirmed}
                        onToggle={() => toggleFollowCluster(item.id)}
                        size="sm"
                      />
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        )}

        {/* Content Type D: Startup Idea Reveals (Explicitly AI Hypothesis) */}
        {showIdeas && grouped.mergedGroups.length > 0 && (
          <section className="space-y-4">
            {(filter === "ideas" ? grouped.mergedGroups : grouped.mergedGroups.slice(0, 1)).map(
              (group) => (
                <Card key={`idea-${group.id}`} className="overflow-hidden">
                  <div className="border-b border-[#EDF0EB] bg-[#FAFBF8] px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                      <Lightbulb className="h-3.5 w-3.5 text-[#6F914F]" />
                      Startup Idea Reveal
                    </span>
                    <EpistemicBadge kind="ai_hypothesis" />
                  </div>
                  <div className="p-5 sm:p-6">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#69736B]">
                      The Problem ({group.peopleCount} distinct voices)
                    </div>
                    <p className="mt-1 text-sm font-medium text-[#17211B]">{group.title}</p>

                    <div className="mt-4 rounded-2xl border border-[#DCE6D0] bg-[#F6FAF0] p-4">
                      <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E6B33]">
                        Startup Idea Angle · AI Hypothesis
                      </div>
                      <p className="mt-1.5 font-display text-[1.15rem] font-medium leading-snug text-[#17211B]">
                        {group.startupIdea}
                      </p>
                      <p className="mt-2 text-xs text-[#4E5A51]">
                        <strong>Needs validation:</strong> Confirm willingness to pay and test whether affected users prefer this over existing workarounds. Not yet commercially validated.
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                      <Link
                        href="/opportunities"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4E6B33] hover:underline"
                      >
                        Investigate opportunity <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href="/first-customers"
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#DDE4DA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#17211B] hover:border-[#6F914F]"
                      >
                        Get First Customers
                      </Link>
                    </div>
                  </div>
                </Card>
              )
            )}
          </section>
        )}

        {/* Content Type E: Solution Stories */}
        {showSolutions && (
          <section className="space-y-3">
            {store.products.length > 0 ? (
              store.products.slice(0, filter === "solutions" ? 10 : 1).map((prod) => (
                <Card key={prod.id} className="p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                      <Rocket className="h-3.5 w-3.5 text-[#6F914F]" /> Solution Story
                    </span>
                    <Badge variant="dark">{prod.stage.replace("_", " ")}</Badge>
                  </div>
                  <h3 className="mt-2 font-display text-[1.2rem] font-medium text-[#17211B]">
                    {prod.name} — {prod.tagline}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#69736B]">
                    {prod.description}
                  </p>
                  <div className="mt-3.5 flex items-center justify-between text-xs">
                    <Link href="/launch" className="font-semibold text-[#4E6B33] hover:underline">
                      Follow build journey →
                    </Link>
                    <Link href="/first-customers" className="text-[#69736B] hover:text-[#17211B]">
                      Beta matching
                    </Link>
                  </div>
                </Card>
              ))
            ) : (
              filter === "solutions" && (
                <Card className="border-dashed p-8 text-center">
                  <Rocket className="mx-auto h-6 w-6 text-[#6F914F]" />
                  <h3 className="mt-2.5 font-display text-lg font-medium text-[#17211B]">
                    No solution stories published yet
                  </h3>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-[#69736B]">
                    Founders who turn a discovered problem into a prototype or beta can share their build journey here.
                  </p>
                  <div className="mt-4 flex justify-center gap-2">
                    <Link href="/launch">
                      <Button size="sm">Publish a Solution</Button>
                    </Link>
                    <Link href="/first-customers">
                      <Button size="sm" variant="outline">
                        Get First Customers
                      </Button>
                    </Link>
                  </div>
                </Card>
              )
            )}
          </section>
        )}

        {/* Content Type A: Problem Stories (Native posts + Attributed Public Q&A Signals) */}
        {showStories && (
          <section className="space-y-4">
            {nativePosts.map((post) => (
              <ProblemCard key={post.id} post={post} />
            ))}

            {filter !== "following" && liveSignals.length > 0 && (
              <>
                <div className="flex items-center justify-between px-1 pt-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                    <Globe className="h-3.5 w-3.5 text-[#6F914F]" />
                    Attributed Public Q&amp;A Problem Stories
                  </span>
                  <Link
                    href="/intelligence/external"
                    className="text-xs font-medium text-[#4E6B33] hover:underline"
                  >
                    Manage sources →
                  </Link>
                </div>
                {liveSignals.slice(0, filter === "stories" ? 24 : 8).map((sig) => {
                  const confirmed = store.followedClusterIds.includes(`ext-${sig.id}`);
                  return (
                    <Card key={sig.id} className="p-5 transition-colors hover:border-[#C7DFB1]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <EpistemicBadge kind="public_signal" />
                          <span className="text-xs font-medium text-[#17211B]">
                            {sig.attribution.authorHandle}
                          </span>
                          <span className="text-xs text-[#69736B]">
                            · {sig.attribution.communityName} · {timeAgo(sig.attribution.collectedAt)}
                          </span>
                        </div>
                        <a
                          href={sig.attribution.originalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#4E6B33] hover:underline"
                        >
                          Source <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>

                      <h3 className="mt-2.5 font-display text-[1.15rem] font-medium leading-snug text-[#17211B]">
                        {sig.extractedProblemStatement ?? sig.rawTitle}
                      </h3>

                      {sig.rawBody && (
                        <blockquote className="mt-2 line-clamp-3 border-l-2 border-[#DDE4DA] pl-3 text-[13px] leading-relaxed text-[#4E5A51]">
                          &ldquo;{sig.rawBody}&rdquo;
                        </blockquote>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-3">
                        <FaceThisButton
                          confirmed={confirmed}
                          onToggle={() => toggleFollowCluster(`ext-${sig.id}`)}
                          size="sm"
                        />
                        <span className="text-[10.5px] text-[#69736B]">
                          External voice — never contacted without opt-in
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </>
            )}
          </section>
        )}

        {/* Loading skeleton / Honest empty state */}
        {loadingSignals && liveSignals.length === 0 && nativePosts.length === 0 && (
          <Card className="p-6 space-y-3 animate-pulse">
            <div className="h-3 w-28 rounded-full bg-[#EDF0EB]" />
            <div className="h-6 w-3/4 rounded-full bg-[#EDF0EB]" />
            <div className="h-4 w-full rounded-full bg-[#EDF0EB]" />
          </Card>
        )}

        {!loadingSignals && !hasAnyContent && (
          <Card className="border-dashed p-10 text-center">
            <Sparkles className="mx-auto h-6 w-6 text-[#6F914F]" />
            <h3 className="mt-2.5 font-display text-xl font-medium text-[#17211B]">
              Be the first to share a real problem
            </h3>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#69736B]">
              No fabricated posts live here. Share an everyday frustration above, or sync live attributed Q&amp;A signals.
            </p>
            <div className="mt-4">
              <Link href="/intelligence/external">
                <Button variant="secondary" size="sm">
                  <Globe className="h-3.5 w-3.5" /> Sync Live Signals
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>
    </AppShell>
  );
}
