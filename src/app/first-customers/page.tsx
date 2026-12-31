"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Check,
  Handshake,
  Lock,
  Send,
  ShieldCheck,
  Users,
  X,
  Globe,
  ExternalLink,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, EpistemicBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { buildUnifiedAndMergedProblems } from "@/lib/problem-grouping";
import { cn, timeAgo } from "@/lib/utils";
import type { ExternalSourceRecord } from "@/lib/external/types";

interface IntroRequestItem {
  id: string;
  founderName: string;
  productName: string;
  productSummary: string;
  demoUrl?: string;
  problemRef: string;
  problemTitle: string;
  requestType: "beta_test" | "interview" | "early_access";
  message: string;
  eligibleOptedInCount: number;
  externalVoicesCount: number;
  status: "pending" | "accepted" | "declined";
  feedbackNote?: string;
  createdAt: string;
  respondedAt?: string;
}

export default function GetFirstCustomersPage() {
  const { store, currentUser, updateProfile, toast } = useStore();
  const [liveSignals, setLiveSignals] = useState<ExternalSourceRecord[]>([]);
  const [requests, setRequests] = useState<IntroRequestItem[]>([]);
  const [selectedProblemId, setSelectedProblemId] = useState<string>("");
  const [productName, setProductName] = useState("");
  const [productSummary, setProductSummary] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [requestType, setRequestType] = useState<"beta_test" | "interview" | "early_access">("beta_test");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});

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

    fetch("/api/v1/first-customers", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { requests?: IntroRequestItem[] } } | null) => {
        if (!active || !payload?.data?.requests) return;
        setRequests(payload.data.requests);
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

  const problems = grouped.mergedGroups;
  const activeProblem = problems.find((p) => p.id === selectedProblemId) ?? problems[0];

  // Count strictly native opted-in users (NEVER count external public Q&A contributors as reachable!)
  const eligibleOptedInCount = useMemo(
    () =>
      store.users.filter(
        (u) => !u.isDemo && (u.consentBetaMatching || u.consentInterviews)
      ).length,
    [store.users]
  );

  const externalVoicesCount = activeProblem
    ? activeProblem.items.filter((i) => i.isExternal).length
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProblem) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/first-customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          founderName: currentUser.id ? currentUser.name : "Founder",
          productName,
          productSummary,
          demoUrl: demoUrl.trim() || undefined,
          problemRef: activeProblem.id,
          problemTitle: activeProblem.title,
          requestType,
          message,
          eligibleOptedInCount,
          externalVoicesCount,
        }),
      });
      const payload = (await res.json()) as {
        data?: IntroRequestItem;
        error?: { message: string };
      };
      if (!res.ok || !payload.data) {
        toast("Could not send request", payload.error?.message ?? "Check your inputs.", "error");
        return;
      }
      setRequests((prev) => [payload.data!, ...prev]);
      setProductName("");
      setProductSummary("");
      setDemoUrl("");
      setMessage("");
      toast(
        "Intro request prepared",
        "Private details stay hidden. Only explicitly consenting participants will connect.",
        "success"
      );
    } catch {
      toast("Network error", "Could not save your request.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespond = async (id: string, status: "accepted" | "declined") => {
    const res = await fetch("/api/v1/first-customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status,
        feedbackNote: feedbackDrafts[id]?.trim() || undefined,
      }),
    });
    if (res.ok) {
      const payload = (await res.json()) as { data?: IntroRequestItem };
      if (payload.data) {
        setRequests((prev) => prev.map((r) => (r.id === id ? payload.data! : r)));
        toast(
          status === "accepted" ? "Invitation accepted" : "Invitation declined",
          status === "accepted"
            ? "You consented to connect with this builder."
            : "Your contact details remain completely private.",
          "success"
        );
      }
    }
  };

  const acceptedCount = requests.filter((r) => r.status === "accepted").length;
  const pendingCount = requests.filter((r) => r.status === "pending").length;

  return (
    <AppShell wide>
      <SectionHeader
        eyebrow="Consent-First Matching"
        title="Get First Customers"
        description="Built something to solve a real problem here? Prepare a transparent invitation for people who explicitly opted in to hearing from builders. Private contact info is never exposed automatically."
      />

      {/* Your Personal Opt-In Control */}
      <Card className="mb-6 border-[#C7DFB1] bg-[#F6FAF0] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3 max-w-2xl">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#D9F2A2] text-[#17211B]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#17211B]">
              Your Solution Invitation Consent
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#4E5A51]">
              {currentUser.consentBetaMatching
                ? "You are opted in to receive transparent intros from builders solving problems you care about. You can accept or decline every request."
                : "Currently private. Builders cannot reach out to you unless you opt in — and even then, your email stays hidden until you accept."}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant={currentUser.consentBetaMatching ? "lime" : "primary"}
          onClick={() => {
            const next = !currentUser.consentBetaMatching;
            updateProfile({ consentBetaMatching: next, consentInterviews: next });
            toast(
              next ? "Opted in to builder invites" : "Invites paused",
              next
                ? "You will see transparent requests here to accept or decline."
                : "Builders will no longer include you in eligible counts.",
              "success"
            );
          }}
        >
          {currentUser.consentBetaMatching ? "Opted In (Click to Pause)" : "Opt In to Test Solutions"}
        </Button>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT: Founder Intro Request Builder */}
        <Card className="p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-[#6F914F]">
            <Handshake className="h-4 w-4" /> Step 1 · Solution Profile &amp; Request
          </div>
          <h2 className="mt-1.5 font-display text-2xl font-medium text-[#17211B]">
            Introduce what you built
          </h2>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#17211B]">
                Which Problem Statement are you solving?
              </label>
              <select
                value={activeProblem?.id ?? ""}
                onChange={(e) => setSelectedProblemId(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
                required
              >
                {problems.length === 0 ? (
                  <option value="">No merged problems available yet</option>
                ) : (
                  problems.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.peopleCount} voices)
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Privacy-Safe Audience Preview */}
            {activeProblem && (
              <div className="grid gap-3 rounded-2xl border border-[#DDE4DA] bg-[#F5F6F3] p-4 sm:grid-cols-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#4E6B33]">
                    <Users className="h-3.5 w-3.5" /> Reachable Opted-In Pool
                  </div>
                  <div className="mt-1 font-display text-3xl font-medium text-[#17211B] tabular-nums">
                    {eligibleOptedInCount}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#69736B]">
                    Native users who explicitly opted in. Zero private emails shown.
                  </p>
                </div>
                <div className="sm:border-l sm:border-[#DDE4DA] sm:pl-4">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#69736B]">
                    <Lock className="h-3.5 w-3.5" /> Public Q&amp;A Voices
                  </div>
                  <div className="mt-1 font-display text-3xl font-medium text-[#69736B] tabular-nums">
                    {externalVoicesCount}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#69736B]">
                    Evidence only — external contributors are never exposed or contacted.
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4E5A51]">Product name</label>
                <input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g., FixCheck"
                  className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4E5A51]">Invitation type</label>
                <select
                  value={requestType}
                  onChange={(e) => setRequestType(e.target.value as typeof requestType)}
                  className="w-full rounded-xl border border-[#DDE4DA] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
                >
                  <option value="beta_test">Private Beta Test</option>
                  <option value="interview">15-min Problem Interview</option>
                  <option value="early_access">Early Access Invite</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4E5A51]">
                What does your solution do?
              </label>
              <input
                value={productSummary}
                onChange={(e) => setProductSummary(e.target.value)}
                placeholder="One honest sentence describing how it helps with this exact problem..."
                className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
                minLength={10}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4E5A51]">
                Prototype or website URL (optional)
              </label>
              <input
                value={demoUrl}
                onChange={(e) => setDemoUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4E5A51]">
                Transparent introduction message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                placeholder="Share why you noticed this problem, what you are asking for (time/feedback/pricing), and what early users get in return..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3.5 text-sm outline-none focus:border-[#6F914F]"
                minLength={12}
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-[11px] text-[#69736B]">
                No promises of guaranteed customers — consent drives every connection.
              </span>
              <Button type="submit" size="lg" disabled={submitting || !activeProblem}>
                <Send className="h-4 w-4 text-[#D9F2A2]" />
                {submitting ? "Sending..." : "Send Intro Request"}
              </Button>
            </div>
          </form>
        </Card>

        {/* RIGHT: Progress Tracker & Consent Inbox */}
        <div className="space-y-5 lg:col-span-5">
          <Card className="p-5">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#69736B]">
              Introduction Tracker
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl bg-[#F5F6F3] p-3">
                <div className="font-display text-2xl font-medium tabular-nums text-[#17211B]">
                  {requests.length}
                </div>
                <div className="text-[10.5px] text-[#69736B]">Sent</div>
              </div>
              <div className="rounded-2xl bg-[#F9EFE0] p-3">
                <div className="font-display text-2xl font-medium tabular-nums text-[#7C5012]">
                  {pendingCount}
                </div>
                <div className="text-[10.5px] text-[#7C5012]">Pending</div>
              </div>
              <div className="rounded-2xl bg-[#D9F2A2] p-3">
                <div className="font-display text-2xl font-medium tabular-nums text-[#17211B]">
                  {acceptedCount}
                </div>
                <div className="text-[10.5px] text-[#17211B]">Consented</div>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="font-display text-lg font-medium text-[#17211B]">
              Transparent Requests &amp; Responses
            </h2>
            <p className="mt-0.5 text-xs text-[#69736B]">
              Review incoming invites below — accept to connect, or decline privately.
            </p>

            {requests.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-[#DDE4DA] p-6 text-center text-xs text-[#69736B]">
                No intro requests submitted yet. Use the form on the left to prepare your first consent-based beta invite.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {requests.map((req) => (
                  <div
                    key={req.id}
                    className={cn(
                      "rounded-2xl border p-4 text-xs",
                      req.status === "accepted"
                        ? "border-[#C7DFB1] bg-[#F6FAF0]"
                        : "border-[#DDE4DA] bg-white"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#17211B]">{req.productName}</span>
                      <Badge
                        variant={
                          req.status === "accepted"
                            ? "lime"
                            : req.status === "declined"
                            ? "neutral"
                            : "warning"
                        }
                      >
                        {req.status}
                      </Badge>
                    </div>
                    <div className="mt-1 text-[11px] text-[#69736B]">
                      For: <strong className="text-[#17211B]">{req.problemTitle}</strong> ·{" "}
                      {timeAgo(req.createdAt)}
                    </div>
                    <p className="mt-2 leading-relaxed text-[#2B362F]">{req.message}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[10.5px] text-[#69736B]">
                      <EpistemicBadge kind="community_story" className="text-[10px]" />
                      <span>{req.eligibleOptedInCount} opted-in pool</span>
                      <span>· {req.externalVoicesCount} external (uncontacted)</span>
                      {req.demoUrl && (
                        <a
                          href={req.demoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-[#4E6B33] hover:underline"
                        >
                          Preview <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    {req.status === "pending" && (
                      <div className="mt-3 space-y-2 border-t border-[#EDF0EB] pt-3">
                        <input
                          value={feedbackDrafts[req.id] ?? ""}
                          onChange={(e) =>
                            setFeedbackDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          placeholder="Optional feedback note..."
                          className="w-full rounded-full border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3 py-1.5 text-[11px] outline-none focus:border-[#6F914F]"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => handleRespond(req.id, "accepted")}
                          >
                            <Check className="h-3 w-3" /> Accept &amp; Connect
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleRespond(req.id, "declined")}
                          >
                            <X className="h-3 w-3" /> Decline
                          </Button>
                        </div>
                      </div>
                    )}

                    {req.feedbackNote && (
                      <div className="mt-2 rounded-xl bg-white/80 px-3 py-1.5 text-[11px] text-[#2B362F]">
                        <strong>Note:</strong> {req.feedbackNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-4 text-xs text-[#69736B] leading-relaxed">
            <div className="flex items-center gap-1.5 font-semibold text-[#17211B] mb-1">
              <Globe className="h-3.5 w-3.5 text-[#6F914F]" /> External Attribution Policy
            </div>
            Real problems gathered from Stack Exchange or Hacker News remain strictly attributed research signals. We never scrape private contact info or message external contributors.{" "}
            <Link href="/legal#attribution" className="text-[#4E6B33] hover:underline">
              Read policy →
            </Link>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
