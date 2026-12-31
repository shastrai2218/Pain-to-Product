"use client";

import React from "react";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProblemCard } from "@/components/problem-card";
import { Badge, Card, EmptyState, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { STAGE_LABELS } from "@/lib/utils";

export default function SavedPage() {
  const { store } = useStore();
  const savedPosts = store.posts.filter((p) => store.bookmarkedPostIds.includes(p.id));
  const savedOpps = store.opportunities.filter((o) => store.bookmarkedOpportunityIds.includes(o.id));

  return (
    <AppShell>
      <SectionHeader
        title="Saved"
        description="Bookmarked problem reports and opportunities for deeper research."
      />

      {savedOpps.length > 0 && (
        <section className="mb-6">
          <h2 className="mb-2.5 text-sm font-semibold text-[#17211B]">
            Saved Opportunities ({savedOpps.length})
          </h2>
          <div className="space-y-2.5">
            {savedOpps.map((o) => (
              <Link key={o.id} href="/opportunities">
                <Card className="p-4 hover:border-[#6F914F]/60">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#17211B]">{o.title}</span>
                    <Badge variant="lime">{STAGE_LABELS[o.stage]}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-[#68746B]">{o.problemSummary}</p>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-2.5 text-sm font-semibold text-[#17211B]">
          Saved Problems ({savedPosts.length})
        </h2>
        {savedPosts.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="h-5 w-5" />}
            title="No saved posts yet"
            description="Bookmark problems from the Home feed to revisit them here."
          />
        ) : (
          <div className="space-y-3.5">
            {savedPosts.map((p) => (
              <ProblemCard key={p.id} post={p} />
            ))}
          </div>
        )}
      </section>
    </AppShell>
  );
}
