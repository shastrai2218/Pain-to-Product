"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { TrendingUp, Users, Layers, MapPin } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function TrendingPage() {
  const { store } = useStore();
  const [windowDays, setWindowDays] = useState<number>(30);

  const timeSeriesData = useMemo(() => {
    const latestTs = store.posts.reduce((max, p) => Math.max(max, new Date(p.createdAt).getTime()), 0);
    const cutoff = latestTs - windowDays * 86400000;
    const byDay = new Map<string, { day: string; submissions: number; confirmations: number; discussions: number }>();
    store.posts
      .filter((p) => new Date(p.createdAt).getTime() >= cutoff)
      .forEach((p) => {
        const day = p.createdAt.slice(5, 10);
        const cur = byDay.get(day) ?? { day, submissions: 0, confirmations: 0, discussions: 0 };
        cur.submissions += 1;
        cur.confirmations += p.experienceCount;
        cur.discussions += p.commentsCount;
        byDay.set(day, cur);
      });
    return Array.from(byDay.values()).sort((a, b) => a.day.localeCompare(b.day));
  }, [store.posts, windowDays]);

  const categoryData = useMemo(() => {
    const map = new Map<string, { name: string; posts: number; experiences: number }>();
    store.posts.forEach((p) => {
      const catName = store.categories.find((c) => c.slug === p.category)?.name ?? p.category;
      const cur = map.get(p.category) ?? { name: catName, posts: 0, experiences: 0 };
      cur.posts += 1;
      cur.experiences += p.experienceCount;
      map.set(p.category, cur);
    });
    return Array.from(map.values()).sort((a, b) => b.experiences - a.experiences);
  }, [store.posts, store.categories]);

  const topClusters = useMemo(() => {
    return store.clusters
      .map((cluster) => {
        const members = store.posts.filter((p) => cluster.memberships.some((m) => m.postId === p.id));
        const uniqueContributors = new Set(members.map((m) => m.authorId)).size;
        const totalExperiences = members.reduce((acc, m) => acc + m.experienceCount, 0);
        const states = Array.from(
          new Set(
            members
              .map((m) => m.location?.split(",").pop()?.trim())
              .filter(Boolean) as string[]
          )
        );
        return { cluster, submissions: members.length, uniqueContributors, totalExperiences, states };
      })
      .sort((a, b) => b.totalExperiences - a.totalExperiences);
  }, [store.clusters, store.posts]);

  return (
    <AppShell wide>
      <SectionHeader
        title="Trending Problems"
        description="Calculated directly from available demo submissions and 'I experience this too' counts — no invented growth percentages."
        badge={<DemoBadge />}
      />

      {/* Summary KPIs */}
      <div className="mb-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[#68746B]">
            <span>Total Reports</span>
            <TrendingUp className="h-3.5 w-3.5 text-[#6F914F]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#17211B]">
            {store.posts.length}
          </div>
          <div className="text-[11px] text-[#68746B]">Demo dataset</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[#68746B]">
            <span>Active Clusters</span>
            <Layers className="h-3.5 w-3.5 text-[#6F914F]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#17211B]">
            {store.clusters.length}
          </div>
          <div className="text-[11px] text-[#68746B]">Semantic groups</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[#68746B]">
            <span>Contributors</span>
            <Users className="h-3.5 w-3.5 text-[#6F914F]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#17211B]">
            {store.users.length}
          </div>
          <div className="text-[11px] text-[#68746B]">Fictional demo profiles</div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-[#68746B]">
            <span>&ldquo;Me Too&rdquo; Signals</span>
            <MapPin className="h-3.5 w-3.5 text-[#6F914F]" />
          </div>
          <div className="mt-1.5 text-2xl font-semibold tabular-nums text-[#17211B]">
            {store.posts.reduce((s, p) => s + p.experienceCount, 0)}
          </div>
          <div className="text-[11px] text-[#68746B]">Sample signals</div>
        </Card>
      </div>

      {/* Real Time-Series Activity Chart */}
      <Card className="mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#17211B]">
              Submissions & Discussions Over Time (Window: Last {windowDays} Days)
            </h2>
            <p className="text-xs text-[#68746B]">
              Aggregated strictly from stored record timestamps — zero manufactured growth percentages.
            </p>
          </div>
          <div className="flex gap-1">
            {[7, 14, 30].map((d) => (
              <button
                key={d}
                onClick={() => setWindowDays(d)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium cursor-pointer ${
                  windowDays === d ? "bg-[#17211B] text-white" : "bg-[#EDF0EB] text-[#68746B]"
                }`}
              >
                {d}d
              </button>
            ))}
          </div>
        </div>
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeSeriesData} margin={{ top: 5, right: 12, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDF0EB" />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: "#68746B" }} />
              <YAxis tick={{ fontSize: 11, fill: "#68746B" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #DDE4DA",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Line type="monotone" dataKey="submissions" name="New Submissions" stroke="#17211B" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="discussions" name="Comments" stroke="#6F914F" strokeWidth={2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Category Distribution Chart */}
      <Card className="mb-6 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#17211B]">
              &ldquo;I Experience This Too&rdquo; Signals by Category
            </h2>
            <p className="text-xs text-[#68746B]">
              Summed from actual posts in the local store.
            </p>
          </div>
          <DemoBadge />
        </div>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={categoryData} margin={{ top: 5, right: 10, left: -15, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDF0EB" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#68746B" }}
                angle={-20}
                textAnchor="end"
              />
              <YAxis tick={{ fontSize: 11, fill: "#68746B" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #DDE4DA",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="experiences" name="Experience Signals" fill="#6F914F" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Ranked Clusters */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-[#17211B]">Top Problem Clusters by Signal Volume</h2>
        {topClusters.map(({ cluster, submissions, uniqueContributors, totalExperiences, states }, idx) => (
          <Link key={cluster.id} href={`/clusters/${cluster.id}`}>
            <Card className="flex flex-wrap items-center justify-between gap-4 p-4 transition-colors hover:border-[#6F914F]/70">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EDF0EB] text-xs font-semibold tabular-nums text-[#17211B]">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#17211B]">{cluster.title}</span>
                    <Badge variant="accent">{cluster.category}</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#68746B]">
                    <span>{submissions} submissions</span>
                    <span>{uniqueContributors} unique contributors</span>
                    {states.length > 0 && <span>States: {states.join(", ")}</span>}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-semibold tabular-nums text-[#17211B]">
                  {totalExperiences}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-[#68746B]">signals</div>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
