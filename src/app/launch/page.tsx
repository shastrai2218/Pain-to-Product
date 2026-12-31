"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUp, Plus, X, Sparkles, MessageSquare } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { PRODUCT_STAGE_LABELS, cn } from "@/lib/utils";
import type { ProductStage } from "@/lib/types";

export default function BuildAndLaunchPage() {
  const { store, toggleUpvoteProduct, createProduct, sendBetaRequest } = useStore();
  const [stage, setStage] = useState<ProductStage | "all">("all");
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("infrastructure");
  const [productStage, setProductStage] = useState<ProductStage>("prototype");
  const [clusterId, setClusterId] = useState(store.clusters[0]?.id ?? "");

  const filtered = useMemo(
    () =>
      store.products
        .filter((p) => stage === "all" || p.stage === stage)
        .sort((a, b) => b.upvotesCount - a.upvotesCount),
    [store.products, stage]
  );

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !tagline.trim()) return;
    createProduct({
      name,
      tagline,
      description: description || tagline,
      category,
      stage: productStage,
      clusterId: clusterId || undefined,
      betaOpen: true,
    });
    setName("");
    setTagline("");
    setDescription("");
    setModalOpen(false);
  };

  return (
    <AppShell wide>
      <SectionHeader
        title="Build & Launch"
        description="Products born directly from validated problem clusters. Upvote launches, read updates, and apply to beta test."
        badge={<DemoBadge />}
        action={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Publish Product
          </Button>
        }
      />

      {/* Stage Filter */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {(["all", "concept", "prototype", "private_beta", "public_launch"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStage(s)}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
              stage === s
                ? "bg-[#17211B] text-white"
                : "bg-white border border-[#DDE4DA] text-[#68746B]"
            )}
          >
            {s === "all" ? "All Stages" : PRODUCT_STAGE_LABELS[s]}
          </button>
        ))}
      </div>

      {/* Product Feed */}
      <div className="space-y-3.5">
        {filtered.map((product) => {
          const upvoted = store.upvotedProductIds.includes(product.id);
          const owner = store.users.find((u) => u.id === product.ownerId);
          const cluster = product.clusterId
            ? store.clusters.find((c) => c.id === product.clusterId)
            : undefined;
          return (
            <Card key={product.id} className="p-4 sm:p-5">
              <div className="flex items-start gap-4">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white"
                  style={{ backgroundColor: product.logoColor }}
                >
                  {product.logoInitials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[#17211B]">{product.name}</h2>
                    <Badge variant="dark">{PRODUCT_STAGE_LABELS[product.stage]}</Badge>
                    <Badge variant="neutral">{product.category}</Badge>
                    {product.betaOpen && <Badge variant="lime">Recruiting Beta Testers</Badge>}
                  </div>
                  <p className="mt-1 text-sm font-medium text-[#38443C]">{product.tagline}</p>
                  <p className="mt-1 text-xs leading-relaxed text-[#68746B]">{product.description}</p>

                  {cluster && (
                    <Link
                      href={`/clusters/${cluster.id}`}
                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-[#F5F6F3] px-2.5 py-1 text-[11px] font-medium text-[#17211B] hover:bg-[#EAF1E2]"
                    >
                      <Sparkles className="h-3 w-3 text-[#6F914F]" />
                      Linked problem: {cluster.title}
                    </Link>
                  )}

                  {product.updates.length > 0 && (
                    <div className="mt-3 rounded-xl border border-[#EDF0EB] bg-[#F5F6F3]/60 px-3 py-2 text-xs">
                      <span className="font-semibold text-[#17211B]">Latest update:</span>{" "}
                      <span className="text-[#38443C]">{product.updates[0].title}</span>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#68746B]">
                    <span>By {owner?.name ?? "Builder"}</span>
                    {product.betaOpen && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          sendBetaRequest({
                            projectId: product.id,
                            recipientId: product.ownerId,
                            requestType: "beta_test",
                            message: `I'd like to beta test ${product.name} and share structured feedback.`,
                          })
                        }
                      >
                        <MessageSquare className="h-3 w-3" /> Request Beta Access
                      </Button>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => toggleUpvoteProduct(product.id)}
                  className={cn(
                    "flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition-colors cursor-pointer",
                    upvoted
                      ? "border-[#6F914F] bg-[#D9F2A2] text-[#17211B]"
                      : "border-[#DDE4DA] bg-white text-[#17211B] hover:bg-[#F5F6F3]"
                  )}
                >
                  <ArrowUp className="h-4 w-4" />
                  <span className="tabular-nums">{product.upvotesCount}</span>
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Publish Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4">
          <Card className="w-full max-w-lg p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#17211B]">Publish a Product</h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 hover:bg-[#EDF0EB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handlePublish} className="space-y-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product name"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-sm outline-none focus:border-[#6F914F]"
                required
              />
              <input
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Short one-line tagline"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-sm outline-none focus:border-[#6F914F]"
                required
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe what it solves and what feedback you need..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none focus:border-[#6F914F]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs"
                >
                  {store.categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={productStage}
                  onChange={(e) => setProductStage(e.target.value as ProductStage)}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs"
                >
                  <option value="concept">Concept</option>
                  <option value="prototype">Prototype</option>
                  <option value="private_beta">Private Beta</option>
                  <option value="public_launch">Public Launch</option>
                </select>
              </div>
              <select
                value={clusterId}
                onChange={(e) => setClusterId(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs"
              >
                {store.clusters.map((c) => (
                  <option key={c.id} value={c.id}>Link to cluster: {c.title}</option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">Publish</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
