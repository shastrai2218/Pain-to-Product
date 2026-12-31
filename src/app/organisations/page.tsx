"use client";

import React, { useState } from "react";
import { Building2, Plus, CheckCircle2, X, Calendar } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge, Button, Card, DemoBadge, SectionHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { OrganisationChallenge } from "@/lib/types";

export default function OrganisationsPage() {
  const { store, createChallenge } = useStore();
  const [modalOpen, setModalOpen] = useState(false);

  const [orgName, setOrgName] = useState("");
  const [orgType, setOrgType] = useState<OrganisationChallenge["orgType"]>("municipality");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("infrastructure");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [deadline, setDeadline] = useState("2027-03-01");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !title.trim()) return;
    createChallenge({
      organisationName: orgName,
      orgType,
      title,
      description: description || "Open call for solutions.",
      category,
      visibility,
      deadline,
    });
    setOrgName("");
    setTitle("");
    setDescription("");
    setModalOpen(false);
  };

  return (
    <AppShell wide>
      <SectionHeader
        title="Organisation Portal"
        description="Colleges, municipalities, companies, NGOs, and research institutions publish structured problem challenges for builders."
        badge={<DemoBadge />}
        action={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Publish Challenge
          </Button>
        }
      />

      <div className="grid gap-4 md:grid-cols-2">
        {store.challenges.map((ch) => (
          <Card key={ch.id} className="flex flex-col justify-between p-5">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Badge variant="dark">{ch.orgType.replace("_", " ")}</Badge>
                  <Badge variant="accent">{ch.category}</Badge>
                  {ch.visibility === "private" && <Badge variant="warning">Private</Badge>}
                </div>
                {ch.verified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6F914F]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                  </span>
                )}
              </div>

              <div className="mt-3 flex items-center gap-1.5 text-xs text-[#68746B]">
                <Building2 className="h-3.5 w-3.5" />
                {ch.organisationName}
              </div>
              <h2 className="mt-1 text-base font-semibold text-[#17211B]">{ch.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#68746B]">{ch.description}</p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF0EB] pt-3 text-xs text-[#68746B]">
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Deadline: {ch.deadline}
              </span>
              <Badge variant="lime">{ch.submissionsCount} submissions</Badge>
            </div>
          </Card>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#17211B]/45 p-4">
          <Card className="w-full max-w-lg p-5 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#17211B]">Publish Organisation Challenge</h2>
              <button onClick={() => setModalOpen(false)} className="rounded-lg p-1 hover:bg-[#EDF0EB]">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                placeholder="Organisation name"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-sm outline-none"
                required
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={orgType}
                  onChange={(e) => setOrgType(e.target.value as OrganisationChallenge["orgType"])}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs"
                >
                  <option value="municipality">Municipality</option>
                  <option value="college">College / University</option>
                  <option value="company">Company</option>
                  <option value="ngo">NGO</option>
                  <option value="research_institution">Research Institution</option>
                </select>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value as "public" | "private")}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs"
                >
                  <option value="public">Public Challenge</option>
                  <option value="private">Private Space</option>
                </select>
              </div>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Challenge title"
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-sm outline-none"
                required
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe the problem statement and expected submissions..."
                className="w-full rounded-xl border border-[#DDE4DA] p-3 text-xs outline-none"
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
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm">Publish Challenge</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
