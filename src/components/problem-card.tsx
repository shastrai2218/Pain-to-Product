"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Sparkles,
  Hand,
  Send,
  MoreHorizontal,
  Flag,
  BadgeCheck,
} from "lucide-react";
import type { ProblemPost } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Avatar, Button } from "./ui";
import { cn, timeAgo } from "@/lib/utils";

/**
 * Clean X/Threads-style feed item — minimal borders, generous spacing, zero portal clutter.
 */
export function ProblemCard({ post, flush = false }: { post: ProblemPost; flush?: boolean }) {
  const {
    store,
    toggleLikePost,
    toggleExperiencePost,
    toggleBookmarkPost,
    sharePost,
    reportContent,
    addComment,
  } = useStore();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");
  const [burstVisible, setBurstVisible] = useState(false);

  const handleDoubleTap = () => {
    setBurstVisible(true);
    setTimeout(() => setBurstVisible(false), 650);
    if (!experienced) {
      toggleExperiencePost(post.id);
    }
  };

  const author = store.users.find((u) => u.id === post.authorId);
  const cluster = post.clusterId
    ? store.clusters.find((c) => c.id === post.clusterId)
    : undefined;
  const comments = store.comments.filter((c) => c.postId === post.id);

  const liked = store.likedPostIds.includes(post.id);
  const experienced = store.experiencedPostIds.includes(post.id);
  const bookmarked = store.bookmarkedPostIds.includes(post.id);

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText("");
  };

  return (
    <article
      onDoubleClick={handleDoubleTap}
      className={cn(
        "relative select-none transition-colors hover:bg-[#FAFBF9]",
        flush
          ? "border-b border-[#E3E8DF] px-4 py-3.5 sm:px-5"
          : "rounded-2xl border border-[#DDE4DA] bg-white px-4 py-3.5 sm:px-5"
      )}
    >
      {/* Instagram-style double-tap confirmation burst */}
      {burstVisible && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
          <div className="flex flex-col items-center gap-1 rounded-3xl bg-[#17211B]/85 px-6 py-4 text-white shadow-xl animate-bounce">
            <Hand className="h-9 w-9 text-[#D9F2A2]" />
            <span className="text-xs font-semibold">I face this too</span>
          </div>
        </div>
      )}
      <div className="flex items-start gap-3">
        <Avatar user={author} size="md" className="mt-0.5 shrink-0" />
        <div className="min-w-0 flex-1">
          {/* Single clean header line */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-[13.5px]">
              <span className="inline-flex items-center gap-1 truncate font-semibold text-[#17211B]">
                {author?.name ?? "Member"}
                {author?.isVerified && (
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#6F914F]" aria-label="Verified" />
                )}
              </span>
              <span className="truncate text-[#68746B]">@{author?.username ?? "member"}</span>
              <span className="text-[#68746B]">· {timeAgo(post.createdAt)}</span>
              {post.location && (
                <span className="hidden text-xs text-[#68746B] sm:inline">· {post.location}</span>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="rounded-full p-1 text-[#68746B] hover:bg-[#EDF0EB] hover:text-[#17211B] cursor-pointer"
                aria-label="More options"
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-7 z-40 w-40 rounded-xl border border-[#DDE4DA] bg-white p-1 shadow-lg">
                    <button
                      onClick={() => {
                        setMenuOpen(false);
                        setShowReport(true);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-[#8F2D24] hover:bg-[#FCECEB] cursor-pointer"
                    >
                      <Flag className="h-3.5 w-3.5" /> Report post
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Body text */}
          <Link href={`/problems/${post.id}`} className="block">
            {post.title && !post.description.startsWith(post.title.slice(0, 24)) && (
              <p className="mt-1 text-[15px] font-semibold leading-snug text-[#17211B]">
                {post.title}
              </p>
            )}
            <p className="mt-1 whitespace-pre-line text-[15px] leading-[1.45] text-[#1E2922]">
              {post.description}
            </p>
          </Link>

          {post.imageUrl && (
            <div className="mt-2.5 overflow-hidden rounded-2xl border border-[#E3E8DF]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={post.imageUrl} alt={post.title} className="max-h-[340px] w-full object-cover" />
            </div>
          )}

          {/* Subtle topic + optional AI cluster pill */}
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[#6F914F]">#{post.category}</span>
            {cluster && (
              <Link
                href={`/clusters/${cluster.id}`}
                className="inline-flex items-center gap-1 rounded-full bg-[#F4F9EB] px-2.5 py-0.5 text-[11px] font-medium text-[#4A6830] hover:bg-[#E7F2D4]"
              >
                <Sparkles className="h-3 w-3" /> {cluster.title}
              </Link>
            )}
          </div>

          {/* Minimal Social Action Bar */}
          <div className="mt-2.5 flex items-center justify-between text-[#68746B]">
            <div className="flex items-center gap-3 sm:gap-5">
              <button
                onClick={() => toggleExperiencePost(post.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                  experienced
                    ? "bg-[#D9F2A2] text-[#17211B]"
                    : "hover:bg-[#EDF0EB] hover:text-[#17211B]"
                )}
                title="I experience this too"
              >
                <Hand className="h-4 w-4" />
                <span className="tabular-nums">{post.experienceCount}</span>
                <span className="hidden sm:inline">{experienced ? "Real for me" : "I face this"}</span>
              </button>

              <button
                onClick={() => setShowComments((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs hover:bg-[#EDF0EB] hover:text-[#17211B] cursor-pointer"
                aria-label="Reply"
              >
                <MessageCircle className="h-4 w-4" />
                <span className="tabular-nums">{comments.length}</span>
              </button>

              <button
                onClick={() => toggleLikePost(post.id)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs transition-colors cursor-pointer",
                  liked ? "text-[#C63D32]" : "hover:bg-[#FCECEB] hover:text-[#C63D32]"
                )}
                aria-label="Like"
              >
                <Heart className={cn("h-4 w-4", liked && "fill-current")} />
                <span className="tabular-nums">{post.likesCount}</span>
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() => toggleBookmarkPost(post.id)}
                className={cn(
                  "rounded-full p-1.5 hover:bg-[#EDF0EB] cursor-pointer",
                  bookmarked && "text-[#6F914F]"
                )}
                aria-label="Bookmark"
              >
                <Bookmark className={cn("h-4 w-4", bookmarked && "fill-current")} />
              </button>
              <button
                onClick={() => sharePost(post.id)}
                className="rounded-full p-1.5 hover:bg-[#EDF0EB] cursor-pointer"
                aria-label="Share"
              >
                <Share2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          {showReport && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                reportContent("post", post.id, reportReason);
                setReportReason("");
                setShowReport(false);
              }}
              className="mt-2.5 flex gap-2 rounded-xl bg-[#FDF8EE] p-2.5"
            >
              <input
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                placeholder="Reason for reporting..."
                className="flex-1 rounded-lg border border-[#E2CFA3] bg-white px-2.5 py-1 text-xs outline-none"
                minLength={5}
                required
              />
              <Button type="submit" size="sm" variant="danger">Report</Button>
            </form>
          )}

          {/* Lightweight Reply Thread */}
          {showComments && (
            <div className="mt-2.5 space-y-2 border-t border-[#EDF0EB] pt-2.5">
              {comments.map((c) => {
                const ca = store.users.find((u) => u.id === c.authorId);
                return (
                  <div key={c.id} className="flex items-start gap-2 text-xs">
                    <Avatar user={ca} size="xs" />
                    <div>
                      <span className="font-semibold text-[#17211B]">{ca?.name ?? "Member"}</span>
                      <span className="ml-1.5 text-[#68746B]">{timeAgo(c.createdAt)}</span>
                      <p className="mt-0.5 text-[#2E3A32]">{c.body}</p>
                    </div>
                  </div>
                );
              })}
              <form onSubmit={handleComment} className="flex gap-2 pt-1">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a reply..."
                  className="flex-1 rounded-full border border-[#DDE4DA] bg-[#F5F6F3] px-3.5 py-1.5 text-xs outline-none focus:border-[#6F914F] focus:bg-white"
                />
                <Button type="submit" size="sm" className="rounded-full" disabled={!commentText.trim()}>
                  <Send className="h-3 w-3" />
                </Button>
              </form>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
