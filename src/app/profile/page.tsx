"use client";

import React, { useState } from "react";
import { MapPin, Shield, Save, Edit3 } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { ProblemCard } from "@/components/problem-card";
import { Avatar, Badge, Button, Card, DemoBadge } from "@/components/ui";
import { useStore } from "@/lib/store";

export default function ProfilePage() {
  const { store, currentUser, updateProfile } = useStore();
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState(currentUser.bio);
  const [location, setLocation] = useState(currentUser.location);
  const [consentBeta, setConsentBeta] = useState(currentUser.consentBetaMatching);
  const [consentInterviews, setConsentInterviews] = useState(currentUser.consentInterviews);

  const myPosts = store.posts.filter((p) => p.authorId === currentUser.id);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      bio,
      location,
      consentBetaMatching: consentBeta,
      consentInterviews,
    });
    setEditing(false);
  };

  return (
    <AppShell>
      <Card className="mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <Avatar user={currentUser} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-[#17211B]">{currentUser.name}</h1>
                <Badge variant="lime">{currentUser.userRole}</Badge>
                <DemoBadge />
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#68746B]">
                <span>@{currentUser.username}</span>
                {currentUser.location && (
                  <span className="inline-flex items-center gap-1">
                    · <MapPin className="h-3 w-3" /> {currentUser.location}
                  </span>
                )}
              </div>
              <p className="mt-2 max-w-lg text-sm text-[#38443C]">{currentUser.bio}</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => setEditing((v) => !v)}>
            <Edit3 className="h-3.5 w-3.5" /> {editing ? "Cancel" : "Edit Profile & Privacy"}
          </Button>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {currentUser.interests.map((interest) => (
            <Badge key={interest} variant="accent">{interest}</Badge>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap gap-5 border-t border-[#EDF0EB] pt-4 text-xs text-[#68746B]">
          <span><strong className="text-[#17211B]">{myPosts.length}</strong> problems posted</span>
          <span><strong className="text-[#17211B]">{currentUser.followersCount}</strong> followers</span>
          <span><strong className="text-[#17211B]">{store.followedUserIds.length}</strong> following</span>
          <span><strong className="text-[#17211B]">{store.bookmarkedOpportunityIds.length}</strong> saved opportunities</span>
        </div>

        {editing && (
          <form onSubmit={handleSave} className="mt-5 space-y-3 border-t border-[#EDF0EB] pt-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#17211B]">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={2}
                className="w-full rounded-xl border border-[#DDE4DA] p-2.5 text-xs outline-none focus:border-[#6F914F]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#17211B]">Location (optional)</label>
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] px-3 py-2 text-xs outline-none focus:border-[#6F914F]"
              />
            </div>
            <div className="space-y-2 rounded-xl bg-[#F5F6F3] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#17211B]">
                <Shield className="h-3.5 w-3.5 text-[#6F914F]" /> Privacy & Consent Controls
              </div>
              <label className="flex items-center gap-2 text-xs text-[#38443C]">
                <input
                  type="checkbox"
                  checked={consentBeta}
                  onChange={(e) => setConsentBeta(e.target.checked)}
                />
                Allow builders to send me beta testing invitations
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38443C]">
                <input
                  type="checkbox"
                  checked={consentInterviews}
                  onChange={(e) => setConsentInterviews(e.target.checked)}
                />
                Allow founders to send me interview invitations
              </label>
            </div>
            <Button type="submit" size="sm">
              <Save className="h-3.5 w-3.5" /> Save Changes
            </Button>
          </form>
        )}
      </Card>

      <h2 className="mb-3 text-sm font-semibold text-[#17211B]">
        My Submissions ({myPosts.length})
      </h2>
      <div className="space-y-3.5">
        {myPosts.map((p) => (
          <ProblemCard key={p.id} post={p} />
        ))}
      </div>
    </AppShell>
  );
}
