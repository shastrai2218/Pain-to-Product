"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Briefcase, Bookmark, FileText, Users, Shield, Send, Check, X } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Avatar, Badge, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { STAGE_LABELS } from "@/lib/utils";

export default function FounderWorkspacePage() {
  const { store, currentUser, sendBetaRequest, respondBetaRequest, saveResearchNote } = useStore();
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");

  const myOpps = store.opportunities.filter((o) => store.workspaceOpportunityIds.includes(o.id));
  const savedPosts = store.posts.filter((p) => store.bookmarkedPostIds.includes(p.id));
  const consentingTesters = store.users.filter(
    (u) => u.id !== currentUser.id && (u.consentBetaMatching || u.consentInterviews)
  );
  const incomingRequests = store.betaRequests.filter((r) => r.recipientId === currentUser.id);

  return (
    <AppShell wide>
      <SectionHeader
        title="Founder Workspace"
        description="Track your active opportunities, saved signals, research notes, and consent-based beta tester invitations."
        badge={<DemoBadge />}
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Active Opportunities */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
              <Briefcase className="h-4 w-4 text-[#6F914F]" /> My Opportunities ({myOpps.length})
            </h2>
            <Link href="/opportunities" className="text-xs font-medium text-[#6F914F] hover:underline">
              Browse more →
            </Link>
          </div>
          <div className="space-y-2.5">
            {myOpps.map((o) => (
              <div key={o.id} className="rounded-xl border border-[#EDF0EB] bg-[#F5F6F3] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#17211B]">{o.title}</span>
                  <Badge variant="lime">{STAGE_LABELS[o.stage]}</Badge>
                </div>
                <p className="mt-1 text-[11px] text-[#68746B]">{o.targetCustomers}</p>
              </div>
            ))}
          </div>
        </Card>

        {/* Saved Problem Posts */}
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
              <Bookmark className="h-4 w-4 text-[#6F914F]" /> Saved Problems ({savedPosts.length})
            </h2>
            <Link href="/saved" className="text-xs font-medium text-[#6F914F] hover:underline">
              View all →
            </Link>
          </div>
          <div className="space-y-2.5">
            {savedPosts.slice(0, 4).map((p) => (
              <div key={p.id} className="rounded-xl border border-[#EDF0EB] bg-[#F5F6F3] p-3">
                <div className="text-xs font-semibold text-[#17211B]">{p.title}</div>
                <div className="mt-1 text-[11px] text-[#68746B]">
                  {p.category} · {p.experienceCount} experience signals
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Beta Tester & Interview Matching (Consent-first) */}
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#17211B]">
                <Users className="h-4 w-4 text-[#6F914F]" /> Consent-Based Beta Tester Matching
              </h2>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#68746B]">
                <Shield className="h-3 w-3 text-[#6F914F]" />
                Private emails and contact details are never exposed automatically.
              </p>
            </div>
            <DemoBadge />
          </div>

          {incomingRequests.length > 0 && (
            <div className="mb-4 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#68746B]">
                Incoming Invitations
              </div>
              {incomingRequests.map((req) => {
                const sender = store.users.find((u) => u.id === req.senderId);
                return (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#C7DFB1] bg-[#F4F9EB] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar user={sender} size="sm" />
                      <div>
                        <div className="text-xs font-semibold text-[#17211B]">
                          {sender?.name} invited you ({req.requestType.replace("_", " ")})
                        </div>
                        <div className="text-[11px] text-[#38443C]">{req.message}</div>
                      </div>
                    </div>
                    {req.status === "pending" ? (
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="primary" onClick={() => respondBetaRequest(req.id, "accepted")}>
                          <Check className="h-3 w-3" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => respondBetaRequest(req.id, "declined")}>
                          <X className="h-3 w-3" /> Decline
                        </Button>
                      </div>
                    ) : (
                      <Badge variant="neutral">{req.status}</Badge>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {consentingTesters.map((u) => (
              <div key={u.id} className="flex flex-col justify-between rounded-xl border border-[#DDE4DA] p-3.5">
                <div className="flex items-start gap-2.5">
                  <Avatar user={u} size="sm" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[#17211B]">{u.name}</div>
                    <div className="truncate text-[11px] text-[#68746B]">{u.location}</div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {u.consentBetaMatching && <Badge variant="lime">Beta ok</Badge>}
                      {u.consentInterviews && <Badge variant="accent">Interviews ok</Badge>}
                    </div>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-3 w-full"
                  onClick={() =>
                    sendBetaRequest({
                      recipientId: u.id,
                      requestType: "interview",
                      message: "Hi! We saw your insights on Pain-to-Product and would love to invite you to a 15-min feedback chat.",
                    })
                  }
                >
                  <Send className="h-3 w-3" /> Send Invite
                </Button>
              </div>
            ))}
          </div>
        </Card>

        {/* Research Notes */}
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#17211B]">
            <FileText className="h-4 w-4 text-[#6F914F]" /> Research Notes
          </h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!noteTitle.trim() || !noteBody.trim()) return;
              saveResearchNote({ title: noteTitle, content: noteBody });
              setNoteTitle("");
              setNoteBody("");
            }}
            className="mb-4 grid gap-2 sm:grid-cols-3"
          >
            <input
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title"
              className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
            />
            <input
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Key insight or observation..."
              className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
            />
            <Button type="submit" size="sm">Save Note</Button>
          </form>
          <div className="grid gap-3 md:grid-cols-2">
            {store.researchNotes.map((n) => (
              <div key={n.id} className="rounded-xl bg-[#F5F6F3] p-3.5">
                <div className="text-xs font-semibold text-[#17211B]">{n.title}</div>
                <p className="mt-1 text-xs text-[#38443C]">{n.content}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
