import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { Card } from "@/components/ui";

const SECTIONS = [
  {
    id: "terms",
    title: "1. Terms of Service (Draft Baseline)",
    body: "Pain-to-Product is an independent platform for discovering problems, reviewing semantic clusters, and validating solution demand. Contributors retain ownership of original submissions. AI-generated summaries and root-cause hypotheses are informational only and must not be treated as verified fact or legal/financial advice.",
  },
  {
    id: "privacy",
    title: "2. Privacy Policy",
    body: "Private email addresses, authentication credentials, and contact details are never exposed on public APIs or feeds. Beta testing and customer interview invitations require explicit user consent before any contact information is shared. Location fields are optional and controlled by the contributor.",
  },
  {
    id: "guidelines",
    title: "3. Community Guidelines",
    body: "Do not submit spam, fabricated reports, duplicate confirmation votes, or personally identifiable private data of third parties. Use the inline Report action on any problem post or the Dispute button on any AI cluster whose grouping appears inaccurate.",
  },
  {
    id: "retention",
    title: "4. Data Retention Policy",
    body: "External intelligence signals fetched via authorised APIs (such as Reddit OAuth) carry an explicit expires_at timestamp based on the configured retention window (default 30 days) and can be purged via POST /api/v1/external/retention/purge. Audit logs record moderation and cluster merge/split actions for governance traceability.",
  },
  {
    id: "deletion",
    title: "5. Data Deletion Workflow",
    body: "Users may request account and personal data deletion by contacting the workspace administrator (in production, automated via soft-delete + scheduled hard-purge excluding anonymised aggregate metrics). External source records may be deleted immediately by moderators/admins via PATCH /api/v1/external/records/[id]/review.",
  },
  {
    id: "attribution",
    title: "6. External Content Attribution Policy",
    body: "Pain-to-Product does not scrape platforms indiscriminately and never represents imported external posts as native submissions. Every approved external signal retains its original URL, community name, author handle, and collection timestamp. Duplicate external records are excluded from unique affected-people counts.",
  },
];

export default function LegalPage() {
  return (
    <div className="min-h-screen bg-[#F5F6F3] px-4 py-10 text-[#17211B]">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/">
            <BrandLogo />
          </Link>
          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#68746B] hover:text-[#17211B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to App
          </Link>
        </div>

        <Card className="p-6 sm:p-8">
          <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6F914F]">
            <ShieldCheck className="h-4 w-4" /> Legal, Privacy & Governance
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Policies & Pilot Launch Terms
          </h1>
          <p className="mt-1.5 text-xs text-[#68746B]">
            Baseline documentation prepared for controlled pilot launch (30–50 users). Have qualified legal counsel review before general public commercial launch.
          </p>

          <div className="mt-6 space-y-5">
            {SECTIONS.map((s) => (
              <section key={s.id} id={s.id} className="border-t border-[#EDF0EB] pt-4">
                <h2 className="text-sm font-semibold text-[#17211B]">{s.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#38443C]">{s.body}</p>
              </section>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
