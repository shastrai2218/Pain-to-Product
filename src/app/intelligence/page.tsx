"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { BrainCircuit, Sparkles, ArrowRight, AlertTriangle, CheckCircle2, Globe } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { matchProblemSubmission } from "@/lib/ai-engine";
import { RELATION_LABELS } from "@/lib/utils";

const SAMPLE_INPUTS = [
  "I have trouble finding reliable drinking water.",
  "Dirty gutter water keeps backing up outside our apartment every morning",
  "Vegetable farmers near Pune lose money when pickup vans arrive late",
  "Hardware shop owners waste hours chasing credit payments on WhatsApp",
];

export default function ProblemIntelligencePage() {
  const { store } = useStore();
  const [testText, setTestText] = useState(
    "Dirty gutter water keeps backing up outside our apartment every morning"
  );

  const liveMatch = useMemo(
    () => matchProblemSubmission(testText, testText, store.posts, store.clusters, 4),
    [testText, store.posts, store.clusters]
  );

  return (
    <AppShell wide>
      <SectionHeader
        title="Problem Intelligence"
        description="Explore master problem clusters, semantic similarity explanations, and the distinction between verified facts, user reports, and AI hypotheses."
        badge={<DemoBadge />}
        action={
          <Link href="/intelligence/external">
            <Button variant="outline" size="sm">
              <Globe className="h-3.5 w-3.5 text-[#6F914F]" /> External Intelligence
            </Button>
          </Link>
        }
      />

      {/* Interactive AI Clustering Sandbox */}
      <Card className="mb-6 border-[#C7DFB1] bg-[#F8FBF3] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
            <Sparkles className="h-4 w-4 text-[#6F914F]" />
            Test Live Semantic Clustering
          </div>
          <Badge variant="outline" className="bg-white">{liveMatch.model}</Badge>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            value={testText}
            onChange={(e) => setTestText(e.target.value)}
            placeholder="Describe any problem in your own words..."
            className="flex-1 rounded-xl border border-[#DDE4DA] bg-white px-3.5 py-2.5 text-sm text-[#17211B] outline-none focus:border-[#6F914F]"
          />
          <Button variant="secondary" onClick={() => setTestText(SAMPLE_INPUTS[Math.floor(Math.random() * SAMPLE_INPUTS.length)])}>
            Try another example
          </Button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {SAMPLE_INPUTS.map((sample) => (
            <button
              key={sample}
              onClick={() => setTestText(sample)}
              className="rounded-full border border-[#DDE4DA] bg-white px-2.5 py-1 text-[11px] text-[#38443C] hover:border-[#6F914F] cursor-pointer"
            >
              {sample.slice(0, 46)}…
            </button>
          ))}
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-[#DDE4DA] bg-white p-3.5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#68746B]">
              Proposed Master Problem Match
            </div>
            {liveMatch.suggestedClusters.length === 0 ? (
              <p className="text-xs text-[#68746B]">No strong cluster match yet — this would start as an independent post.</p>
            ) : (
              <div className="space-y-2.5">
                {liveMatch.suggestedClusters.map((c) => (
                  <Link
                    key={c.clusterId}
                    href={`/clusters/${c.clusterId}`}
                    className="block rounded-xl border border-[#EDF0EB] bg-[#F5F6F3] p-2.5 hover:border-[#6F914F]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#17211B]">{c.title}</span>
                      <Badge variant="lime">{Math.round(c.similarity * 100)}%</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent">{RELATION_LABELS[c.relationType]}</Badge>
                      <span className="text-[10.5px] text-[#68746B]">
                        Shared: {c.sharedConcepts.join(", ") || "semantic context"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DDE4DA] bg-white p-3.5">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#68746B]">
              Related Original Submissions
            </div>
            {liveMatch.similarPosts.length === 0 ? (
              <p className="text-xs text-[#68746B]">No similar posts detected above the threshold.</p>
            ) : (
              <div className="space-y-2">
                {liveMatch.similarPosts.map((p) => (
                  <div key={p.postId} className="rounded-xl border border-[#EDF0EB] p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#17211B]">{p.title}</span>
                      <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#6F914F]">
                        {Math.round(p.similarity * 100)}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#68746B]">{p.explanation}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[#68746B]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#8A5A17]" />
          {liveMatch.note}
        </p>
      </Card>

      {/* Evidence Legend */}
      <div className="mb-5 flex flex-wrap items-center gap-2.5 text-xs text-[#68746B]">
        <span className="font-semibold text-[#17211B]">Epistemic Labels:</span>
        <Badge variant="accent"><CheckCircle2 className="h-3 w-3" /> Verified Fact</Badge>
        <Badge variant="neutral">User Report</Badge>
        <Badge variant="lime">Community-Confirmed</Badge>
        <Badge variant="outline">External Source</Badge>
        <Badge variant="warning">AI Hypothesis</Badge>
      </div>

      {/* Geographic & Category Intelligence Summary */}
      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Card className="p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
            Repeated Problems
          </h3>
          <div className="space-y-1.5 text-xs">
            {[...store.clusters]
              .sort((a, b) => b.memberships.length - a.memberships.length)
              .slice(0, 3)
              .map((c) => (
                <Link key={c.id} href={`/clusters/${c.id}`} className="flex justify-between gap-2 rounded-lg p-1.5 hover:bg-[#F5F6F3]">
                  <span className="truncate text-[#17211B]">{c.title}</span>
                  <span className="shrink-0 tabular-nums font-semibold text-[#6F914F]">{c.memberships.length}</span>
                </Link>
              ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
            Category Distribution
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              store.clusters.reduce((m, c) => m.set(c.category, (m.get(c.category) ?? 0) + 1), new Map<string, number>())
            ).map(([cat, count]) => (
              <Badge key={cat} variant="neutral">
                {cat}: {count}
              </Badge>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#17211B]">
            Geographical Trends
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {Array.from(
              store.posts.reduce((m, p) => {
                const st = p.location?.split(",").pop()?.trim();
                if (st) m.set(st, (m.get(st) ?? 0) + 1);
                return m;
              }, new Map<string, number>())
            )
              .sort((a, b) => b[1] - a[1])
              .slice(0, 5)
              .map(([st, count]) => (
                <Badge key={st} variant="accent">
                  {st} ({count})
                </Badge>
              ))}
          </div>
        </Card>
      </div>

      {/* All Master Problem Clusters */}
      <div className="grid gap-4 md:grid-cols-2">
        {store.clusters.map((cluster) => (
          <Link key={cluster.id} href={`/clusters/${cluster.id}`}>
            <Card className="flex h-full flex-col justify-between p-5 transition-all hover:border-[#6F914F]/70 hover:shadow-sm">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="accent">{cluster.category}</Badge>
                    {cluster.status === "disputed" && <Badge variant="warning">Disputed</Badge>}
                  </div>
                  <Badge variant="lime">{Math.round(cluster.confidence * 100)}% confidence</Badge>
                </div>

                <h2 className="mt-3 text-base font-semibold leading-snug text-[#17211B]">
                  {cluster.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#68746B]">
                  {cluster.statement}
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {cluster.subproblems.map((sp) => (
                    <Badge key={sp.id} variant="outline" className="text-[10.5px]">
                      {sp.title}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#EDF0EB] pt-3 text-xs text-[#68746B]">
                <span className="inline-flex items-center gap-1.5">
                  <BrainCircuit className="h-3.5 w-3.5 text-[#6F914F]" />
                  {cluster.memberships.length} linked reports
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#17211B]">
                  Open research <ArrowRight className="h-3.5 w-3.5 text-[#6F914F]" />
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
