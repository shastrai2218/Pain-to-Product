"use client";

import React from "react";
import { ShieldCheck, RotateCcw, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { timeAgo } from "@/lib/utils";

export default function AdminPanelPage() {
  const { store, currentUser, resolveDispute, resetDemoData } = useStore();
  const isAdmin = currentUser.systemRole === "admin" || currentUser.systemRole === "moderator";

  return (
    <AppShell wide>
      <SectionHeader
        title="Admin & Moderation Panel"
        description="AI cluster dispute review, governance controls, audit logs, and platform metrics."
        badge={<DemoBadge />}
        action={
          <Button variant="outline" size="sm" onClick={resetDemoData}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </Button>
        }
      />

      {!isAdmin && (
        <Card className="mb-5 border-[#EBD6AE] bg-[#FDF8EE] p-4 text-xs text-[#8A5A17]">
          <AlertTriangle className="mr-1.5 inline h-4 w-4" />
          Note: Your active profile is signed in as <strong>{currentUser.systemRole}</strong>. In
          production, admin APIs enforce server-side RBAC.
        </Card>
      )}

      {/* Platform Stats */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <div className="text-[11px] text-[#68746B]">Users</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{store.users.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-[#68746B]">Posts</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{store.posts.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-[#68746B]">Clusters</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{store.clusters.length}</div>
        </Card>
        <Card className="p-4">
          <div className="text-[11px] text-[#68746B]">Open Disputes</div>
          <div className="mt-1 text-2xl font-semibold tabular-nums text-[#8A5A17]">
            {store.disputes.filter((d) => d.status === "open").length}
          </div>
        </Card>
      </div>

      {/* AI Clustering Dispute Queue */}
      <Card className="mb-6 p-5">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#17211B]">
          <ShieldCheck className="h-4 w-4 text-[#6F914F]" />
          AI Cluster Dispute Queue
        </div>
        {store.disputes.length === 0 ? (
          <p className="text-xs text-[#68746B]">No disputes in the queue.</p>
        ) : (
          <div className="space-y-3">
            {store.disputes.map((d) => {
              const cluster = store.clusters.find((c) => c.id === d.clusterId);
              const reporter = store.users.find((u) => u.id === d.reporterId);
              return (
                <div key={d.id} className="rounded-xl border border-[#DDE4DA] bg-[#F5F6F3] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={d.status === "open" ? "warning" : "accent"}>{d.status}</Badge>
                        <Badge variant="outline">{d.disputeType.replace("_", " ")}</Badge>
                        <span className="text-[11px] text-[#68746B]">
                          by {reporter?.name} · {timeAgo(d.createdAt)}
                        </span>
                      </div>
                      <div className="mt-1.5 text-sm font-semibold text-[#17211B]">
                        {cluster?.title ?? d.clusterId}
                      </div>
                      <p className="mt-1 text-xs text-[#38443C]">{d.reason}</p>
                      {d.resolutionNote && (
                        <p className="mt-1 text-[11px] font-medium text-[#6F914F]">
                          Resolution: {d.resolutionNote}
                        </p>
                      )}
                    </div>
                    {d.status === "open" && (
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() =>
                            resolveDispute(d.id, "resolved", "Approved for split/review in next batch.")
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Resolve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            resolveDispute(d.id, "dismissed", "Grouping retained after human check.")
                          }
                        >
                          <XCircle className="h-3.5 w-3.5" /> Dismiss
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Content Moderation Reports */}
      <Card className="mb-6 p-5">
        <h2 className="mb-3 text-sm font-semibold text-[#17211B]">
          Content Moderation Reports ({store.reports.length})
        </h2>
        {store.reports.length === 0 ? (
          <p className="text-xs text-[#68746B]">No reported content.</p>
        ) : (
          <div className="space-y-2.5">
            {store.reports.map((rep) => (
              <div key={rep.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DDE4DA] bg-[#F5F6F3] px-3.5 py-2.5 text-xs">
                <div>
                  <Badge variant={rep.status === "open" ? "warning" : "neutral"} className="mr-2">
                    {rep.status}
                  </Badge>
                  <span className="font-medium text-[#17211B]">{rep.targetType}:{rep.targetId}</span>
                  <span className="ml-2 text-[#68746B]">{rep.reason}</span>
                </div>
                <span className="text-[11px] text-[#68746B]">{timeAgo(rep.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Audit Logs */}
      <Card className="p-5">
        <h2 className="mb-3 text-sm font-semibold text-[#17211B]">Recent Audit Logs</h2>
        <div className="divide-y divide-[#EDF0EB]">
          {store.auditLogs.slice(0, 12).map((log) => {
            const actor = store.users.find((u) => u.id === log.actorId);
            return (
              <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-[#17211B]">
                    {log.action}
                  </span>
                  <span className="ml-2 text-[#68746B]">{log.note}</span>
                </div>
                <span className="text-[11px] text-[#68746B]">
                  {actor?.username ?? "system"} · {timeAgo(log.createdAt)}
                </span>
              </div>
            );
          })}
        </div>
      </Card>
    </AppShell>
  );
}
