"use client";

import React, { useMemo, useState } from "react";
import { Sparkles, X, CheckCircle2, Link2, MapPin, Tag, Image as ImageIcon } from "lucide-react";
import { useStore } from "@/lib/store";
import { matchProblemSubmission } from "@/lib/ai-engine";
import { Avatar, Badge, Button } from "./ui";
import { RELATION_LABELS } from "@/lib/utils";

export function ProblemComposerModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-[#17211B]/40 p-4 pt-16 backdrop-blur-[2px]">
      <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#DDE4DA] bg-white p-4 shadow-2xl">
        <div className="mb-2 flex items-center justify-between">
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-[#68746B] hover:bg-[#EDF0EB] cursor-pointer"
            aria-label="Close composer"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="text-xs font-semibold text-[#68746B]">New post</span>
          <div className="w-7" />
        </div>
        <ProblemComposerForm onPublished={onClose} />
      </div>
    </div>
  );
}

/**
 * Effortless X/Threads-style composer:
 * Start typing immediately. Optional category, location, and image live behind clean icon toggles.
 */
export function ProblemComposerForm({
  onPublished,
  compact = false,
}: {
  onPublished?: () => void;
  compact?: boolean;
}) {
  const { store, currentUser, createPost } = useStore();
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("infrastructure");
  const [location, setLocation] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [selectedClusterId, setSelectedClusterId] = useState<string | undefined>(undefined);
  const [openTool, setOpenTool] = useState<"none" | "category" | "location" | "image">("none");

  // Auto-derive concise title from first sentence / line so user never fills two boxes
  const derivedTitle = useMemo(() => {
    const clean = body.trim().split(/\n+/)[0] ?? "";
    const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
    return firstSentence.slice(0, 110).trim();
  }, [body]);

  const matchResult = useMemo(() => {
    if (body.trim().length < 18) return null;
    return matchProblemSubmission(derivedTitle, body, store.posts, store.clusters, 2);
  }, [derivedTitle, body, store.posts, store.clusters]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (body.trim().length < 5) return;
    createPost({
      postType: "problem",
      title: derivedTitle.length >= 3 ? derivedTitle : body.trim().slice(0, 80),
      description: body.trim(),
      category,
      location: location.trim() || undefined,
      visibility: "public",
      imageUrl: imageUrl.trim() || undefined,
      tags: [category, ...(location ? [location.split(",")[0].toLowerCase().trim()] : [])],
      joinClusterId: selectedClusterId,
    });
    setBody("");
    setLocation("");
    setImageUrl("");
    setSelectedClusterId(undefined);
    setOpenTool("none");
    onPublished?.();
  };

  const activeCategoryName =
    store.categories.find((c) => c.slug === category)?.name ?? category;

  return (
    <form onSubmit={handleSubmit} className="flex items-start gap-3">
      <Avatar user={currentUser} size="md" className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={compact ? 2 : 3}
          placeholder="What problem is bugging you today?"
          className="w-full resize-none bg-transparent pt-1.5 text-[16px] leading-snug text-[#17211B] outline-none placeholder:text-[#869289]"
          required
        />

        {/* Selected subtle pills */}
        {(location || imageUrl || openTool === "none") && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOpenTool(openTool === "category" ? "none" : "category")}
              className="rounded-full bg-[#F4F9EB] px-2.5 py-0.5 text-[11px] font-medium text-[#4A6830] hover:bg-[#E6F1D1] cursor-pointer"
            >
              {activeCategoryName}
            </button>
            {location && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F6F3] px-2.5 py-0.5 text-[11px] text-[#4E5A51]">
                <MapPin className="h-3 w-3" /> {location}
              </span>
            )}
          </div>
        )}

        {/* Lightweight optional tool drawers */}
        {openTool === "category" && (
          <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-xl bg-[#F5F6F3] p-2.5">
            {store.categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => {
                  setCategory(c.slug);
                  setOpenTool("none");
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                  category === c.slug ? "bg-[#17211B] text-white" : "bg-white text-[#4E5A51] hover:bg-[#D9F2A2]"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}

        {openTool === "location" && (
          <div className="mt-2">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="City or area (e.g., Pune, India)"
              className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3 py-1.5 text-xs outline-none focus:border-[#6F914F] focus:bg-white"
              autoFocus
            />
          </div>
        )}

        {openTool === "image" && (
          <div className="mt-2">
            <input
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="Paste image URL (https://...)"
              className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3 py-1.5 text-xs outline-none focus:border-[#6F914F] focus:bg-white"
              autoFocus
            />
          </div>
        )}

        {/* Subtle inline AI Match suggestion (only appears when relevant match exists) */}
        {matchResult && matchResult.suggestedClusters.length > 0 && (
          <div className="mt-2.5 rounded-xl border border-[#D4E4C4] bg-[#F8FBF3] px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
              <span className="flex items-center gap-1.5 font-medium text-[#17211B]">
                <Sparkles className="h-3.5 w-3.5 text-[#6F914F]" />
                Related: {matchResult.suggestedClusters[0].title}
                <Badge variant="lime">
                  {RELATION_LABELS[matchResult.suggestedClusters[0].relationType]}
                </Badge>
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedClusterId(
                    selectedClusterId === matchResult.suggestedClusters[0].clusterId
                      ? undefined
                      : matchResult.suggestedClusters[0].clusterId
                  )
                }
                className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#4A6830] border border-[#DDE4DA] hover:bg-[#D9F2A2] cursor-pointer"
              >
                {selectedClusterId ? (
                  <>
                    <CheckCircle2 className="h-3 w-3" /> Linked
                  </>
                ) : (
                  <>
                    <Link2 className="h-3 w-3" /> Link
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Clean Action Bar */}
        <div className="mt-3 flex items-center justify-between border-t border-[#EDF0EB] pt-2.5">
          <div className="flex items-center gap-1 text-[#6F914F]">
            <button
              type="button"
              onClick={() => setOpenTool(openTool === "category" ? "none" : "category")}
              className="rounded-full p-2 hover:bg-[#F4F9EB] cursor-pointer"
              title="Choose topic"
              aria-label="Choose topic"
            >
              <Tag className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpenTool(openTool === "location" ? "none" : "location")}
              className="rounded-full p-2 hover:bg-[#F4F9EB] cursor-pointer"
              title="Add location"
              aria-label="Add location"
            >
              <MapPin className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setOpenTool(openTool === "image" ? "none" : "image")}
              className="rounded-full p-2 hover:bg-[#F4F9EB] cursor-pointer"
              title="Add image URL"
              aria-label="Add image URL"
            >
              <ImageIcon className="h-4 w-4" />
            </button>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={body.trim().length < 5}
            className="rounded-full px-5 py-1.5 text-[13px] font-semibold"
          >
            Post
          </Button>
        </div>
      </div>
    </form>
  );
}
