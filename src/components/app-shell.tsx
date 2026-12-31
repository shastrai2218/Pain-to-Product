"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Compass,
  Flame,
  Lightbulb,
  Rocket,
  MessageCircle,
  Bell,
  User,
  MoreHorizontal,
  BrainCircuit,
  Globe,
  FlaskConical,
  Briefcase,
  Bookmark,
  Building2,
  ShieldCheck,
  Search,
  Feather,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "./logo";
import { Avatar } from "./ui";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ProblemComposerModal } from "./problem-composer";

const SOCIAL_NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "Problems", icon: Compass },
  { href: "/trending", label: "Trending", icon: Flame },
  { href: "/opportunities", label: "Startup Ideas", icon: Lightbulb },
  { href: "/notifications", label: "Alerts", icon: Bell },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/profile", label: "Profile", icon: User },
];

const MORE_NAV = [
  { href: "/intelligence", label: "AI Problem Clusters", icon: BrainCircuit },
  { href: "/intelligence/external", label: "Live External Signals", icon: Globe },
  { href: "/validation", label: "Validation Lab", icon: FlaskConical },
  { href: "/workspace", label: "Founder Workspace", icon: Briefcase },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/launch", label: "Early Prototypes", icon: Rocket },
  { href: "/organisations", label: "Organisations", icon: Building2 },
  { href: "/admin", label: "Moderation & Admin", icon: ShieldCheck },
];

const MOBILE_NAV = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/notifications", label: "Alerts", icon: Bell },
  { href: "/opportunities", label: "Ideas", icon: Lightbulb },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({
  children,
  rightPanel,
  wide = false,
  flushFeed = false,
}: {
  children: React.ReactNode;
  rightPanel?: React.ReactNode;
  wide?: boolean;
  flushFeed?: boolean;
}) {
  const pathname = usePathname();
  const { store, currentUser, logout } = useStore();
  const [composerOpen, setComposerOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  const unreadNotifications = useMemo(
    () => store.notifications.filter((n) => !n.isRead).length,
    [store.notifications]
  );

  const topClusters = useMemo(
    () =>
      [...store.clusters]
        .sort((a, b) => b.memberships.length - a.memberships.length)
        .slice(0, 4),
    [store.clusters]
  );

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(href + "/"));

  const moreActive = MORE_NAV.some((item) => isActive(item.href));

  return (
    <div className="min-h-screen bg-[#F5F6F3] text-[#17211B]">
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-40 flex h-13 items-center justify-between border-b border-[#E3E8DF] bg-white/95 px-4 backdrop-blur lg:hidden">
        <Link href="/home" aria-label="Pain-to-Product Home">
          <BrandLogo size={24} />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            href="/intelligence/external"
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#EDF0EB] px-2.5 text-[11px] font-medium text-[#17211B]"
          >
            <Globe className="h-3.5 w-3.5 text-[#6F914F]" /> Live
          </Link>
          <button
            onClick={() => setComposerOpen(true)}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#17211B] px-3 text-xs font-semibold text-white"
            aria-label="New post"
          >
            <Feather className="h-3.5 w-3.5 text-[#D9F2A2]" /> Post
          </button>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1260px] justify-center gap-0 px-0 pb-20 sm:px-3 lg:gap-6 lg:px-5 lg:pb-8">
        {/* Clean X/Threads-style Left Rail */}
        <aside className="sticky top-0 hidden h-screen w-[225px] shrink-0 flex-col justify-between py-4 pr-2 lg:flex">
          <div className="space-y-3">
            <div className="px-3 pb-1">
              <Link href="/home">
                <BrandLogo size={28} />
              </Link>
            </div>

            <nav className="space-y-0.5" aria-label="Primary navigation">
              {SOCIAL_NAV.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between rounded-full px-3.5 py-2.5 text-[15px] transition-colors",
                      active
                        ? "font-semibold text-[#17211B] bg-white shadow-[0_1px_2px_rgba(23,33,27,0.04)]"
                        : "font-medium text-[#4E5A51] hover:bg-[#E9EDE6] hover:text-[#17211B]"
                    )}
                  >
                    <span className="flex items-center gap-3.5">
                      <Icon className={cn("h-[20px] w-[20px]", active && "text-[#6F914F] stroke-[2.3]")} />
                      {item.label}
                    </span>
                    {item.href === "/notifications" && unreadNotifications > 0 && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#6F914F] px-1.5 text-[10px] font-bold text-white tabular-nums">
                        {unreadNotifications}
                      </span>
                    )}
                  </Link>
                );
              })}

              {/* Single clean "More" menu for power/builder tools */}
              <div className="relative">
                <button
                  onClick={() => setMoreOpen((v) => !v)}
                  className={cn(
                    "flex w-full items-center gap-3.5 rounded-full px-3.5 py-2.5 text-[15px] transition-colors cursor-pointer",
                    moreActive || moreOpen
                      ? "font-semibold text-[#17211B] bg-white"
                      : "font-medium text-[#4E5A51] hover:bg-[#E9EDE6] hover:text-[#17211B]"
                  )}
                >
                  <MoreHorizontal className="h-[20px] w-[20px]" />
                  <span>More</span>
                </button>

                {moreOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setMoreOpen(false)} />
                    <div className="absolute bottom-12 left-0 z-50 w-56 rounded-2xl border border-[#DDE4DA] bg-white p-1.5 shadow-xl">
                      {MORE_NAV.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMoreOpen(false)}
                            className={cn(
                              "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors",
                              isActive(item.href)
                                ? "bg-[#F4F9EB] text-[#17211B]"
                                : "text-[#4E5A51] hover:bg-[#F5F6F3] hover:text-[#17211B]"
                            )}
                          >
                            <Icon className="h-4 w-4 text-[#6F914F]" />
                            {item.label}
                          </Link>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </nav>

            <button
              onClick={() => setComposerOpen(true)}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-[#17211B] px-5 py-3 text-[14.5px] font-semibold text-white shadow-sm transition-transform hover:bg-[#26352C] active:scale-[0.99] cursor-pointer"
            >
              <Feather className="h-4 w-4 text-[#D9F2A2]" />
              Post
            </button>
          </div>

          <div className="flex items-center gap-2.5 rounded-full p-2 transition-colors hover:bg-[#E9EDE6]">
            <Link href={currentUser.id ? "/profile" : "/auth"} className="flex min-w-0 flex-1 items-center gap-2.5">
              <Avatar user={currentUser} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold text-[#17211B]">
                  {currentUser.name}
                </div>
                <div className="truncate text-[11px] text-[#68746B]">
                  {currentUser.id ? `@${currentUser.username}` : "Sign in"}
                </div>
              </div>
            </Link>
            {currentUser.id && (
              <button
                onClick={logout}
                className="rounded-full p-1.5 text-[#68746B] hover:bg-white hover:text-[#17211B] cursor-pointer"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </aside>

        {/* Main Center Feed / Content Column */}
        <main
          className={cn(
            "min-w-0 flex-1",
            wide ? "max-w-[980px] py-5" : flushFeed ? "max-w-[640px] border-x border-[#E3E8DF] bg-white min-h-screen" : "max-w-[680px] px-3 py-5 sm:px-0"
          )}
        >
          {children}
        </main>

        {/* Calm Right Column (Search + Trending Topics) */}
        {!wide && (
          <aside className="sticky top-0 hidden h-screen w-[290px] shrink-0 space-y-4 overflow-y-auto py-4 pl-1 xl:block">
            {rightPanel ?? (
              <>
                <Link
                  href="/explore"
                  className="flex items-center gap-2.5 rounded-full border border-[#DDE4DA] bg-white px-4 py-2.5 text-[13px] text-[#68746B] transition-colors hover:border-[#6F914F]/60"
                >
                  <Search className="h-4 w-4" />
                  <span>Search problems...</span>
                </Link>

                <div className="rounded-2xl border border-[#DDE4DA] bg-white p-4">
                  <h2 className="mb-3 text-[14px] font-bold text-[#17211B]">
                    What&apos;s buzzing
                  </h2>
                  {topClusters.length === 0 ? (
                    <div className="space-y-3">
                      <p className="text-xs leading-relaxed text-[#68746B]">
                        People post real problems. We turn them into well-defined problem statements &amp; startup ideas — and connect founders with their first consenting customers.
                      </p>
                      <Link
                        href="/explore"
                        className="flex items-center justify-between rounded-xl bg-[#F4F9EB] px-3 py-2.5 text-xs font-semibold text-[#17211B] hover:bg-[#E7F2D4]"
                      >
                        <span className="flex items-center gap-2">
                          <Compass className="h-4 w-4 text-[#6F914F]" /> Browse Problem Statements
                        </span>
                        <span className="text-[#4A6830]">→</span>
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {topClusters.map((cluster) => (
                        <Link
                          key={cluster.id}
                          href={`/clusters/${cluster.id}`}
                          className="block rounded-xl p-1.5 transition-colors hover:bg-[#F5F6F3]"
                        >
                          <div className="text-[11px] font-medium text-[#68746B]">
                            {cluster.category} · {cluster.memberships.length} posts
                          </div>
                          <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold text-[#17211B]">
                            {cluster.title}
                          </p>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-2xl border border-[#DDE4DA] bg-white p-4">
                  <h2 className="mb-2.5 text-[14px] font-bold text-[#17211B]">
                    Explore topics
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {store.categories.slice(0, 8).map((cat) => (
                      <Link
                        key={cat.slug}
                        href={`/explore?category=${cat.slug}`}
                        className="rounded-full bg-[#F5F6F3] px-3 py-1 text-xs font-medium text-[#38443C] transition-colors hover:bg-[#D9F2A2] hover:text-[#17211B]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 px-2 text-[11px] text-[#68746B]">
                  <Link href="/legal#terms" className="hover:underline">Terms</Link>
                  <Link href="/legal#privacy" className="hover:underline">Privacy</Link>
                  <Link href="/intelligence" className="hover:underline">AI Clusters</Link>
                  <Link href="/validation" className="hover:underline">Validation</Link>
                </div>
              </>
            )}
          </aside>
        )}
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 flex h-15 items-center justify-around border-t border-[#E3E8DF] bg-white/95 px-2 backdrop-blur lg:hidden"
        aria-label="Mobile navigation"
      >
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium",
                active ? "text-[#17211B]" : "text-[#68746B]"
              )}
            >
              <Icon className={cn("h-5 w-5", active && "text-[#6F914F] stroke-[2.3]")} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <ProblemComposerModal open={composerOpen} onClose={() => setComposerOpen(false)} />
    </div>
  );
}
