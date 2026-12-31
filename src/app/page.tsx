"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Handshake,
  Lightbulb,
  Network,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
} from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { Badge, Button, Card, DemoBadge, EpistemicBadge } from "@/components/ui";

const PILLARS = [
  {
    icon: Sparkles,
    title: "The Discovery Feed",
    desc: "Not a wall of complaints. Read real problem stories, collective patterns, surprising everyday insights, AI-framed startup ideas, and founder solution journeys.",
    href: "/home",
  },
  {
    icon: Sun,
    title: "Problem of the Day",
    desc: "A calm, magazine-cover daily edition unpacking one evidence-backed frustration — with original attributed reports, subproblems, and an open discussion.",
    href: "/problem-of-the-day",
  },
  {
    icon: Users,
    title: "Problem Communities",
    desc: "When people independently describe the same pain, they form a community where affected voices gather, confirm 'I face this too.', and guide solutions.",
    href: "/communities",
  },
  {
    icon: Network,
    title: "Visual Problem Explorer",
    desc: "Explore how scattered reports connect into subproblems, shared root-cause hypotheses, and startup idea angles — with clear explanations.",
    href: "/explorer",
  },
  {
    icon: Lightbulb,
    title: "What Should Be Built Next?",
    desc: "Every recurring problem reveals an AI-framed startup angle marked strictly as a hypothesis — zero fake market sizes or invented revenue claims.",
    href: "/opportunities",
  },
  {
    icon: Handshake,
    title: "Get First Customers",
    desc: "When your solution is ready, send transparent invitations strictly to native users who opted in. Private contact info stays hidden until they accept.",
    href: "/first-customers",
  },
];

const FAQS = [
  {
    q: "How is this different from a regular social network or Product Hunt?",
    a: "Social feeds scatter complaints across thousands of disconnected threads, and launch sites start after you already built. Pain-to-Product starts at the real problem — connecting similar experiences, framing testable startup angles, and helping founders reach consenting first users.",
  },
  {
    q: "Does AI invent problems or delete my original post?",
    a: "Never. Every original post and attributed public Q&A report remains intact with source credit. AI-generated startup angles and root causes are explicitly tagged as hypotheses, and users can dispute incorrect cluster groupings.",
  },
  {
    q: "How does 'Get First Customers' protect privacy?",
    a: "Private emails are never exposed automatically. External contributors from public Q&A sources (like Stack Exchange or Hacker News) are never contacted. Only native Pain-to-Product users who explicitly opt in receive transparent invitations they can accept or decline.",
  },
  {
    q: "Are 'I face this too.' confirmations different from likes?",
    a: "Yes. Likes express appreciation for a story; 'I face this too.' is a deduplicated lived-experience confirmation (maximum one per account) used to identify which problems truly affect multiple people.",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#F5F6F3] text-[#17211B]">
      {/* Editorial Top Nav */}
      <header className="sticky top-0 z-40 border-b border-[#DDE4DA] bg-[#F5F6F3]/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-6 text-[13px] font-medium text-[#69736B] md:flex">
            <Link href="/home" className="hover:text-[#17211B]">Discover</Link>
            <Link href="/problem-of-the-day" className="hover:text-[#17211B]">Problem of the Day</Link>
            <Link href="/explorer" className="hover:text-[#17211B]">Visual Explorer</Link>
            <Link href="/first-customers" className="hover:text-[#17211B]">Get First Customers</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/auth">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link href="/home">
              <Button variant="primary" size="sm">
                Open Discover <ArrowRight className="h-3.5 w-3.5 text-[#D9F2A2]" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#C7DFB1] bg-[#F6FAF0] px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4E6B33]">
              Real problems · Startup ideas · First customers
            </div>

            <h1 className="mt-5 font-display text-[2.5rem] font-normal leading-[1.06] tracking-[-0.03em] text-[#17211B] sm:text-[3.6rem]">
              Everyday frustrations, turned into what gets built next.
            </h1>

            <p className="mt-5 max-w-xl text-[15.5px] leading-[1.6] text-[#4E5A51]">
              People share real problems in their own words. We connect similar experiences into clear Problem Statements, reveal AI-framed startup ideas, and help founders reach consenting first customers.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/home">
                <Button variant="primary" size="lg">
                  Explore Discover <ArrowRight className="h-4 w-4 text-[#D9F2A2]" />
                </Button>
              </Link>
              <Link href="/first-customers">
                <Button variant="outline" size="lg">
                  Get First Customers
                </Button>
              </Link>
            </div>

            <p className="mt-4 text-xs text-[#69736B]">
              Zero fabricated users or vanity metrics. Live public Q&amp;A signals carry full source attribution.
            </p>
          </div>

          {/* Art-Directed Product Preview */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-[26px] bg-[#17211B] p-6 text-white shadow-[0_18px_48px_rgba(23,33,27,0.12)] sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-4">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D9F2A2]">
                  <Sun className="h-3.5 w-3.5" /> Example Edition Preview
                </span>
                <DemoBadge />
              </div>

              <h2 className="mt-5 font-display text-[1.55rem] font-normal leading-snug text-white">
                Finding reliable local service professionals takes too many calls.
              </h2>

              <div className="mt-4 space-y-2 text-xs text-[#D0DBD2]">
                <div className="rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5">
                  &ldquo;Why do we have to call five different electricians before someone actually agrees to come?&rdquo;
                </div>
                <div className="rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5">
                  &ldquo;No upfront diagnostic pricing — every repair feels like a guess until they arrive.&rdquo;
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-[#F6FAF0] p-4 text-[#17211B]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[#4E6B33]">
                    Startup Idea Angle
                  </span>
                  <EpistemicBadge kind="ai_hypothesis" className="text-[10px]" />
                </div>
                <p className="mt-1.5 font-display text-[1.05rem] font-medium leading-snug">
                  Photo-guided home repair diagnostics paired with vetted local specialists and transparent arrival windows.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Experience Pillars */}
      <section className="border-y border-[#DDE4DA] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6F914F]">
              Product Experience
            </div>
            <h2 className="mt-2 font-display text-[2rem] font-medium leading-tight tracking-[-0.02em] text-[#17211B]">
              Designed like a discovery publication, built for real solutions.
            </h2>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} className="group">
                  <Card className="flex h-full flex-col justify-between p-6 transition-all group-hover:border-[#6F914F] group-hover:-translate-y-0.5">
                    <div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F6FAF0] text-[#4E6B33]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-medium text-[#17211B]">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#69736B]">
                        {item.desc}
                      </p>
                    </div>
                    <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#4E6B33]">
                      Explore <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Honest Data Commitment */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 rounded-[26px] border border-[#C7DFB1] bg-[#F6FAF0] p-6 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <Badge variant="lime" className="mb-3">
              <ShieldCheck className="h-3 w-3" /> Non-Negotiable Integrity
            </Badge>
            <h2 className="font-display text-[1.9rem] font-medium leading-tight text-[#17211B]">
              Real voices. Clear hypotheses. Consent before contact.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4E5A51]">
              Every metric traces back to an actual submission or attributed public Q&amp;A signal. Likes never inflate lived-experience confirmations. AI ideas are labelled as hypotheses — never disguised as validated demand.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <Link href="/home">
              <Button variant="primary" size="lg">Enter Discover</Button>
            </Link>
            <Link href="/legal#attribution">
              <Button variant="outline" size="lg">Attribution Policy</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 pb-16 sm:px-6">
        <h2 className="mb-6 text-center font-display text-[1.9rem] font-medium text-[#17211B]">
          Questions people ask
        </h2>
        <div className="space-y-2.5">
          {FAQS.map((faq, i) => (
            <div key={i} className="overflow-hidden rounded-[20px] border border-[#DDE4DA] bg-white">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-[#17211B] cursor-pointer"
              >
                {faq.q}
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#69736B] transition-transform ${
                    openFaq === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === i && (
                <div className="border-t border-[#EDF0EB] px-5 py-3.5 text-sm leading-relaxed text-[#69736B]">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#DDE4DA] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#69736B] sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size={22} />
            <span className="hidden sm:inline">· Everyday problems. Real opportunities. First customers.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/problem-of-the-day" className="hover:text-[#17211B]">Problem of the Day</Link>
            <Link href="/communities" className="hover:text-[#17211B]">Communities</Link>
            <Link href="/legal#privacy" className="hover:text-[#17211B]">Privacy</Link>
            <Link href="/legal#terms" className="hover:text-[#17211B]">Terms</Link>
            <Link href="/legal#attribution" className="hover:text-[#17211B]">Attribution</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
