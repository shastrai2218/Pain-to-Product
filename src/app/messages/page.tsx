"use client";

import React, { useState } from "react";
import { Send, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Avatar, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { cn, timeAgo } from "@/lib/utils";

export default function MessagesPage() {
  const { store, currentUser, sendMessage } = useStore();
  const [activeId, setActiveId] = useState(store.conversations[0]?.id ?? "");
  const [text, setText] = useState("");

  const active = store.conversations.find((c) => c.id === activeId) ?? store.conversations[0];

  const getConvoTitle = (c: typeof active) => {
    if (!c) return "Conversation";
    if (c.isGroup && c.title) return c.title;
    const otherId = c.participantIds.find((id) => id !== currentUser.id);
    return store.users.find((u) => u.id === otherId)?.name ?? "Community Member";
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !text.trim()) return;
    sendMessage(active.id, text);
    setText("");
  };

  return (
    <AppShell wide>
      <SectionHeader
        title="Messages"
        description="Private 1:1 threads and problem-cluster working groups."
        badge={<DemoBadge />}
      />

      <div className="grid gap-4 md:grid-cols-12">
        <Card className="p-2 md:col-span-4 space-y-1">
          {store.conversations.map((c) => {
            const last = c.messages[c.messages.length - 1];
            const otherId = c.participantIds.find((id) => id !== currentUser.id);
            const otherUser = store.users.find((u) => u.id === otherId);
            return (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-xl p-2.5 text-left transition-colors cursor-pointer",
                  active?.id === c.id ? "bg-[#EDF0EB]" : "hover:bg-[#F5F6F3]"
                )}
              >
                {c.isGroup ? (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#17211B] text-[#D9F2A2]">
                    <Users className="h-4 w-4" />
                  </div>
                ) : (
                  <Avatar user={otherUser} size="sm" />
                )}
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[#17211B]">
                    {getConvoTitle(c)}
                  </div>
                  <div className="truncate text-[11px] text-[#68746B]">
                    {last?.body ?? "No messages yet"}
                  </div>
                </div>
              </button>
            );
          })}
        </Card>

        <Card className="flex h-[500px] flex-col md:col-span-8">
          {active && (
            <>
              <div className="border-b border-[#EDF0EB] px-4 py-3">
                <div className="text-sm font-semibold text-[#17211B]">{getConvoTitle(active)}</div>
                <div className="text-[11px] text-[#68746B]">
                  {active.participantIds.length} participants · Private conversation
                </div>
              </div>
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
                {active.messages.map((m) => {
                  const mine = m.senderId === currentUser.id;
                  const sender = store.users.find((u) => u.id === m.senderId);
                  return (
                    <div
                      key={m.id}
                      className={cn("flex flex-col", mine ? "items-end" : "items-start")}
                    >
                      <div className="mb-0.5 text-[10px] text-[#68746B]">
                        {mine ? "You" : sender?.name} · {timeAgo(m.createdAt)}
                      </div>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed",
                          mine
                            ? "bg-[#17211B] text-white"
                            : "bg-[#F5F6F3] text-[#17211B] border border-[#DDE4DA]"
                        )}
                      >
                        {m.body}
                      </div>
                    </div>
                  );
                })}
              </div>
              <form onSubmit={handleSend} className="flex gap-2 border-t border-[#EDF0EB] p-3">
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-xs outline-none focus:border-[#6F914F] focus:bg-white"
                />
                <Button type="submit" size="sm" disabled={!text.trim()}>
                  <Send className="h-3.5 w-3.5" /> Send
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
