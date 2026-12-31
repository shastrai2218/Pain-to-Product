"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Layers,
  FlaskConical,
  Users,
  Rocket,
  ChevronDown,
  MessageSquare,
  Compass,
  ShieldCheck,
} from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { Badge, Button, Card, DemoBadge } from "@/components/ui";

const JOURNEY = [
  { step: "01", title: "Problem Discovery", desc: "Capture real complaints from communities, residents, farmers, students, and SMBs." },
  { step: "02", title: "AI Clustering", desc: "Group differently worded reports into master problem clusters without deleting originals." },
  { step: "03", title: "Problem Intelligence", desc: "Separate verified facts, user reports, and AI-generated root-cause hypotheses." },
  { step: "04", title: "Opportunity Discovery", desc: "Surface underserved segments, workarounds, and existing alternatives." },
  { step: "05", title: "Demand Validation", desc: "Run surveys, interviews, waitlists, and refundable deposit experiments." },
  { step: "06", title: "Build & Launch", desc: "Ship MVPs linked to the original problem and reach your first consenting testers." },
];

const FAQS = [
  {
    q: "Does AI merge or delete my original problem report?",
    a: "Never. Every original submission keeps its author attribution and full text. AI proposes semantic relationships (duplicate, related symptom, or shared root cause), and users can dispute or opt out anytime.",
  },
  {
    q: "Are the numbers and profiles shown on the platform real users?",
    a: "Not yet. This workspace ships with clearly labelled demo data across Indian agriculture, urban sewage, education, healthcare, transport, housing, and SMB operations so you can evaluate the complete workflow honestly.",
  },
  {
    q: "Do I need an OpenAI or Gemini API key to test the AI clustering?",
    a: "No. Pain-to-Product includes a provider-abstracted semantic engine that runs locally out of the box. You can switch to OpenAI/Gemini + PostgreSQL/pgvector using environment variables when deploying.",
  },
  {
    q: "How does Pain-to-Product protect beta tester privacy?",
    a: "Private contact details are never exposed automatically. Founders send interview or beta invitations inside the platform, and testers explicitly choose to accept, decline, or block.",
  },
];

const SAMPLE_TESTIMONIALS = [
  {
    quote: "Instead of building another dashboard nobody asked for, seeing 5 differently worded sewage reports connected under one root cause instantly clarified what to interview residents about.",
    author: "Sample Founder Perspective",
    role: "CivicTech Builder (Illustrative Quote)",
  },
  {
    quote: "Separating likes from actual interviews and deposits keeps our team honest before committing three months of engineering.",
    author: "Sample Product Lead Perspective",
    role: "Early-Stage SaaS (Illustrative Quote)",
  },
  {
    quote: "I can report a real problem once, keep my credit, and get invited to test solutions only when I consent.",
    author: "Sample Contributor Perspective",
    role: "Community Member (Illustrative Quote)",
  },
];

export default function LandingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-[#F5F6F3] text-[#17211B]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#DDE4DA] bg-[#F5F6F3]/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <BrandLogo />
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-[#68746B] md:flex">
            <a href="#how-it-works" className="hover:text-[#17211B]">How it works</a>
            <a href="#clustering" className="hover:text-[#17211B]">AI Clustering</a>
            <a href="#validation" className="hover:text-[#17211B]">Validation</a>
            <a href="#faq" className="hover:text-[#17211B]">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/auth">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link href="/home">
              <Button variant="primary" size="sm">
                Discover Problems <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-18">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <Badge variant="lime" className="mb-4 px-3 py-1">
              <Sparkles className="h-3 w-3" />
              Discover pain. Validate demand. Build what people need.
            </Badge>
            <h1 className="text-4xl font-semibold tracking-tight text-[#17211B] sm:text-5xl leading-[1.08]">
              Stop guessing what to build. Discover what people need.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#68746B]">
              An AI-powered platform that connects real-world problems, emerging opportunities, and
              the people who can build solutions — with full source attribution and honest demand
              validation.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/home">
                <Button variant="primary" size="lg">
                  Discover Problems <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/auth?mode=signup">
                <Button variant="outline" size="lg">
                  Start Building
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-[#68746B]">
              Interactive prototype ships with clearly labelled sample data. No API keys needed to explore.
            </p>
          </div>

          {/* Product Interface Preview */}
          <div className="lg:col-span-6">
            <Card className="overflow-hidden border-[#CFD8CB] bg-white p-4 shadow-[0_12px_36px_rgba(23,33,27,0.06)] sm:p-5">
              <div className="mb-3 flex items-center justify-between border-b border-[#EDF0EB] pb-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#17211B]">
                  <Sparkles className="h-4 w-4 text-[#6F914F]" />
                  AI Semantic Cluster Preview
                </div>
                <DemoBadge />
              </div>

              <div className="space-y-2 text-xs">
                {[
                  "“Drainage water is overflowing outside my society.”",
                  "“Our road is full of dirty sewage water.”",
                  "“Untreated wastewater is entering the river.”",
                  "“Open drains near our school smell terrible.”",
                  "“Municipal drainage is not maintained properly.”",
                ].map((quote, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#EDF0EB] bg-[#F5F6F3] px-3 py-2"
                  >
                    <span className="text-[#38443C]">{quote}</span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#6F914F] border border-[#DDE4DA]">
                      Report {idx + 1}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-[#C7DFB1] bg-[#F4F9EB] p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-[#4A6830]">
                    Proposed Master Problem
                  </span>
                  <Badge variant="lime">89% confidence</Badge>
                </div>
                <div className="mt-1 text-sm font-semibold text-[#17211B]">
                  Urban Sewage and Wastewater Management Challenges
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {["Drainage overflow", "Untreated wastewater", "Poor municipal maintenance", "Public sanitation"].map((sub) => (
                    <Badge key={sub} variant="outline" className="bg-white text-[10.5px]">
                      {sub}
                    </Badge>
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-[#DDE4DA] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="accent">Platform Journey</Badge>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
              From scattered complaints to your first paying customers.
            </h2>
            <p className="mt-2 text-sm text-[#68746B]">
              A disciplined workflow inspired by social feeds, structured research tools, and
              product discovery communities.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {JOURNEY.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[#DDE4DA] bg-[#F5F6F3]/60 p-5"
              >
                <span className="text-xs font-semibold tabular-nums text-[#6F914F]">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-[#17211B]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#68746B]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section id="clustering" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-5 md:grid-cols-2">
          <Card className="p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF0EB] text-[#6F914F]">
              <Compass className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold">Discover real-world problems</h3>
            <p className="mt-1.5 text-sm text-[#68746B]">
              An X-style social feed paired with Instagram-inspired visual discovery and natural
              language search across 12 industries.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#D9F2A2] text-[#17211B]">
              <Layers className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold">AI-powered problem clustering</h3>
            <p className="mt-1.5 text-sm text-[#68746B]">
              Distinguishes probable duplicates, related symptoms, and shared root causes. Users can
              dispute clusters, and moderators review splits or merges.
            </p>
          </Card>

          <Card id="validation" className="p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF0EB] text-[#6F914F]">
              <FlaskConical className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold">Validate demand before building</h3>
            <p className="mt-1.5 text-sm text-[#68746B]">
              Track likes, expressions of interest, waitlists, completed interviews, deposits, and
              actual purchases separately so you never confuse vanity metrics with demand.
            </p>
          </Card>

          <Card className="p-6">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF0EB] text-[#6F914F]">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold">Find first customers & launch</h3>
            <p className="mt-1.5 text-sm text-[#68746B]">
              Invite consenting problem contributors for interviews or private beta tests, then
              publish launches linked directly to the original master problem.
            </p>
          </Card>
        </div>
      </section>

      {/* Sample Perspectives (Clearly Labelled) */}
      <section className="border-y border-[#DDE4DA] bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight">Community Perspectives</h2>
              <p className="mt-1 text-sm text-[#68746B]">
                Illustrative sample quotes demonstrating intended user workflows — not fabricated
                customer testimonials.
              </p>
            </div>
            <DemoBadge />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t, i) => (
              <Card key={i} className="bg-[#F5F6F3]/60 p-5">
                <MessageSquare className="mb-3 h-4 w-4 text-[#6F914F]" />
                <p className="text-sm leading-relaxed text-[#2D3831]">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-4 border-t border-[#DDE4DA] pt-3">
                  <div className="text-xs font-semibold text-[#17211B]">{t.author}</div>
                  <div className="text-[11px] text-[#68746B]">{t.role}</div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h2 className="mb-6 text-center text-2xl font-semibold tracking-tight">
          Frequently Asked Questions
        </h2>
        <div className="space-y-2.5">
          {FAQS.map((faq, i) => (
            <div key={i} className="rounded-2xl border border-[#DDE4DA] bg-white overflow-hidden">
              <button
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-[#17211B] cursor-pointer"
              >
                {faq.q}
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#68746B] transition-transform ${
                    openFaq === i ? "rotate-180" : ""
                  }`}
                />
              </button>
              {openFaq === i && (
                <div className="border-t border-[#EDF0EB] px-5 py-3.5 text-sm leading-relaxed text-[#68746B]">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-[#17211B] px-6 py-10 text-center text-white sm:flex-row sm:px-10 sm:text-left">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Ready to explore real problems?
            </h2>
            <p className="mt-1.5 text-sm text-[#C4D0C7]">
              Jump straight into the interactive feed, AI clusters, opportunities, and validation lab.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/home">
              <Button variant="lime" size="lg">
                <Rocket className="h-4 w-4" /> Enter Platform
              </Button>
            </Link>
            <Link href="/intelligence">
              <Button variant="outline" size="lg" className="bg-transparent text-white border-[#3B4C42] hover:bg-[#26352C]">
                View AI Clusters
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#DDE4DA] bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-[#68746B] sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo size={22} />
            <span className="hidden sm:inline">· Discover pain. Validate demand. Build what people need.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/intelligence" className="hover:text-[#17211B]">About</Link>
            <Link href="/organisations" className="hover:text-[#17211B]">Organisations</Link>
            <Link href="/legal#privacy" className="hover:text-[#17211B]">Privacy</Link>
            <Link href="/legal#terms" className="hover:text-[#17211B]">Terms</Link>
            <Link href="/legal#attribution" className="hover:text-[#17211B]">Attribution</Link>
            <Link href="/admin" className="inline-flex items-center gap-1 hover:text-[#17211B]">
              <ShieldCheck className="h-3.5 w-3.5" /> Moderation
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
