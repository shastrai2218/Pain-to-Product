"use client";

import React, { Suspense, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  Flag,
  Hand,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  Users,
  Eye,
  Reply,
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Avatar, Badge, Button, Card, DemoBadge, EmptyState } from "@/components/ui";
import { useStore } from "@/lib/store";
import { POST_TYPE_LABELS, RELATION_LABELS, cn, timeAgo } from "@/lib/utils";

function renderMentions(text: string) {
  return text.split(/(@[a-zA-Z0-9_]+)/g).map((part, idx) =>
    part.startsWith("@") ? (
      <span key={idx} className="font-semibold text-[#6F914F]">
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export default function ProblemDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F5F6F3]" />}>
      <ProblemDetailContent />
    </Suspense>
  );
}

function ProblemDetailContent() {
  const params = useParams<{ id: string }>();
  const {
    store,
    currentUser,
    toggleLikePost,
    toggleExperiencePost,
    toggleBookmarkPost,
    toggleFollowUser,
    sharePost,
    reportContent,
    addComment,
  } = useStore();

  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("");

  const post = store.posts.find((p) => p.id === params?.id);

  if (!post) {
    return (
      <AppShell>
        <EmptyState
          icon={<MessageCircle className="h-5 w-5" />}
          title="Problem not found"
          description="This problem may have been removed or the link may be incorrect."
          action={
            <Link href="/home">
              <Button size="sm">Back to Home Feed</Button>
            </Link>
          }
        />
      </AppShell>
    );
  }

  const author = store.users.find((u) => u.id === post.authorId);
  const cluster = post.clusterId ? store.clusters.find((c) => c.id === post.clusterId) : undefined;
  const allComments = store.comments.filter((c) => c.postId === post.id);
  const rootComments = allComments.filter((c) => !c.parentId);
  const repliesFor = (parentId: string) => allComments.filter((c) => c.parentId === parentId);

  const liked = store.likedPostIds.includes(post.id);
  const experienced = store.experiencedPostIds.includes(post.id);
  const bookmarked = store.bookmarkedPostIds.includes(post.id);
  const isFollowingAuthor = author ? store.followedUserIds.includes(author.id) : false;

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    addComment(post.id, commentText);
    setCommentText("");
  };

  const handleReply = (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    addComment(post.id, replyText, parentId);
    setReplyText("");
    setReplyTo(null);
  };

  return (
    <AppShell>
      <div className="mb-3">
        <Link
          href="/home"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68746B] hover:text-[#17211B]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Feed
        </Link>
      </div>

      <Card className="p-5 sm:p-6">
        {/* Author Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Avatar user={author} size="md" />
            <div>
              <div className="flex flex-wrap items-center gap-1.5 text-sm">
                <span className="font-semibold text-[#17211B]">{author?.name ?? "Member"}</span>
                <span className="text-xs text-[#68746B]">@{author?.username}</span>
                {post.isDemo && <DemoBadge />}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#68746B]">
                <span>Published {timeAgo(post.createdAt)}</span>
                {post.location && (
                  <span className="inline-flex items-center gap-1">
                    · <MapPin className="h-3 w-3" /> {post.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  · <Eye className="h-3 w-3" /> {post.visibility ?? "public"}
                </span>
              </div>
            </div>
          </div>

          {author && author.id !== currentUser.id && (
            <Button
              size="sm"
              variant={isFollowingAuthor ? "lime" : "outline"}
              onClick={() => toggleFollowUser(author.id)}
            >
              {isFollowingAuthor ? "Following" : "Follow"}
            </Button>
          )}
        </div>

        {/* Original Problem Body */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          <Badge variant="accent">{post.category}</Badge>
          {post.postType !== "problem" && (
            <Badge variant="dark">{POST_TYPE_LABELS[post.postType]}</Badge>
          )}
          <Badge variant="outline">{post.status}</Badge>
        </div>

        <h1 className="mt-3 text-xl font-semibold tracking-tight text-[#17211B] sm:text-2xl">
          {post.title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#2E3A32]">
          {renderMentions(post.description)}
        </p>

        {post.imageUrl && (
          <div className="mt-4 overflow-hidden rounded-xl border border-[#DDE4DA]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.imageUrl} alt={post.title} className="max-h-[360px] w-full object-cover" />
          </div>
        )}

        {post.attachments && post.attachments.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {post.attachments.map((att, i) => (
              <Badge key={i} variant="neutral">📎 {att.name}</Badge>
            ))}
          </div>
        )}

        {post.affectedAudience && (
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#68746B]">
            <Users className="h-3.5 w-3.5 text-[#6F914F]" />
            <span>Affected audience: {post.affectedAudience}</span>
          </div>
        )}

        {/* Linked Cluster */}
        {cluster && (
          <Link
            href={`/clusters/${cluster.id}`}
            className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#C7DFB1] bg-[#F4F9EB] px-4 py-3 text-xs transition-colors hover:border-[#6F914F]"
          >
            <div className="flex items-center gap-2 font-medium text-[#17211B]">
              <Sparkles className="h-4 w-4 text-[#6F914F]" />
              <span>Related cluster: <strong>{cluster.title}</strong></span>
            </div>
            {post.relationType && (
              <Badge variant="lime">{RELATION_LABELS[post.relationType]}</Badge>
            )}
          </Link>
        )}

        {/* Separated Signal Bar: Experience Confirmations vs Likes */}
        <div className="mt-5 grid grid-cols-2 gap-2.5 rounded-xl bg-[#F5F6F3] p-3 text-center sm:grid-cols-4">
          <div>
            <div className="text-lg font-semibold tabular-nums text-[#17211B]">{post.experienceCount}</div>
            <div className="text-[10.5px] text-[#68746B]">Experience Confirmations</div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums text-[#17211B]">{post.likesCount}</div>
            <div className="text-[10.5px] text-[#68746B]">Likes (Separate)</div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums text-[#17211B]">{allComments.length}</div>
            <div className="text-[10.5px] text-[#68746B]">Comments & Replies</div>
          </div>
          <div>
            <div className="text-lg font-semibold tabular-nums text-[#17211B]">{post.sharesCount}</div>
            <div className="text-[10.5px] text-[#68746B]">Shares</div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              size="sm"
              variant={experienced ? "lime" : "outline"}
              onClick={() => toggleExperiencePost(post.id)}
            >
              <Hand className="h-3.5 w-3.5" />
              {experienced ? "Confirmed experiencing this" : "I experience this too"}
            </Button>
            <Button
              size="sm"
              variant={liked ? "danger" : "outline"}
              onClick={() => toggleLikePost(post.id)}
            >
              <Heart className={cn("h-3.5 w-3.5", liked && "fill-current")} />
              Like ({post.likesCount})
            </Button>
          </div>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => toggleBookmarkPost(post.id)}>
              <Bookmark className={cn("h-3.5 w-3.5", bookmarked && "fill-current text-[#6F914F]")} />
              {bookmarked ? "Saved" : "Save"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => sharePost(post.id)}>
              <Share2 className="h-3.5 w-3.5" /> Share
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setReportOpen((v) => !v)}>
              <Flag className="h-3.5 w-3.5" /> Report
            </Button>
          </div>
        </div>

        {reportOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              reportContent("post", post.id, reportReason);
              setReportReason("");
              setReportOpen(false);
            }}
            className="mt-3 flex flex-wrap gap-2 rounded-xl border border-[#EBD6AE] bg-[#FDF8EE] p-3"
          >
            <input
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Reason for reporting this problem (spam, misleading, harassment)..."
              className="flex-1 rounded-lg border border-[#E2CFA3] bg-white px-3 py-1.5 text-xs outline-none"
              required
              minLength={5}
            />
            <Button type="submit" size="sm" variant="danger">Submit Report</Button>
          </form>
        )}
      </Card>

      {/* Discussion Section (Comments & Nested Replies) */}
      <Card className="mt-4 p-5">
        <h2 className="mb-3 text-sm font-semibold text-[#17211B]">
          Community Discussion ({allComments.length})
        </h2>

        <form onSubmit={handleComment} className="mb-5 flex gap-2">
          <input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Share context, workarounds, or @mention a contributor..."
            className="flex-1 rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-xs outline-none focus:border-[#6F914F] focus:bg-white"
          />
          <Button type="submit" size="sm" disabled={!commentText.trim()}>
            <Send className="h-3 w-3" /> Post
          </Button>
        </form>

        <div className="space-y-3">
          {rootComments.length === 0 ? (
            <p className="text-xs text-[#68746B]">No comments yet. Start the discussion above.</p>
          ) : (
            rootComments.map((c) => {
              const ca = store.users.find((u) => u.id === c.authorId);
              const children = repliesFor(c.id);
              return (
                <div key={c.id} className="space-y-2">
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#F5F6F3] p-3">
                    <Avatar user={ca} size="xs" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <span className="font-semibold text-[#17211B]">{ca?.name}</span>
                        <span className="text-[#68746B]">@{ca?.username}</span>
                        <span className="text-[#68746B]">· {timeAgo(c.createdAt)}</span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#2E3A32]">
                        {renderMentions(c.body)}
                      </p>
                      <button
                        onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#68746B] hover:text-[#17211B] cursor-pointer"
                      >
                        <Reply className="h-3 w-3" /> Reply
                      </button>
                    </div>
                  </div>

                  {/* Nested Replies */}
                  {children.length > 0 && (
                    <div className="ml-7 space-y-2 border-l-2 border-[#DDE4DA] pl-3">
                      {children.map((r) => {
                        const ra = store.users.find((u) => u.id === r.authorId);
                        return (
                          <div key={r.id} className="flex items-start gap-2 rounded-xl border border-[#EDF0EB] bg-white p-2.5">
                            <Avatar user={ra} size="xs" />
                            <div>
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span className="font-semibold text-[#17211B]">{ra?.name}</span>
                                <span className="text-[#68746B]">· {timeAgo(r.createdAt)}</span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#2E3A32]">{renderMentions(r.body)}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {replyTo === c.id && (
                    <form onSubmit={(e) => handleReply(e, c.id)} className="ml-7 flex gap-2">
                      <input
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Reply to @${ca?.username ?? "member"}...`}
                        className="flex-1 rounded-xl border border-[#DDE4DA] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#6F914F]"
                        autoFocus
                      />
                      <Button type="submit" size="sm">Reply</Button>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      </Card>
    </AppShell>
  );
}
