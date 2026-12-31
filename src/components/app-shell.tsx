"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MotionConfig } from "framer-motion";
import {
  Sparkles,
  Sun,
  Users,
  Compass,
  Lightbulb,
  Rocket,
  Handshake,
  MessageCircle,
  Bookmark,
  User,
  MoreHorizontal,
  Bell,
  BrainCircuit,
  Globe,
  Flame,
  FlaskConical,
  Briefcase,
  Building2,
  ShieldCheck,
  Search,
  Feather,
  LogOut,
  Network,
  ArrowRight,
} from "lucide-react";
import { BrandLogo } from "./logo";
import { Avatar } from "./ui";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { ProblemComposerModal } from "./problem-composer";

const PRIMARY_NAV = [
  { href: "/home", label: "Discover", icon: Sparkles },
  { href: "/problem-of-the-day", label: "Problem of the Day", icon: Sun },
  { href: "/communities", label: "Communities", icon: Users },
  { href: "/explore", label: "Explore Problems", icon: Compass },
  { href: "/opportunities", label: "Startup Opportunities", icon: Lightbulb },
  { href: "/launch", label: "Build & Launch", icon: Rocket },
  { href: "/first-customers", label: "Get First Customers", icon: Handshake },
  { href: "/messages", label: "Messages", icon: MessageCircle },
  { href: "/saved", label: "Saved", icon: Bookmark },
  { href: "/profile", label: "Profile", icon: User },
];

const TOOLS_NAV = [
  { href: "/explorer", label: "Visual Problem Explorer", icon: Network },
  { href: "/notifications", label: "Updates & Weekly Digest", icon: Bell },
  { href: "/intelligence", label: "AI Clustering Lab", icon: BrainCircuit },
  { href: "/intelligence/external", label: "Live External Signals", icon: Globe },
  { href: "/trending", label: "Trending Over Time", icon: Flame },
  { href: "/validation", label: "Validation Lab", icon: FlaskConical },
  { href: "/workspace", label: "Founder Workspace", icon: Briefcase },
  { href: "/organisations", label: "Organisations", icon: Building2 },
  { href: "/admin", label: "Moderation & Admin", icon: ShieldCheck },
];

const MOBILE_NAV = [
  { href: "/home", label: "Discover", icon: Sparkles },
  { href: "/problem-of-the-day", label: "Daily", icon: Sun },
  { href: "/explore", label: "Explore", icon: Compass },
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
  const [toolsOpen, setToolsOpen] = useState(false);

  const unreadNotifications = useMemo(
    () => store.notifications.filter((n) => !n.isRead).length,
    [store.notifications]
  );

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(href + "/"));

  const toolsActive = TOOLS_NAV.some((item) => isActive(item.href));

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F5F6F3] text-[#17211B]">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-[#DDE4DA] bg-[#F5F6F3]/95 px-4 backdrop-blur lg:hidden">
          <Link href="/home" aria-label="Pain-to-Product Discover">
            <BrandLogo size={24} />
          </Link>
          <div className="flex items-center gap-1.5">
            <Link
              href="/communities"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DDE4DA] bg-white text-[#17211B]"
              aria-label="Communities"
              title="Communities"
            >
              <Users className="h-3.5 w-3.5 text-[#6F914F]" />
            </Link>
            <Link
              href="/first-customers"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DDE4DA] bg-white text-[#17211B]"
              aria-label="Get First Customers"
              title="Get First Customers"
            >
              <Handshake className="h-3.5 w-3.5 text-[#6F914F]" />
            </Link>
            <Link
              href="/notifications"
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#DDE4DA] bg-white text-[#17211B]"
              aria-label="Notifications"
              title="Notifications"
            >
              <Bell className="h-3.5 w-3.5" />
              {unreadNotifications > 0 && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#6F914F] ring-2 ring-[#F5F6F3]" />
              )}
            </Link>
            <button
              onClick={() => setComposerOpen(true)}
              className="inline-flex h-8 items-center gap-1 rounded-full bg-[#17211B] px-3 text-xs font-semibold text-white cursor-pointer"
              aria-label="Share a problem"
            >
              <Feather className="h-3.5 w-3.5 text-[#D9F2A2]" /> Share
            </button>
          </div>
        </header>

        <div className="mx-auto flex max-w-[1320px] justify-center gap-0 px-0 pb-20 sm:px-3 lg:gap-7 lg:px-5 lg:pb-10">
          {/* Editorial Discovery Left Rail */}
          <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col justify-between py-4 pr-1 lg:flex">
            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
              <div className="mb-3 flex items-center justify-between px-3">
                <Link href="/home">
                  <BrandLogo size={28} />
                </Link>
                <Link
                  href="/notifications"
                  className="relative rounded-full p-1.5 text-[#69736B] transition-colors hover:bg-[#EDF0EB] hover:text-[#17211B]"
                  title="Updates & Weekly Digest"
                  aria-label="Updates & Weekly Digest"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-[#6F914F]" />
                  )}
                </Link>
              </div>

              <nav className="space-y-0.5" aria-label="Primary navigation">
                {PRIMARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  const isFirstCustomers = item.href === "/first-customers";
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center justify-between rounded-full px-3.5 py-2 text-[13.5px] transition-colors",
                        active
                          ? "bg-white font-semibold text-[#17211B] shadow-[0_1px_2px_rgba(23,33,27,0.05)] border border-[#DDE4DA]"
                          : "font-medium text-[#4E5A51] hover:bg-[#E9EDE6] hover:text-[#17211B] border border-transparent"
                      )}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={cn(
                            "h-[17px] w-[17px] shrink-0",
                            active
                              ? "text-[#4E6B33] stroke-[2.2]"
                              : isFirstCustomers
                              ? "text-[#6F914F]"
                              : "text-[#69736B]"
                          )}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.href === "/problem-of-the-day" && !active && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#6F914F]" />
                      )}
                    </Link>
                  );
                })}

                {/* Secondary Research & Platform Tools */}
                <div className="relative pt-1">
                  <button
                    onClick={() => setToolsOpen((v) => !v)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-full border border-transparent px-3.5 py-2 text-[13.5px] transition-colors cursor-pointer",
                      toolsActive || toolsOpen
                        ? "bg-white font-semibold text-[#17211B] border-[#DDE4DA]"
                        : "font-medium text-[#69736B] hover:bg-[#E9EDE6] hover:text-[#17211B]"
                    )}
                  >
                    <MoreHorizontal className="h-[17px] w-[17px]" />
                    <span>Explorer &amp; Tools</span>
                  </button>

                  {toolsOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setToolsOpen(false)} />
                      <div className="absolute bottom-11 left-0 z-50 w-60 rounded-2xl border border-[#DDE4DA] bg-white p-1.5 shadow-xl">
                        {TOOLS_NAV.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setToolsOpen(false)}
                              className={cn(
                                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-medium transition-colors",
                                isActive(item.href)
                                  ? "bg-[#F6FAF0] text-[#17211B]"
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
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-[#17211B] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition-colors hover:bg-[#25332B] cursor-pointer"
              >
                <Feather className="h-4 w-4 text-[#D9F2A2]" />
                Share a Problem
              </button>
            </div>

            <div className="mt-3 flex items-center gap-2.5 rounded-full border border-transparent p-2 transition-colors hover:border-[#DDE4DA] hover:bg-white">
              <Link href={currentUser.id ? "/profile" : "/auth"} className="flex min-w-0 flex-1 items-center gap-2.5">
                <Avatar user={currentUser} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[#17211B]">
                    {currentUser.name}
                  </div>
                  <div className="truncate text-[11px] text-[#69736B]">
                    {currentUser.id ? `@${currentUser.username}` : "Sign in to contribute"}
                  </div>
                </div>
              </Link>
              {currentUser.id && (
                <button
                  onClick={logout}
                  className="rounded-full p-1.5 text-[#69736B] hover:bg-[#EDF0EB] hover:text-[#17211B] cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </aside>

          {/* Main Editorial Column */}
          <main
            className={cn(
              "min-w-0 flex-1",
              wide
                ? "max-w-[1000px] px-3 py-6 sm:px-0"
                : flushFeed
                ? "max-w-[680px] px-3 py-5 sm:px-0"
                : "max-w-[700px] px-3 py-6 sm:px-0"
            )}
          >
            {children}
          </main>

          {/* Right Contextual Editorial Rail */}
          {!wide && (
            <aside className="sticky top-0 hidden h-screen w-[296px] shrink-0 space-y-4 overflow-y-auto py-5 pl-1 xl:block">
              {rightPanel ?? (
                <>
                  <Link
                    href="/explore"
                    className="flex items-center gap-2.5 rounded-full border border-[#DDE4DA] bg-white px-4 py-2.5 text-[13px] text-[#69736B] transition-colors hover:border-[#6F914F]/60"
                  >
                    <Search className="h-4 w-4" />
                    <span>Search everyday problems...</span>
                  </Link>

                  {/* Problem of the Day Editorial Promo */}
                  <Link
                    href="/problem-of-the-day"
                    className="block rounded-[20px] bg-[#17211B] p-5 text-white transition-transform hover:-translate-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#D9F2A2]">
                      <span className="inline-flex items-center gap-1.5">
                        <Sun className="h-3.5 w-3.5" /> Daily Edition
                      </span>
                      <span>→</span>
                    </div>
                    <h2 className="mt-2.5 font-display text-[1.25rem] font-normal leading-snug">
                      Problem of the Day
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#C4D0C7]">
                      One evidence-backed everyday frustration, unpacked with real voices and a startup angle.
                    </p>
                  </Link>

                  {/* Visual Problem Explorer */}
                  <div className="rounded-[20px] border border-[#DDE4DA] bg-white p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#17211B]">
                      <Network className="h-4 w-4 text-[#6F914F]" />
                      Visual Problem Explorer
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#69736B]">
                      See how separate complaints connect into subproblems, shared root causes, and startup ideas.
                    </p>
                    <Link
                      href="/explorer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#4E6B33] hover:underline"
                    >
                      Open visual map <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {/* Get First Customers CTA */}
                  <div className="rounded-[20px] border border-[#C7DFB1] bg-[#F6FAF0] p-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#17211B]">
                      <Handshake className="h-4 w-4 text-[#4E6B33]" />
                      Building a solution?
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#4E5A51]">
                      Reach consenting people who confirmed facing the exact problem you&apos;re solving.
                    </p>
                    <Link
                      href="/first-customers"
                      className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#17211B] px-3.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#25332B]"
                    >
                      Get First Customers <ArrowRight className="h-3 w-3 text-[#D9F2A2]" />
                    </Link>
                  </div>

                  {/* Topics */}
                  {store.categories.length > 0 && (
                    <div className="rounded-[20px] border border-[#DDE4DA] bg-white p-4">
                      <h2 className="mb-2.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#69736B]">
                        Browse domains
                      </h2>
                      <div className="flex flex-wrap gap-1.5">
                        {store.categories.slice(0, 8).map((cat) => (
                          <Link
                            key={cat.slug}
                            href={`/explore?category=${cat.slug}`}
                            className="rounded-full bg-[#F5F6F3] px-3 py-1 text-[11.5px] font-medium text-[#2B362F] transition-colors hover:bg-[#D9F2A2] hover:text-[#17211B]"
                          >
                            {cat.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-x-3 gap-y-1 px-2 text-[11px] text-[#69736B]">
                    <Link href="/legal#terms" className="hover:underline">Terms</Link>
                    <Link href="/legal#privacy" className="hover:underline">Privacy</Link>
                    <Link href="/legal#attribution" className="hover:underline">Attribution</Link>
                    <Link href="/intelligence/external" className="hover:underline">Live Sources</Link>
                  </div>
                </>
              )}
            </aside>
          )}
        </div>

        {/* Mobile Bottom Navigation — 5 Core Destinations */}
        <nav
          className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-[#DDE4DA] bg-white/95 px-2 backdrop-blur lg:hidden"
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
                  "flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-medium transition-colors",
                  active ? "text-[#17211B]" : "text-[#69736B]"
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-[#4E6B33] stroke-[2.2]")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <ProblemComposerModal open={composerOpen} onClose={() => setComposerOpen(false)} />
      </div>
    </MotionConfig>
  );
}
