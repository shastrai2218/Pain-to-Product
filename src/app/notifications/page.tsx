"use client";

import React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";

export default function NotificationsPage() {
  const { store, markNotificationRead, markAllNotificationsRead } = useStore();
  const unread = store.notifications.filter((n) => !n.isRead).length;

  return (
    <AppShell>
      <SectionHeader
        title="Notifications"
        description={unread > 0 ? `${unread} unread update${unread > 1 ? "s" : ""}` : "You are all caught up."}
        action={
          unread > 0 ? (
            <Button variant="outline" size="sm" onClick={markAllNotificationsRead}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
          ) : undefined
        }
      />

      <div className="space-y-2.5">
        {store.notifications.map((n) => (
          <Link
            key={n.id}
            href={n.linkUrl}
            onClick={() => markNotificationRead(n.id)}
          >
            <Card
              className={cn(
                "flex items-start gap-3 p-4 transition-colors hover:border-[#6F914F]/60",
                !n.isRead && "border-[#C7DFB1] bg-[#F8FBF3]"
              )}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF0EB] text-[#6F914F]">
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#17211B]">{n.title}</span>
                  <span className="text-[11px] text-[#68746B]">{timeAgo(n.createdAt)}</span>
                </div>
                <p className="mt-0.5 text-xs text-[#68746B]">{n.body}</p>
                {!n.isRead && (
                  <Badge variant="lime" className="mt-1.5">Unread</Badge>
                )}
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </AppShell>
  );
}
