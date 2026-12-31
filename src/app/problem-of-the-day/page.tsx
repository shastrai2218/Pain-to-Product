"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Lightbulb,
  MessageSquare,
  Network,
  Sun,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { FaceThisButton } from "@/components/face-this-button";
import { Badge, Button, Card, EmptyState, EpistemicBadge } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems } from "@/lib/problem-grouping";
import type { ExternalSourceRecord } from "@/lib/external/types";

export default function ProblemOfTheDayPage() {
  const { store, currentUser, toggleFollowCluster, updateProfile, toast } = useStore();
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [issueOffset, setIssueOffset] = useState(0);
  const [dateLabel, setDateLabel] = useState("Today’s Edition");

  useEffect(() => {
    queueMicrotask(() => {
      const now = new Date();
      setDateLabel(
        now.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })
      );
    });
  }, []);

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

  // Build deterministic issues strictly from real merged groups (no fake entries)
  const issues = grouped.mergedGroups;
  const activeIndex = issues.length > 0 ? Math.abs(issueOffset) % issues.length : 0;
  const featured = issues[activeIndex];

  const handleOptIn = () => {
    updateProfile({ consentBetaMatching: true, consentInterviews: true });
    toast(
      "You'll be notified if a builder solves this",
      "Your email stays private unless you accept a transparent intro request.",
      "success"
    );
  };

  return (
    <AppShell wide>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#69736B] hover:text-[#17211B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Discover
        </Link>

        {issues.length > 1 && (
          <div className="flex items-center gap-2 text-xs">
            <button
              onClick={() => setIssueOffset((v) => (v + 1) % issues.length)}
              className="rounded-full border border-[#DDE4DA] bg-white px-3 py-1 font-medium text-[#17211B] hover:bg-[#EDF0EB] cursor-pointer"
            >
              Previous edition
            </button>
            <span className="tabular-nums text-[#69736B]">
              {activeIndex + 1} / {issues.length}
            </span>
          </div>
        )}
      </div>

      {loading && !featured ? (
        <Card className="p-10 space-y-4 animate-pulse">
          <div className="h-3 w-32 rounded-full bg-[#EDF0EB]" />
          <div className="h-10 w-3/4 rounded-full bg-[#EDF0EB]" />
          <div className="h-4 w-full rounded-full bg-[#EDF0EB]" />
        </Card>
      ) : !featured ? (
        <EmptyState
          icon={<Sun className="h-6 w-6" />}
          title="No Problem of the Day yet"
          description="Problem of the Day highlights real, evidence-backed problem clusters. We never invent a problem or fake its popularity."
          action={
            <Link href="/intelligence/external">
              <Button size="sm">Sync Live Public Signals</Button>
            </Link>
          }
        />
      ) : (
        <motion.div
          key={featured.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6"
        >
          {/* Magazine Cover Feature */}
          <section className="overflow-hidden rounded-[28px] bg-[#17211B] p-6 text-white sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-5">
              <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#D9F2A2]">
                <Sun className="h-4 w-4" />
                Problem of the Day · {dateLabel}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#CBD6CD]">
                <Badge variant="dark" className="border border-white/20 bg-white/10 text-[#D9F2A2]">
                  {featured.categoryLabel}
                </Badge>
                <span className="tabular-nums">
                  {featured.peopleCount} distinct voices · {featured.items.length} reports
                </span>
              </div>
            </div>

            <h1 className="mt-7 max-w-3xl font-display text-[2.1rem] font-normal leading-[1.08] tracking-[-0.025em] text-white sm:text-[3rem]">
              {featured.title}
            </h1>

            <p className="mt-5 max-w-2xl text-[15.5px] leading-[1.6] text-[#D7E0D8]">
              {featured.wellDefinedStatement}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <FaceThisButton
                confirmed={store.followedClusterIds.includes(featured.id)}
                count={
                  featured.totalConfirmations +
                  (store.followedClusterIds.includes(featured.id) ? 1 : 0)
                }
                onToggle={() => toggleFollowCluster(featured.id)}
                size="lg"
                tone="dark"
                showOptInPrompt={Boolean(currentUser.id)}
                optedIn={currentUser.consentBetaMatching}
                onOptIn={handleOptIn}
              />
              <Link href="/communities">
                <Button variant="outline" size="lg" className="border-white/25 bg-transparent text-white hover:bg-white/10">
                  <Users className="h-4 w-4" /> Join Community
                </Button>
              </Link>
              <Link href="/explorer">
                <Button variant="ghost" size="lg" className="text-[#D9F2A2] hover:bg-white/10 hover:text-[#D9F2A2]">
                  <Network className="h-4 w-4" /> Explore connections
                </Button>
              </Link>
            </div>
          </section>

          {/* Why It Matters + AI Startup Idea Angle */}
          <div className="grid gap-5 lg:grid-cols-12">
            <Card className="p-6 lg:col-span-7">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F914F]">
                Why This Matters
              </div>
              <h2 className="mt-1.5 font-display text-xl font-medium text-[#17211B]">
                What real people are experiencing
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#2B362F]">
                This issue surfaced independently from <strong>{featured.peopleCount}</strong> separate contributors inside <strong>{featured.categoryLabel}</strong>. Rather than disappearing into scattered threads, these attributed reports are brought together so anyone facing the same pain can confirm it and builders can understand the real pattern.
              </p>

              <div className="mt-5 space-y-3 border-t border-[#EDF0EB] pt-4">
                <div className="text-xs font-semibold uppercase tracking-[0.1em] text-[#69736B]">
                  Original Attributed Reports ({featured.items.length})
                </div>
                {featured.items.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#EDF0EB] bg-[#F5F6F3]/80 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#17211B]">{item.authorName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[#69736B]">{item.sourceLabel}</span>
                        {item.isExternal ? (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-medium text-[#4E6B33] hover:underline"
                          >
                            Source <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <Link
                            href={item.href}
                            className="inline-flex items-center gap-1 font-medium text-[#4E6B33] hover:underline"
                          >
                            Story <ArrowRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                    <p className="mt-1.5 text-[13.5px] font-medium text-[#17211B]">
                      {item.statement}
                    </p>
                    {item.originalText && item.originalText !== item.statement && (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#69736B]">
                        &ldquo;{item.originalText}&rdquo;
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <div className="space-y-5 lg:col-span-5">
              {/* Startup Idea Angle */}
              <Card className="border-[#C7DFB1] bg-[#F6FAF0] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                    <Lightbulb className="h-4 w-4 text-[#4E6B33]" />
                    Possible Startup Idea
                  </span>
                  <EpistemicBadge kind="ai_hypothesis" />
                </div>
                <p className="mt-3 font-display text-[1.25rem] font-medium leading-snug text-[#17211B]">
                  {featured.startupIdea}
                </p>
                <p className="mt-2.5 text-xs leading-relaxed text-[#4E5A51]">
                  AI-generated hypothesis based solely on the reports shown on the left — not a proven business or validated market size.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link href="/first-customers">
                    <Button size="sm">Get First Customers</Button>
                  </Link>
                  <Link href="/opportunities">
                    <Button size="sm" variant="outline">
                      Open Opportunities
                    </Button>
                  </Link>
                </div>
              </Card>

              {/* Related Subproblems */}
              <Card className="p-6">
                <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#69736B]">
                  Subproblems Inside This Edition
                </div>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#2B362F]">
                  {featured.summaryPoints.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl bg-[#F5F6F3] px-3 py-2.5"
                    >
                      <span className="font-semibold tabular-nums text-[#6F914F]">
                        0{idx + 1}
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </Card>

              {/* Community Discussion Prompt */}
              <Card className="p-6">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17211B]">
                  <MessageSquare className="h-4 w-4 text-[#6F914F]" />
                  Community Discussion Question
                </div>
                <p className="mt-2 font-display text-[1.08rem] font-medium leading-snug text-[#17211B]">
                  If you&apos;ve experienced this in {featured.categoryLabel.toLowerCase()}, what workaround do you rely on today — and where does it still break down?
                </p>
                <div className="mt-4">
                  <Link href="/communities">
                    <Button size="sm" variant="outline">
                      Join the conversation <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </motion.div>
      )}
    </AppShell>
  );
}
