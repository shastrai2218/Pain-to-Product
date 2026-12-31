"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Sparkles,
  Send,
  MoreHorizontal,
  Flag,
  BadgeCheck,
} from "lucide-react";
import type { ProblemPost } from "@/lib/types";
import { useStore } from "@/lib/store";
import { Avatar, Button, EpistemicBadge } from "./ui";
import { FaceThisButton } from "./face-this-button";
import { cn, timeAgo } from "@/lib/utils";

/**
 * Editorial Problem Story card — human voice first, signature "I face this too." interaction,
 * likes strictly separated from lived-experience confirmations.
 */
export function ProblemCard({ post, flush = false }: { post: ProblemPost; flush?: boolean }) {
  const {
    store,
    currentUser,
    toggleLikePost,
    toggleExperiencePost,
    toggleBookmarkPost,
    updateProfile,
    sharePost,
    reportContent,
    addComment,
    toast,
  } = useStore();
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState("");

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

  const handleOptIn = () => {
    updateProfile({ consentBetaMatching: true, consentInterviews: true });
    toast(
      "Opted in to solution invitations",
      "Builders solving problems you confirm can send consent-based invites. Your email stays private.",
      "success"
    );
  };

  return (
    <article
      className={cn(
        "relative transition-colors",
        flush
          ? "border-b border-[#DDE4DA] bg-white px-5 py-5"
          : "rounded-[20px] border border-[#DDE4DA] bg-white p-5 shadow-[0_1px_2px_rgba(23,33,27,0.03)] hover:border-[#C7DFB1]"
      )}
    >
      {/* Top Meta Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Avatar user={author} size="sm" className="shrink-0" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-1.5 text-[13px]">
              <span className="inline-flex items-center gap-1 truncate font-semibold text-[#17211B]">
                {author?.name ?? "Member"}
                {author?.isVerified && (
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#6F914F]" aria-label="Verified" />
                )}
              </span>
              <span className="text-[#69736B]">· {timeAgo(post.createdAt)}</span>
              {post.location && (
                <span className="hidden text-xs text-[#69736B] sm:inline">· {post.location}</span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <EpistemicBadge kind="community_story" className="px-2 py-0 text-[10px]" />
              <span className="text-[11px] font-medium text-[#4E6B33]">#{post.category}</span>
            </div>
          </div>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            className="rounded-full p-1.5 text-[#69736B] hover:bg-[#EDF0EB] hover:text-[#17211B] cursor-pointer"
            aria-label="More options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          {menuOpen && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
              <div className="absolute right-0 top-8 z-40 w-40 rounded-xl border border-[#DDE4DA] bg-white p-1 shadow-lg">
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

      {/* Editorial Body */}
      <Link href={`/problems/${post.id}`} className="mt-3 block">
        {post.title && !post.description.startsWith(post.title.slice(0, 24)) && (
          <h3 className="font-display text-[1.15rem] font-medium leading-snug text-[#17211B]">
            {post.title}
          </h3>
        )}
        <p className="mt-1.5 whitespace-pre-line text-[14.5px] leading-[1.58] text-[#2B362F]">
          {post.description}
        </p>
      </Link>

      {post.imageUrl && (
        <div className="mt-3 overflow-hidden rounded-2xl border border-[#DDE4DA]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.imageUrl} alt={post.title} className="max-h-[340px] w-full object-cover" />
        </div>
      )}

      {cluster && (
        <div className="mt-3">
          <Link
            href={`/clusters/${cluster.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE6D0] bg-[#F6FAF0] px-3 py-1 text-[11px] font-medium text-[#4E6B33] hover:bg-[#E7F2D4]"
          >
            <Sparkles className="h-3 w-3" /> Part of community: {cluster.title}
          </Link>
        </div>
      )}

      {/* Signature Action Row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#EDF0EB] pt-3.5">
        <FaceThisButton
          confirmed={experienced}
          count={post.experienceCount}
          onToggle={() => toggleExperiencePost(post.id)}
          size="sm"
          showOptInPrompt={Boolean(currentUser.id)}
          optedIn={currentUser.consentBetaMatching}
          onOptIn={handleOptIn}
        />

        <div className="flex items-center gap-1 text-[#69736B]">
          <button
            onClick={() => setShowComments((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs hover:bg-[#EDF0EB] hover:text-[#17211B] cursor-pointer"
            aria-label="Reply"
          >
            <MessageCircle className="h-4 w-4" />
            <span className="tabular-nums">{comments.length}</span>
          </button>

          <button
            onClick={() => toggleLikePost(post.id)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-colors cursor-pointer",
              liked ? "text-[#B64136]" : "hover:bg-[#FCECEB] hover:text-[#B64136]"
            )}
            title="Appreciate story (separate from I face this too.)"
            aria-label="Like"
          >
            <Heart className={cn("h-4 w-4", liked && "fill-current")} />
            <span className="tabular-nums">{post.likesCount}</span>
          </button>

          <button
            onClick={() => toggleBookmarkPost(post.id)}
            className={cn(
              "rounded-full p-1.5 hover:bg-[#EDF0EB] cursor-pointer",
              bookmarked && "text-[#4E6B33]"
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
          className="mt-3 flex gap-2 rounded-xl bg-[#F9EFE0] p-2.5"
        >
          <input
            value={reportReason}
            onChange={(e) => setReportReason(e.target.value)}
            placeholder="Reason for reporting..."
            className="flex-1 rounded-full border border-[#E2CFA3] bg-white px-3 py-1 text-xs outline-none"
            minLength={5}
            required
          />
          <Button type="submit" size="sm" variant="danger">Report</Button>
        </form>
      )}

      {showComments && (
        <div className="mt-3 space-y-2.5 border-t border-[#EDF0EB] pt-3">
          {comments.length === 0 && (
            <p className="text-xs text-[#69736B]">Share your experience or a workaround below.</p>
          )}
          {comments.map((c) => {
            const ca = store.users.find((u) => u.id === c.authorId);
            return (
              <div key={c.id} className="flex items-start gap-2 text-xs">
                <Avatar user={ca} size="xs" />
                <div>
                  <span className="font-semibold text-[#17211B]">{ca?.name ?? "Member"}</span>
                  <span className="ml-1.5 text-[#69736B]">{timeAgo(c.createdAt)}</span>
                  <p className="mt-0.5 text-[#2B362F]">{c.body}</p>
                </div>
              </div>
            );
          })}
          <form onSubmit={handleComment} className="flex gap-2 pt-1">
            <input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add your perspective or workaround..."
              className="flex-1 rounded-full border border-[#DDE4DA] bg-[#F5F6F3] px-3.5 py-1.5 text-xs outline-none focus:border-[#6F914F] focus:bg-white"
            />
            <Button type="submit" size="sm" disabled={!commentText.trim()}>
              <Send className="h-3 w-3" />
            </Button>
          </form>
        </div>
      )}
    </article>
  );
}
