"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Globe, Hand, Sparkles } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProblemCard } from "@/components/problem-card";
import { ProblemComposerForm } from "@/components/problem-composer";
import { Button } from "@/components/ui";
import { useStore } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";
import type { ProblemPost } from "@/lib/types";

type FeedTab = "for_you" | "following" | "popular" | "recent";

const FEED_TABS: { id: FeedTab; label: string }[] = [
  { id: "for_you", label: "For you" },
  { id: "following", label: "Following" },
  { id: "popular", label: "Popular" },
  { id: "recent", label: "New" },
];

export default function HomeFeedPage() {
  const { store, currentUser, toggleFollowCluster } = useStore();
  const [tab, setTab] = useState<FeedTab>("for_you");
  const [visibleCount, setVisibleCount] = useState(12);
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [statementBurstId, setStatementBurstId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/external/overview?source=hacker_news", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { records?: ExternalSourceRecord[] } } | null) => {
        if (!active || !payload?.data?.records) return;
        setLiveSignals(payload.data.records.filter((r) => !r.isDemo && r.isProblemSignal));
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const filteredPosts = useMemo(() => {
    let list = [...store.posts];
    if (tab === "following") {
      list = list.filter((p) => store.followedUserIds.includes(p.authorId));
    } else if (tab === "popular") {
      list.sort((a, b) => b.experienceCount + b.likesCount - (a.experienceCount + a.likesCount));
    } else if (tab === "recent") {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      list.sort((a, b) => {
        const aScore =
          (currentUser.interests.includes(a.category) ? 40 : 0) + a.experienceCount + a.likesCount * 0.5;
        const bScore =
          (currentUser.interests.includes(b.category) ? 40 : 0) + b.experienceCount + b.likesCount * 0.5;
        return bScore - aScore;
      });
    }
    return list;
  }, [store.posts, store.followedUserIds, tab, currentUser.interests]);

  // Same-category posts automatically form readable Problem Statements people can double-tap to confirm
  const statementCards = useMemo(() => {
    if (store.clusters.length > 0) {
      return store.clusters.slice(0, 3).map((c) => {
        const linked = store.posts.filter((p) => c.memberships.some((m) => m.postId === p.id));
        const votes = linked.reduce((s, p) => s + p.experienceCount, 0) + c.followersCount;
        return {
          id: c.id,
          category: c.category,
          title: c.title,
          statement: c.statement,
          postsCount: c.memberships.length,
          votes,
          href: `/clusters/${c.id}`,
          voted: store.followedClusterIds.includes(c.id),
        };
      });
    }

    const byCat = new Map<string, ProblemPost[]>();
    for (const p of store.posts) {
      const group = byCat.get(p.category) ?? [];
      group.push(p);
      byCat.set(p.category, group);
    }
    return Array.from(byCat.entries())
      .filter(([, posts]) => posts.length >= 2)
      .map(([cat, posts]) => {
        const catName = store.categories.find((c) => c.slug === cat)?.name ?? cat;
        const votes = posts.reduce((s, p) => s + p.experienceCount, 0);
        return {
          id: `cat-${cat}`,
          category: catName,
          title: `${catName}: ${posts.length} people reported related problems`,
          statement: posts
            .slice(0, 2)
            .map((p) => p.title)
            .join(" · "),
          postsCount: posts.length,
          votes,
          href: `/explore?category=${cat}`,
          voted: store.followedClusterIds.includes(`cat-${cat}`),
        };
      });
  }, [store.clusters, store.posts, store.categories, store.followedClusterIds]);

  const handleStatementDoubleTap = (id: string, alreadyVoted: boolean) => {
    setStatementBurstId(id);
    setTimeout(() => setStatementBurstId(null), 650);
    if (!alreadyVoted) toggleFollowCluster(id);
  };

  return (
    <AppShell flushFeed>
      {/* Classic sticky X/Threads top tab bar */}
      <div className="sticky top-13 z-30 flex border-b border-[#E3E8DF] bg-white/95 backdrop-blur lg:top-0">
        {FEED_TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setVisibleCount(12);
              }}
              className="relative flex-1 py-3.5 text-center text-[14px] font-semibold transition-colors hover:bg-[#F5F6F3] cursor-pointer"
            >
              <span className={active ? "text-[#17211B]" : "text-[#68746B]"}>{item.label}</span>
              {active && (
                <span className="absolute bottom-0 left-1/2 h-[3px] w-14 -translate-x-1/2 rounded-full bg-[#6F914F]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Inline effortless composer */}
      <div className="border-b border-[#E3E8DF] px-4 py-3.5 sm:px-5">
        <ProblemComposerForm compact />
      </div>

      {/* Consolidated Problem Statement Cards — double-tap to confirm "Yes, this is real" */}
      {statementCards.length > 0 && (
        <div className="space-y-3 border-b border-[#E3E8DF] bg-[#F8FBF3] px-4 py-3.5 sm:px-5">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-[#4A6830]">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" /> Problem Statements · Double-tap if real
            </span>
            <span className="font-normal normal-case text-[#68746B]">Scroll past if not</span>
          </div>
          {statementCards.map((st) => (
            <div
              key={st.id}
              onDoubleClick={() => handleStatementDoubleTap(st.id, st.voted)}
              className="relative select-none rounded-2xl border border-[#C7DFB1] bg-white p-4 transition-colors hover:border-[#6F914F]"
            >
              {statementBurstId === st.id && (
                <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                  <div className="flex flex-col items-center gap-1 rounded-3xl bg-[#17211B]/85 px-6 py-4 text-white shadow-xl animate-bounce">
                    <Hand className="h-8 w-8 text-[#D9F2A2]" />
                    <span className="text-xs font-semibold">Yes, this is real</span>
                  </div>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wide text-[#6F914F]">
                <span>{st.category} · {st.postsCount} combined reports</span>
                <span className="tabular-nums text-[#68746B]">{st.votes} agree</span>
              </div>
              <h3 className="mt-1.5 text-[16px] font-semibold leading-snug text-[#17211B]">
                {st.title}
              </h3>
              <p className="mt-1 text-[13.5px] leading-relaxed text-[#38443C]">{st.statement}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => toggleFollowCluster(st.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                    st.voted
                      ? "bg-[#D9F2A2] text-[#17211B]"
                      : "bg-[#17211B] text-white hover:bg-[#26352C]"
                  )}
                >
                  <Hand className="h-3.5 w-3.5" />
                  {st.voted ? "Confirmed — I face this" : "Yes, I face this too"}
                </button>
                <Link
                  href={st.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A6830] hover:underline"
                >
                  Founders: read & solve <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Native social feed stream */}
      {filteredPosts.length > 0 && (
        <div>
          {filteredPosts.slice(0, visibleCount).map((post) => (
            <ProblemCard key={post.id} post={post} flush />
          ))}
          {filteredPosts.length > visibleCount && (
            <div className="border-b border-[#E3E8DF] py-4 text-center">
              <Button variant="ghost" size="sm" onClick={() => setVisibleCount((c) => c + 12)}>
                Show more posts
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Live real external posts (clearly attributed as Hacker News, NOT native posts) */}
      {liveSignals.length > 0 && (
        <div>
          <div className="flex items-center justify-between border-b border-[#E3E8DF] bg-[#F8FAF6] px-4 py-2.5 text-xs sm:px-5">
            <span className="flex items-center gap-1.5 font-semibold text-[#17211B]">
              <Globe className="h-3.5 w-3.5 text-[#6F914F]" />
              Live from Hacker News
            </span>
            <Link href="/intelligence/external" className="font-medium text-[#6F914F] hover:underline">
              Review queue →
            </Link>
          </div>
          {liveSignals.slice(0, filteredPosts.length > 0 ? 5 : 20).map((sig) => (
            <article
              key={sig.id}
              className="border-b border-[#E3E8DF] px-4 py-3.5 transition-colors hover:bg-[#FAFBF9] sm:px-5"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4F9EB] text-xs font-bold text-[#4A6830]">
                  HN
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-1.5 text-[13px]">
                    <span className="font-semibold text-[#17211B]">{sig.attribution.authorHandle}</span>
                    <span className="text-[#68746B]">· Hacker News</span>
                    <span className="text-[#68746B]">· {timeAgo(sig.attribution.collectedAt)}</span>
                  </div>
                  <p className="mt-1 text-[15px] font-semibold leading-snug text-[#17211B]">
                    {sig.rawTitle}
                  </p>
                  {sig.rawBody && sig.rawBody !== sig.rawTitle && (
                    <p className="mt-1 line-clamp-3 text-[14px] leading-relaxed text-[#38443C]">
                      {sig.rawBody}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-3 text-xs">
                    <a
                      href={sig.attribution.originalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#6F914F] hover:underline"
                    >
                      Open on Hacker News <ExternalLink className="h-3 w-3" />
                    </a>
                    <span className="text-[11px] text-[#68746B]">External signal</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {filteredPosts.length === 0 && liveSignals.length === 0 && (
        <div className="px-6 py-16 text-center">
          <h3 className="text-base font-semibold text-[#17211B]">Your feed is quiet right now</h3>
          <p className="mx-auto mt-1 max-w-xs text-sm text-[#68746B]">
            Post the first real problem above, or pull live discussions from Hacker News.
          </p>
          <div className="mt-4">
            <Link href="/intelligence/external">
              <Button variant="secondary" size="sm" className="rounded-full px-4">
                <Globe className="h-3.5 w-3.5" /> Fetch live signals
              </Button>
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}
