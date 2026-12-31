"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Plus, FlaskConical, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { ExperimentType } from "@/lib/types";

export default function ValidationLabPage() {
  const { store, createExperiment, recordExperimentSignal } = useStore();
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [experimentType, setExperimentType] = useState<ExperimentType>("interview");
  const [hypothesis, setHypothesis] = useState("");
  const [targetAudience, setTargetAudience] = useState("");
  const [opportunityId, setOpportunityId] = useState(store.opportunities[0]?.id ?? "");

  const funnelData = useMemo(() => {
    const totals = store.experiments.reduce(
      (acc, e) => {
        acc.likes += e.metrics.likes;
        acc.interest += e.metrics.expressionsOfInterest;
        acc.waitlist += e.metrics.waitlistSignups;
        acc.interviews += e.metrics.completedInterviews;
        acc.deposits += e.metrics.deposits;
        acc.purchases += e.metrics.actualPurchases;
        return acc;
      },
      { likes: 0, interest: 0, waitlist: 0, interviews: 0, deposits: 0, purchases: 0 }
    );
    return [
      { stage: "Likes", count: totals.likes },
      { stage: "Interest", count: totals.interest },
      { stage: "Waitlist", count: totals.waitlist },
      { stage: "Interviews", count: totals.interviews },
      { stage: "Deposits", count: totals.deposits },
      { stage: "Purchases", count: totals.purchases },
    ];
  }, [store.experiments]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !hypothesis.trim()) return;
    createExperiment({
      name,
      experimentType,
      hypothesis,
      targetAudience: targetAudience || "Target users",
      opportunityId: opportunityId || undefined,
      questions: ["How do you handle this problem today?", "What did the current workaround cost you?"],
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    });
    setName("");
    setHypothesis("");
    setTargetAudience("");
    setModalOpen(false);
  };

  return (
    <AppShell wide>
      <SectionHeader
        title="Validation Lab"
        description="Separate weak signals (likes) from strong commitment (completed interviews, deposits, actual purchases)."
        badge={<DemoBadge />}
        action={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Experiment
          </Button>
        }
      />

      {/* Aggregate Evidence Chart */}
      <Card className="mb-6 p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#17211B]">
              Commitment Hierarchy Across All Experiments
            </h2>
            <p className="text-xs text-[#68746B]">
              Never mistake likes for willingness to pay. Sample demo figures shown.
            </p>
          </div>
          <DemoBadge />
        </div>
        <div className="h-[230px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={funnelData} margin={{ top: 5, right: 10, left: -18, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EDF0EB" />
              <XAxis dataKey="stage" tick={{ fontSize: 11, fill: "#68746B" }} />
              <YAxis tick={{ fontSize: 11, fill: "#68746B" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #DDE4DA",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Bar dataKey="count" fill="#17211B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {/* Experiments List */}
      <div className="space-y-4">
        {store.experiments.map((exp) => (
          <Card key={exp.id} className="p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="accent">
                    <FlaskConical className="h-3 w-3" /> {exp.experimentType.replace("_", " ")}
                  </Badge>
                  <Badge variant={exp.status === "active" ? "lime" : "neutral"}>{exp.status}</Badge>
                  <span className="text-[11px] text-[#68746B]">
                    {exp.startDate} → {exp.endDate}
                  </span>
                </div>
                <h3 className="mt-2 text-base font-semibold text-[#17211B]">{exp.name}</h3>
                <p className="mt-1 text-xs text-[#38443C]">
                  <strong>Hypothesis:</strong> {exp.hypothesis}
                </p>
                <p className="mt-1 text-[11px] text-[#68746B]">
                  <strong>Audience:</strong> {exp.targetAudience}
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
              {(
                [
                  ["likes", "Likes"],
                  ["expressionsOfInterest", "Interest"],
                  ["waitlistSignups", "Waitlist"],
                  ["completedInterviews", "Interviews"],
                  ["deposits", "Deposits"],
                  ["actualPurchases", "Purchases"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => recordExperimentSignal(exp.id, key)}
                  className="rounded-xl border border-[#DDE4DA] bg-[#F5F6F3] p-2.5 text-center transition-colors hover:border-[#6F914F] hover:bg-[#EAF1E2] cursor-pointer"
                  title={`Click to log +1 ${label}`}
                >
                  <div className="text-base font-semibold tabular-nums text-[#17211B]">
                    {exp.metrics[key]}
                  </div>
                  <div className="text-[10px] text-[#68746B]">{label} (+1)</div>
                </button>
              ))}
            </div>

            <div className="mt-3 rounded-xl bg-[#EDF0EB]/70 px-3 py-2 text-xs text-[#38443C]">
              <strong>Current conclusion:</strong> {exp.conclusion}
            </div>
          </Card>
        ))}
      </div>

      {/* Create Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4">
          <Card className="w-full max-w-lg p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#17211B]">Create Validation Experiment</h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 hover:bg-[#EDF0EB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Experiment name"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-sm outline-none focus:border-[#6F914F]"
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={experimentType}
                  onChange={(e) => setExperimentType(e.target.value as ExperimentType)}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                >
                  <option value="survey">Customer Survey</option>
                  <option value="interview">Customer Interviews</option>
                  <option value="landing_page">Landing Page Test</option>
                  <option value="waitlist">Waitlist</option>
                  <option value="pricing_test">Pricing Test</option>
                  <option value="concept_test">Concept Test</option>
                  <option value="deposit">Refundable Deposit</option>
                  <option value="preorder">Preorder</option>
                  <option value="paid_pilot">Paid Pilot</option>
                </select>
                <select
                  value={opportunityId}
                  onChange={(e) => setOpportunityId(e.target.value)}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none"
                >
                  {store.opportunities.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title.slice(0, 34)}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                value={hypothesis}
                onChange={(e) => setHypothesis(e.target.value)}
                rows={3}
                placeholder="Falsifiable hypothesis (e.g., 7 of 10 users will agree to...)"
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
                required
              />
              <input
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value)}
                placeholder="Target audience"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
              />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">Launch Experiment</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
