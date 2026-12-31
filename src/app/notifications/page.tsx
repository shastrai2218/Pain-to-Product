"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bell, CheckCheck, Sparkles, Sun, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, EpistemicBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems } from "@/lib/problem-grouping";
import { cn, timeAgo } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";

export default function NotificationsAndDigestPage() {
  const { store, markNotificationRead, markAllNotificationsRead } = useStore();
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);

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
      .catch(() => undefined);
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

  const unread = store.notifications.filter((n) => !n.isRead).length;

  return (
    <AppShell>
      <SectionHeader
        eyebrow="Updates & Digest"
        title="What moved since your last visit."
        description="Calm, meaningful updates on problems you follow, founder investigations, and consent-based beta invites — never manipulative streaks or fake urgency."
        action={
          unread > 0 ? (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
          ) : undefined
        }
      />

      {/* Weekly Discovery Digest (Real Available Patterns Only) */}
      <Card className="mb-6 border-[#C7DFB1] bg-[#F6FAF0] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#4E6B33]">
            <Sun className="h-3.5 w-3.5" /> Weekly Discovery Digest
          </span>
          <Badge variant="outline" className="bg-white tabular-nums">
            {grouped.allStatements.length} real signals tracked
          </Badge>
        </div>

        <h2 className="mt-2 font-display text-xl font-medium text-[#17211B]">
          Highlights worth reading this week
        </h2>

        {grouped.mergedGroups.length === 0 ? (
          <p className="mt-2 text-xs text-[#4E5A51]">
            As real problems accumulate, your digest highlights recurring themes, newly active communities, and founder builds matching problems you confirmed.
          </p>
        ) : (
          <div className="mt-4 space-y-2.5">
            {grouped.mergedGroups.slice(0, 3).map((g) => (
              <Link
                key={g.id}
                href="/communities"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#DCE6D0] bg-white px-4 py-3 transition-colors hover:border-[#6F914F]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#17211B]">{g.title}</span>
                    <EpistemicBadge kind="collective_problem" className="px-2 py-0 text-[10px]" />
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[#69736B]">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3 w-3" /> {g.peopleCount} distinct voices
                    </span>
                    <span>· {g.categoryLabel}</span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#4E6B33]" />
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Personal Notifications */}
      <div className="space-y-2.5">
        <div className="px-1 text-xs font-semibold uppercase tracking-[0.1em] text-[#69736B]">
          Your Activity ({store.notifications.length})
        </div>
        {store.notifications.length === 0 ? (
          <Card className="border-dashed p-8 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-[#6F914F]" />
            <p className="mt-2 text-xs text-[#69736B]">
              All quiet here. You&apos;ll be notified when someone confirms your problem, replies, or sends a consent-based beta invite.
            </p>
          </Card>
        ) : (
          store.notifications.map((n) => (
            <Link key={n.id} href={n.linkUrl} onClick={() => markNotificationRead(n.id)}>
              <Card
                className={cn(
                  "flex items-start gap-3 p-4 transition-colors hover:border-[#6F914F]/60",
                  !n.isRead && "border-[#C7DFB1] bg-[#F6FAF0]"
                )}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF0EB] text-[#6F914F]">
                  <Bell className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#17211B]">{n.title}</span>
                    <span className="text-[11px] text-[#69736B]">{timeAgo(n.createdAt)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#69736B]">{n.body}</p>
                  {!n.isRead && <Badge variant="lime" className="mt-1.5">Unread</Badge>}
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </AppShell>
  );
}
