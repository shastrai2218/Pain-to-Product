"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Search, LayoutGrid, List, Sparkles, MapPin, Hand, ArrowRight } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, EmptyState, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { semanticSearch } from "@/lib/ai-engine";
import { cn } from "@/lib/utils";

const EXAMPLE_QUERIES = [
  "What are the major problems faced by farmers in Maharashtra?",
  "Sewage and open drains near schools",
  "Rental deposit disputes in Bengaluru",
  "Small business GST and udhaar tracking",
];

export default function ExplorePage() {
  const { store } = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"relevant" | "experienced" | "recent" | "discussed">("relevant");
  const [visiblePosts, setVisiblePosts] = useState(12);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const locations = useMemo(() => {
    const states = new Set<string>();
    store.posts.forEach((p) => {
      if (p.location) {
        const parts = p.location.split(",");
        states.add((parts[parts.length - 1] ?? p.location).trim());
      }
    });
    return Array.from(states).sort();
  }, [store.posts]);

  const searchResults = useMemo(() => {
    const basePosts = store.posts.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (locationFilter !== "all" && !(p.location ?? "").includes(locationFilter)) return false;
      return true;
    });
    const baseClusters = store.clusters.filter((c) => category === "all" || c.category === category);
    const res = !query.trim()
      ? { posts: basePosts, clusters: baseClusters, scores: {} as Record<string, number> }
      : semanticSearch(query, basePosts, baseClusters);
    const sortedPosts = [...res.posts];
    if (sortBy === "experienced") {
      sortedPosts.sort((a, b) => b.experienceCount - a.experienceCount);
    } else if (sortBy === "recent") {
      sortedPosts.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "discussed") {
      sortedPosts.sort((a, b) => b.commentsCount - a.commentsCount);
    }
    return { ...res, posts: sortedPosts };
  }, [store.posts, store.clusters, query, category, locationFilter, sortBy]);

  return (
    <AppShell wide>
      <SectionHeader
        title="Explore Problems"
        description="Search semantically in natural language or browse emerging problem clusters across industries."
        badge={<DemoBadge />}
        action={
          <div className="inline-flex rounded-xl border border-[#DDE4DA] bg-white p-1">
            <button
              onClick={() => setViewMode("grid")}
              className={cn(
                "rounded-lg p-1.5 cursor-pointer",
                viewMode === "grid" ? "bg-[#17211B] text-white" : "text-[#68746B]"
              )}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "rounded-lg p-1.5 cursor-pointer",
                viewMode === "list" ? "bg-[#17211B] text-white" : "text-[#68746B]"
              )}
              aria-label="List view"
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        }
      />

      {/* Natural Language Search */}
      <Card className="mb-5 p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#68746B]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Try: What are the major problems faced by farmers in Maharashtra?"
            className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 py-2.5 pl-10 pr-24 text-sm text-[#17211B] outline-none focus:border-[#6F914F] focus:bg-white"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#68746B] hover:text-[#17211B] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6F914F]">
            <Sparkles className="h-3 w-3" /> Try asking:
          </span>
          {EXAMPLE_QUERIES.map((q) => (
            <button
              key={q}
              onClick={() => setQuery(q)}
              className="rounded-full border border-[#DDE4DA] bg-[#F5F6F3] px-2.5 py-0.5 text-[11px] text-[#38443C] hover:border-[#6F914F] cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      </Card>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
              category === "all" ? "bg-[#17211B] text-white" : "bg-white border border-[#DDE4DA] text-[#68746B]"
            )}
          >
            All Categories
          </button>
          {store.categories.map((cat) => (
            <button
              key={cat.slug}
              onClick={() => setCategory(cat.slug)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium cursor-pointer",
                category === cat.slug
                  ? "bg-[#17211B] text-white"
                  : "bg-white border border-[#DDE4DA] text-[#68746B] hover:text-[#17211B]"
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-1.5 text-xs text-[#17211B] outline-none"
            aria-label="Filter by state or location"
          >
            <option value="all">All Locations</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-[#DDE4DA] bg-white px-3 py-1.5 text-xs text-[#17211B] outline-none"
            aria-label="Sort results"
          >
            <option value="relevant">Sort: Relevant</option>
            <option value="experienced">Most Experienced</option>
            <option value="recent">Most Recent</option>
            <option value="discussed">Most Discussed</option>
          </select>
        </div>
      </div>

      {/* Matching Clusters */}
      {searchResults.clusters.length > 0 && (
        <section className="mb-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#17211B]">
              Problem Clusters ({searchResults.clusters.length})
            </h2>
            <Link href="/intelligence" className="text-xs font-medium text-[#6F914F] hover:underline">
              View all intelligence →
            </Link>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {searchResults.clusters.map((cluster) => {
              const score = searchResults.scores[cluster.id];
              return (
                <Link key={cluster.id} href={`/clusters/${cluster.id}`}>
                  <Card className="flex h-full flex-col justify-between p-4 transition-all hover:border-[#6F914F]/70 hover:shadow-sm">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="accent">{cluster.category}</Badge>
                        {score !== undefined ? (
                          <Badge variant="lime">{Math.round(score * 100)}% match</Badge>
                        ) : (
                          <Badge variant="neutral">{cluster.memberships.length} reports</Badge>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-sm font-semibold leading-snug text-[#17211B]">
                        {cluster.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#68746B]">
                        {cluster.statement}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EDF0EB] pt-2.5 text-[11px] text-[#68746B]">
                      <span>{cluster.subproblems.length} subproblems</span>
                      <span className="inline-flex items-center gap-0.5 font-medium text-[#6F914F]">
                        Inspect <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Matching Individual Submissions */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-[#17211B]">
          Original Problem Reports ({searchResults.posts.length})
        </h2>
        {searchResults.posts.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No matching problems found"
            description="Try a broader phrase or reset your category and location filters."
          />
        ) : (
          <>
          <div
            className={cn(
              viewMode === "grid" ? "grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3" : "space-y-3"
            )}
          >
            {searchResults.posts.slice(0, visiblePosts).map((post) => {
              const score = searchResults.scores[post.id];
              return (
                <Link key={post.id} href={`/problems/${post.id}`} className="block">
                  <Card className="flex h-full flex-col justify-between p-4 transition-colors hover:border-[#6F914F]/60">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <Badge variant="neutral">{post.category}</Badge>
                        {score !== undefined && (
                          <Badge variant="lime">{Math.round(score * 100)}% relevant</Badge>
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-semibold leading-snug text-[#17211B]">
                        {post.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-[#68746B]">
                        {post.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#EDF0EB] pt-2.5 text-[11px] text-[#68746B]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {post.location ?? "Unspecified"}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 font-medium text-[#17211B]">
                        <Hand className="h-3 w-3 text-[#6F914F]" /> {post.experienceCount}
                      </span>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
          {searchResults.posts.length > visiblePosts && (
            <div className="mt-5 flex justify-center">
              <Button variant="outline" size="sm" onClick={() => setVisiblePosts((n) => n + 12)}>
                Load more ({searchResults.posts.length - visiblePosts} remaining)
              </Button>
            </div>
          )}
          </>
        )}
      </section>
    </AppShell>
  );
}
