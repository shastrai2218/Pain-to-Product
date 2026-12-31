"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Bookmark, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProblemCard } from "@/components/problem-card";
import { Badge, Button, Card, EmptyState, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { STAGE_LABELS } from "@/lib/utils";

export default function SavedPage() {
  const { store } = useStore();
  const savedPosts = store.posts.filter((p) => store.bookmarkedPostIds.includes(p.id));
  const savedOpps = store.opportunities.filter((o) => store.bookmarkedOpportunityIds.includes(o.id));
  const confirmedRefs = store.followedClusterIds;

  return (
    <AppShell>
      <SectionHeader
        eyebrow="Personal Library"
        title="Saved & Confirmed"
        description="Problems you confirmed facing, communities you follow, and startup opportunities worth revisiting."
      />

      {confirmedRefs.length > 0 && (
        <section className="mb-6">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="font-display text-lg font-medium text-[#17211B]">
              Confirmed &amp; Followed ({confirmedRefs.length})
            </h2>
            <Link href="/communities" className="text-xs font-semibold text-[#4E6B33] hover:underline">
              Open Communities →
            </Link>
          </div>
          <Card className="flex flex-wrap items-center justify-between gap-3 border-[#C7DFB1] bg-[#F6FAF0] p-4">
            <div className="flex items-center gap-2.5 text-xs text-[#2B362F]">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D9F2A2] text-[#17211B]">
                <Users className="h-4 w-4" />
              </div>
              <span>
                You&apos;ve confirmed or followed <strong>{confirmedRefs.length}</strong> problem {confirmedRefs.length === 1 ? "item" : "items"}.
              </span>
            </div>
            <Link href="/first-customers">
              <Button size="sm" variant="outline">
                Manage Builder Opt-In <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </Card>
        </section>
      )}

      {savedOpps.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2.5 font-display text-lg font-medium text-[#17211B]">
            Saved Opportunities ({savedOpps.length})
          </h2>
          <div className="space-y-2.5">
            {savedOpps.map((o) => (
              <Link key={o.id} href={`/opportunities/${o.id}`}>
                <Card className="p-4 hover:border-[#6F914F]/60">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-medium text-[#17211B]">
                      {o.title}
                    </span>
                    <Badge variant="lime">{STAGE_LABELS[o.stage]}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#69736B]">{o.problemSummary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2.5 font-display text-lg font-medium text-[#17211B]">
          Saved Problems ({savedPosts.length})
        </h2>
        {savedPosts.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" />}
            title="No saved stories yet"
            description="Bookmark problems from Discover to revisit them anytime."
            action={
              <Link href="/home">
                <Button size="sm">Open Discover</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {savedPosts.map((p) => (
              <ProblemCard key={p.id} post={p} />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
