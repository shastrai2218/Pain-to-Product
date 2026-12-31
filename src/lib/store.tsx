"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { INITIAL_STORE } from "./seed-data";
import { createSupabaseBrowserClient } from "./supabase/browser";
import { uid } from "./utils";
import type {
  BetaTesterRequest,
  ClusterDispute,
  ExperimentType,
  PlatformStore,
  PostType,
  ProblemPost,
  ProductStage,
  UserProfile,
  UserRole,
} from "./types";

const STORAGE_KEY = "p2p_platform_store_v2";

const GUEST_USER: UserProfile = {
  id: "",
  email: "",
  name: "Guest",
  username: "guest",
  avatarColor: "#68746B",
  initials: "G",
  bio: "Sign in to report problems, confirm experiences, and track opportunities.",
  location: "",
  locationPublic: false,
  userRole: "contributor",
  systemRole: "user",
  interests: [],
  industries: [],
  expertise: [],
  onboardingCompleted: false,
  isVerified: false,
  consentBetaMatching: false,
  consentInterviews: false,
  followersCount: 0,
  followingCount: 0,
  isDemo: false,
  createdAt: "2026-01-01T00:00:00Z",
};

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "success" | "error";
}

interface StoreContextValue {
  store: PlatformStore;
  currentUser: UserProfile;
  isHydrated: boolean;
  isAuthenticated: boolean;
  toasts: ToastMessage[];
  toast: (title: string, description?: string, variant?: ToastMessage["variant"]) => void;
  dismissToast: (id: string) => void;
  loginAsDemo: (email?: string) => void;
  signUpDemo: (data: { name: string; username: string; email: string; role: UserRole; location: string; interests: string[] }) => void;
  logout: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  createPost: (input: {
    postType: PostType;
    title: string;
    description: string;
    category: string;
    location?: string;
    affectedAudience?: string;
    tags?: string[];
    imageUrl?: string;
    visibility?: "public" | "followers" | "private";
    attachments?: { name: string; type: string; url?: string }[];
    joinClusterId?: string;
  }) => ProblemPost;
  toggleLikePost: (postId: string) => void;
  toggleExperiencePost: (postId: string) => void;
  toggleBookmarkPost: (postId: string) => void;
  sharePost: (postId: string) => void;
  reportContent: (targetType: "post" | "cluster" | "user" | "comment", targetId: string, reason: string) => void;
  toggleBookmarkOpportunity: (oppId: string) => void;
  toggleFollowUser: (userId: string) => void;
  toggleFollowCluster: (clusterId: string) => void;
  toggleUpvoteProduct: (productId: string) => void;
  toggleWorkspaceOpportunity: (oppId: string) => void;
  addComment: (postId: string, body: string, parentId?: string) => void;
  submitClusterDispute: (input: {
    clusterId: string;
    postId?: string;
    disputeType: ClusterDispute["disputeType"];
    reason: string;
  }) => void;
  resolveDispute: (disputeId: string, resolution: "resolved" | "dismissed", note: string) => void;
  createExperiment: (input: {
    opportunityId?: string;
    experimentType: ExperimentType;
    name: string;
    hypothesis: string;
    targetAudience: string;
    questions: string[];
    startDate: string;
    endDate: string;
  }) => void;
  recordExperimentSignal: (
    expId: string,
    field: keyof PlatformStore["experiments"][number]["metrics"]
  ) => void;
  createProduct: (input: {
    name: string;
    tagline: string;
    description: string;
    category: string;
    stage: ProductStage;
    clusterId?: string;
    websiteUrl?: string;
    betaOpen: boolean;
  }) => void;
  addProductUpdate: (productId: string, title: string, body: string) => void;
  sendBetaRequest: (input: Omit<BetaTesterRequest, "id" | "senderId" | "status" | "createdAt">) => void;
  respondBetaRequest: (id: string, status: BetaTesterRequest["status"]) => void;
  sendMessage: (conversationId: string, body: string) => void;
  startConversation: (otherUserId: string) => string;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  createChallenge: (input: {
    organisationName: string;
    orgType: PlatformStore["challenges"][number]["orgType"];
    title: string;
    description: string;
    category: string;
    visibility: "public" | "private";
    deadline: string;
  }) => void;
  saveResearchNote: (input: { title: string; content: string; clusterId?: string; opportunityId?: string }) => void;
  refreshFromServer: () => Promise<void>;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [store, setStore] = useState<PlatformStore>(INITIAL_STORE);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    let active = true;
    const supabase = createSupabaseBrowserClient();

    const applySupabaseUser = (user: {
      id: string;
      email?: string;
      user_metadata?: Record<string, unknown>;
      email_confirmed_at?: string | null;
    } | null) => {
      if (!active) return;
      if (!user) {
        setIsAuthenticated(false);
        setStore((prev) => ({ ...prev, currentUserId: "" }));
        return;
      }
      const meta = user.user_metadata ?? {};
      const fullName =
        (typeof meta.full_name === "string" && meta.full_name.trim()) ||
        (typeof meta.name === "string" && meta.name.trim()) ||
        user.email?.split("@")[0] ||
        "Member";
      const initials = fullName
        .split(/\s+/)
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "M";
      const username =
        (user.email?.split("@")[0] ?? fullName)
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "_")
          .slice(0, 24) || "member";

      const profile: UserProfile = {
        id: user.id,
        email: user.email ?? "",
        name: fullName,
        username,
        avatarColor: "#6F914F",
        initials,
        bio: "",
        location: "",
        locationPublic: false,
        userRole: "contributor",
        systemRole: "user",
        interests: [],
        industries: [],
        expertise: [],
        onboardingCompleted: true,
        isVerified: Boolean(user.email_confirmed_at || meta.email_verified),
        consentBetaMatching: false,
        consentInterviews: false,
        followersCount: 0,
        followingCount: 0,
        isDemo: false,
        createdAt: new Date().toISOString(),
      };

      setStore((prev) => {
        const exists = prev.users.some((u) => u.id === profile.id);
        return {
          ...prev,
          users: exists
            ? prev.users.map((u) => (u.id === profile.id ? { ...u, name: profile.name, email: profile.email, initials: profile.initials, isVerified: profile.isVerified } : u))
            : [profile, ...prev.users],
          currentUserId: profile.id,
        };
      });
      setIsAuthenticated(true);
    };

    if (supabase) {
      void supabase.auth.getUser().then(({ data }) => {
        applySupabaseUser(data?.user ?? null);
      });
      const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
        applySupabaseUser(session?.user ?? null);
      });
      return () => {
        active = false;
        sub?.subscription?.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    // Hydrate from shared server-side database first so two browser sessions see the same data
    fetch("/api/v1/store", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { data?: { store?: PlatformStore } } | null) => {
        if (!active) return;
        if (payload?.data?.store?.categories?.length) {
          setStore((prev) => {
            // Preserve active signed-in Supabase user when server store refreshes
            const activeAuthUser = prev.currentUserId
              ? prev.users.find((u) => u.id === prev.currentUserId)
              : undefined;
            const incomingUsers = payload.data!.store!.users;
            const mergedUsers =
              activeAuthUser && !incomingUsers.some((u) => u.id === activeAuthUser.id)
                ? [activeAuthUser, ...incomingUsers]
                : incomingUsers;
            return {
              ...payload.data!.store!,
              users: mergedUsers,
              currentUserId: activeAuthUser ? activeAuthUser.id : payload.data!.store!.currentUserId,
            };
          });
          setIsHydrated(true);
          return;
        }
        throw new Error("Empty server store");
      })
      .catch(() => {
        if (!active) return;
        try {
          const saved = window.localStorage.getItem(STORAGE_KEY);
          if (saved) {
            const parsed = JSON.parse(saved) as { store: PlatformStore; isAuthenticated?: boolean };
            if (parsed?.store?.posts?.length) {
              setStore(parsed.store);
              if (typeof parsed.isAuthenticated === "boolean") {
                setIsAuthenticated(parsed.isAuthenticated);
              }
            }
          }
        } catch {
          // Ignore corrupt local storage
        } finally {
          setIsHydrated(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ store, isAuthenticated }));
    } catch {
      // Quota exceeded or private mode
    }
  }, [store, isAuthenticated, isHydrated]);

  const toast = useCallback(
    (title: string, description?: string, variant: ToastMessage["variant"] = "default") => {
      const id = uid("t");
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3600);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const currentUser = useMemo(
    () => store.users.find((u) => u.id === store.currentUserId) ?? store.users[0] ?? GUEST_USER,
    [store.users, store.currentUserId]
  );

  const loginAsDemo = useCallback(
    (email?: string) => {
      const matched = email
        ? store.users.find((u) => u.email.toLowerCase() === email.toLowerCase())
        : store.users[0];
      const activeUser = matched ?? GUEST_USER;
      setStore((prev) => ({
        ...prev,
        currentUserId: activeUser.id,
      }));
      setIsAuthenticated(Boolean(activeUser.id));
      toast("Signed in", activeUser.id ? `Welcome back, ${activeUser.name}.` : "Add Supabase keys or sign up to create your real account.", activeUser.id ? "success" : "default");
    },
    [store.users, toast]
  );

  const signUpDemo = useCallback(
    (data: { name: string; username: string; email: string; role: UserRole; location: string; interests: string[] }) => {
      const id = uid("u");
      const initials = data.name
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      const newUser: UserProfile = {
        id,
        email: data.email,
        name: data.name,
        username: data.username.replace(/^@/, "") || "new_builder",
        avatarColor: "#6F914F",
        initials: initials || "NP",
        bio: "New member exploring real-world problems on Pain-to-Product.",
        location: data.location,
        locationPublic: Boolean(data.location),
        userRole: data.role,
        systemRole: "user",
        interests: data.interests.length ? data.interests : ["infrastructure", "technology"],
        industries: [],
        expertise: [],
        onboardingCompleted: true,
        isVerified: false,
        consentBetaMatching: true,
        consentInterviews: true,
        followersCount: 0,
        followingCount: 0,
        isDemo: true,
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        users: [newUser, ...prev.users],
        currentUserId: id,
      }));
      setIsAuthenticated(true);
      toast("Account created", "Your personalised feed is ready (local demo session).", "success");
    },
    [toast]
  );

  const logout = useCallback(() => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      void supabase.auth.signOut();
    }
    setStore((prev) => ({ ...prev, currentUserId: "" }));
    setIsAuthenticated(false);
    toast("Signed out", "You can sign back in anytime.");
  }, [toast]);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setStore((prev) => ({
        ...prev,
        users: prev.users.map((u) => (u.id === prev.currentUserId ? { ...u, ...patch } : u)),
      }));
      toast("Profile updated", "Your changes have been saved.", "success");
    },
    [toast]
  );

  const createPost = useCallback(
    (input: {
      postType: PostType;
      title: string;
      description: string;
      category: string;
      location?: string;
      affectedAudience?: string;
      tags?: string[];
      imageUrl?: string;
      visibility?: "public" | "followers" | "private";
      attachments?: { name: string; type: string; url?: string }[];
      joinClusterId?: string;
    }) => {
      const post: ProblemPost = {
        id: uid("p"),
        authorId: store.currentUserId,
        postType: input.postType,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        location: input.location?.trim() || undefined,
        affectedAudience: input.affectedAudience?.trim() || undefined,
        visibility: input.visibility ?? "public",
        attachments: input.attachments,
        tags: input.tags?.length ? input.tags : [input.category],
        imageUrl: input.imageUrl,
        status: "open",
        clusterId: input.joinClusterId,
        relationType: input.joinClusterId ? "related_symptom" : undefined,
        experienceCount: 1,
        likesCount: 0,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        isDemo: false,
        createdAt: new Date().toISOString(),
      };

      setStore((prev) => {
        const nextClusters = input.joinClusterId
          ? prev.clusters.map((c) =>
              c.id === input.joinClusterId
                ? {
                    ...c,
                    updatedAt: new Date().toISOString(),
                    memberships: [
                      ...c.memberships,
                      {
                        postId: post.id,
                        relationType: "related_symptom" as const,
                        similarityScore: 0.56,
                        confidence: 0.72,
                        explanation: "User opted to link this submission to the suggested master problem.",
                        approvedByUser: true,
                      },
                    ],
                  }
                : c
            )
          : prev.clusters;

        return {
          ...prev,
          posts: [post, ...prev.posts],
          clusters: nextClusters,
          auditLogs: [
            {
              id: uid("log"),
              actorId: prev.currentUserId,
              action: input.joinClusterId ? "post.created_linked" : "post.created_independent",
              entityType: "post",
              entityId: post.id,
              note: input.joinClusterId
                ? `Linked to cluster ${input.joinClusterId} by author choice.`
                : "Published independently preserving original attribution.",
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });

      toast(
        "Problem published",
        input.joinClusterId ? "Original post saved & linked to cluster." : "Original post is now live on the feed.",
        "success"
      );

      // Persist to shared server-side database (non-blocking)
      void fetch("/api/v1/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorId: store.currentUserId,
          postType: input.postType,
          title: input.title.trim(),
          description: input.description.trim(),
          category: input.category,
          location: input.location?.trim() || undefined,
          affectedAudience: input.affectedAudience?.trim() || undefined,
          visibility: input.visibility ?? "public",
          imageUrl: input.imageUrl,
          attachments: input.attachments,
          tags: input.tags?.length ? input.tags : [input.category],
          joinClusterId: input.joinClusterId,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((payload: { data?: ProblemPost } | null) => {
          if (payload?.data?.id) {
            setStore((prev) => ({
              ...prev,
              posts: prev.posts.map((p) => (p.id === post.id ? payload.data! : p)),
            }));
          }
        })
        .catch(() => undefined);

      return post;
    },
    [store.currentUserId, toast]
  );

  const toggleLikePost = useCallback((postId: string) => {
    setStore((prev) => {
      const liked = prev.likedPostIds.includes(postId);
      return {
        ...prev,
        likedPostIds: liked ? prev.likedPostIds.filter((id) => id !== postId) : [...prev.likedPostIds, postId],
        posts: prev.posts.map((p) =>
          p.id === postId ? { ...p, likesCount: Math.max(0, p.likesCount + (liked ? -1 : 1)) } : p
        ),
      };
    });
    void fetch(`/api/v1/posts/${encodeURIComponent(postId)}/interactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "like", userId: store.currentUserId }),
    }).catch(() => undefined);
  }, [store.currentUserId]);

  const toggleExperiencePost = useCallback(
    (postId: string) => {
      setStore((prev) => {
        const active = prev.experiencedPostIds.includes(postId);
        if (!active) toast("Signal recorded", "Marked as 'I experience this too'.", "success");
        return {
          ...prev,
          experiencedPostIds: active
            ? prev.experiencedPostIds.filter((id) => id !== postId)
            : [...prev.experiencedPostIds, postId],
          posts: prev.posts.map((p) =>
            p.id === postId ? { ...p, experienceCount: Math.max(0, p.experienceCount + (active ? -1 : 1)) } : p
          ),
        };
      });
      void fetch(`/api/v1/posts/${encodeURIComponent(postId)}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "experience", userId: store.currentUserId }),
      }).catch(() => undefined);
    },
    [store.currentUserId, toast]
  );

  const toggleBookmarkPost = useCallback(
    (postId: string) => {
      setStore((prev) => {
        const saved = prev.bookmarkedPostIds.includes(postId);
        toast(saved ? "Removed from Saved" : "Saved for later");
        return {
          ...prev,
          bookmarkedPostIds: saved
            ? prev.bookmarkedPostIds.filter((id) => id !== postId)
            : [...prev.bookmarkedPostIds, postId],
          posts: prev.posts.map((p) =>
            p.id === postId ? { ...p, bookmarksCount: Math.max(0, p.bookmarksCount + (saved ? -1 : 1)) } : p
          ),
        };
      });
      void fetch(`/api/v1/posts/${encodeURIComponent(postId)}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bookmark", userId: store.currentUserId }),
      }).catch(() => undefined);
    },
    [store.currentUserId, toast]
  );

  const toggleBookmarkOpportunity = useCallback(
    (oppId: string) => {
      setStore((prev) => {
        const saved = prev.bookmarkedOpportunityIds.includes(oppId);
        toast(saved ? "Opportunity unsaved" : "Opportunity saved");
        return {
          ...prev,
          bookmarkedOpportunityIds: saved
            ? prev.bookmarkedOpportunityIds.filter((id) => id !== oppId)
            : [...prev.bookmarkedOpportunityIds, oppId],
        };
      });
    },
    [toast]
  );

  const sharePost = useCallback(
    (postId: string) => {
      const url = `${window.location.origin}/problems/${postId}`;
      navigator.clipboard?.writeText(url).catch(() => undefined);
      setStore((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p.id === postId ? { ...p, sharesCount: p.sharesCount + 1 } : p)),
      }));
      void fetch(`/api/v1/posts/${encodeURIComponent(postId)}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "share", userId: store.currentUserId }),
      }).catch(() => undefined);
      toast("Link copied", "Problem URL copied with attribution preserved.");
    },
    [store.currentUserId, toast]
  );

  const reportContent = useCallback(
    (targetType: "post" | "cluster" | "user" | "comment", targetId: string, reason: string) => {
      const text = reason.trim();
      if (text.length < 5) return;
      setStore((prev) => ({
        ...prev,
        reports: [
          { id: uid("rep"), reporterId: prev.currentUserId, targetType, targetId, reason: text, status: "open", createdAt: new Date().toISOString() },
          ...prev.reports,
        ],
      }));
      void fetch("/api/v1/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reporterId: store.currentUserId, targetType, targetId, reason: text }),
      }).catch(() => undefined);
      toast("Report submitted", "Moderators will review this content.", "success");
    },
    [store.currentUserId, toast]
  );

  const toggleFollowUser = useCallback((userId: string) => {
    setStore((prev) => {
      const following = prev.followedUserIds.includes(userId);
      return {
        ...prev,
        followedUserIds: following
          ? prev.followedUserIds.filter((id) => id !== userId)
          : [...prev.followedUserIds, userId],
        users: prev.users.map((u) =>
          u.id === userId ? { ...u, followersCount: Math.max(0, u.followersCount + (following ? -1 : 1)) } : u
        ),
      };
    });
    void fetch(`/api/v1/users/${encodeURIComponent(userId)}/follow`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ followerId: store.currentUserId }),
    }).catch(() => undefined);
  }, [store.currentUserId]);

  const toggleFollowCluster = useCallback((clusterId: string) => {
    setStore((prev) => {
      const following = prev.followedClusterIds.includes(clusterId);
      return {
        ...prev,
        followedClusterIds: following
          ? prev.followedClusterIds.filter((id) => id !== clusterId)
          : [...prev.followedClusterIds, clusterId],
        clusters: prev.clusters.map((c) =>
          c.id === clusterId ? { ...c, followersCount: Math.max(0, c.followersCount + (following ? -1 : 1)) } : c
        ),
      };
    });
  }, []);

  const toggleUpvoteProduct = useCallback((productId: string) => {
    setStore((prev) => {
      const upvoted = prev.upvotedProductIds.includes(productId);
      return {
        ...prev,
        upvotedProductIds: upvoted
          ? prev.upvotedProductIds.filter((id) => id !== productId)
          : [...prev.upvotedProductIds, productId],
        products: prev.products.map((p) =>
          p.id === productId ? { ...p, upvotesCount: Math.max(0, p.upvotesCount + (upvoted ? -1 : 1)) } : p
        ),
      };
    });
  }, []);

  const toggleWorkspaceOpportunity = useCallback(
    (oppId: string) => {
      setStore((prev) => {
        const added = prev.workspaceOpportunityIds.includes(oppId);
        toast(added ? "Removed from Workspace" : "Added to Founder Workspace", undefined, "success");
        return {
          ...prev,
          workspaceOpportunityIds: added
            ? prev.workspaceOpportunityIds.filter((id) => id !== oppId)
            : [...prev.workspaceOpportunityIds, oppId],
        };
      });
    },
    [toast]
  );

  const addComment = useCallback(
    (postId: string, body: string, parentId?: string) => {
      const text = body.trim();
      if (!text) return;
      setStore((prev) => ({
        ...prev,
        comments: [
          ...prev.comments,
          { id: uid("c"), postId, authorId: prev.currentUserId, parentId, body: text, likesCount: 0, createdAt: new Date().toISOString() },
        ],
        posts: prev.posts.map((p) => (p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p)),
      }));
      toast(parentId ? "Reply posted" : "Comment posted", undefined, "success");
      void fetch(`/api/v1/posts/${encodeURIComponent(postId)}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "comment", userId: store.currentUserId, parentId, body: text }),
      }).catch(() => undefined);
    },
    [store.currentUserId, toast]
  );

  const submitClusterDispute = useCallback(
    (input: {
      clusterId: string;
      postId?: string;
      disputeType: ClusterDispute["disputeType"];
      reason: string;
    }) => {
      const dispute: ClusterDispute = {
        id: uid("d"),
        clusterId: input.clusterId,
        postId: input.postId,
        reporterId: store.currentUserId,
        disputeType: input.disputeType,
        reason: input.reason.trim(),
        status: "open",
        createdAt: new Date().toISOString(),
      };
      setStore((prev) => ({
        ...prev,
        disputes: [dispute, ...prev.disputes],
        clusters: prev.clusters.map((c) =>
          c.id === input.clusterId ? { ...c, status: "disputed" } : c
        ),
        auditLogs: [
          {
            id: uid("log"),
            actorId: prev.currentUserId,
            action: "cluster.dispute_submitted",
            entityType: "problem_cluster",
            entityId: input.clusterId,
            note: input.reason.trim(),
            createdAt: new Date().toISOString(),
          },
          ...prev.auditLogs,
        ],
      }));
      toast("Dispute submitted", "Moderators will review this clustering decision.", "success");
      void fetch(`/api/v1/clusters/${encodeURIComponent(input.clusterId)}/disputes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterId: store.currentUserId,
          postId: input.postId,
          disputeType: input.disputeType,
          reason: input.reason.trim(),
        }),
      }).catch(() => undefined);
    },
    [store.currentUserId, toast]
  );

  const resolveDispute = useCallback(
    (disputeId: string, resolution: "resolved" | "dismissed", note: string) => {
      setStore((prev) => {
        const target = prev.disputes.find((d) => d.id === disputeId);
        return {
          ...prev,
          disputes: prev.disputes.map((d) =>
            d.id === disputeId ? { ...d, status: resolution, resolutionNote: note } : d
          ),
          clusters: target
            ? prev.clusters.map((c) => (c.id === target.clusterId ? { ...c, status: "active" } : c))
            : prev.clusters,
          auditLogs: [
            {
              id: uid("log"),
              actorId: prev.currentUserId,
              action: `dispute.${resolution}`,
              entityType: "cluster_dispute",
              entityId: disputeId,
              note,
              createdAt: new Date().toISOString(),
            },
            ...prev.auditLogs,
          ],
        };
      });
      toast(`Dispute ${resolution}`, note, "success");
      void fetch(`/api/v1/admin/disputes/${encodeURIComponent(disputeId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ moderatorId: store.currentUserId, status: resolution, note }),
      }).catch(() => undefined);
    },
    [store.currentUserId, toast]
  );

  const createExperiment = useCallback(
    (input: {
      opportunityId?: string;
      experimentType: ExperimentType;
      name: string;
      hypothesis: string;
      targetAudience: string;
      questions: string[];
      startDate: string;
      endDate: string;
    }) => {
      const exp = {
        id: uid("exp"),
        ...input,
        ownerId: store.currentUserId,
        status: "active" as const,
        metrics: {
          likes: 0,
          expressionsOfInterest: 0,
          waitlistSignups: 0,
          completedInterviews: 0,
          deposits: 0,
          actualPurchases: 0,
        },
        conclusion: "Experiment running — awaiting early signals.",
        isDemo: false,
      };
      setStore((prev) => ({ ...prev, experiments: [exp, ...prev.experiments] }));
      toast("Experiment created", "Added to your Validation Lab.", "success");
    },
    [store.currentUserId, toast]
  );

  const recordExperimentSignal = useCallback(
    (expId: string, field: keyof PlatformStore["experiments"][number]["metrics"]) => {
      setStore((prev) => ({
        ...prev,
        experiments: prev.experiments.map((e) =>
          e.id === expId ? { ...e, metrics: { ...e.metrics, [field]: e.metrics[field] + 1 } } : e
        ),
      }));
      toast("Signal logged", `Recorded +1 ${field.replace(/([A-Z])/g, " $1").toLowerCase()}.`, "success");
    },
    [toast]
  );

  const createProduct = useCallback(
    (input: {
      name: string;
      tagline: string;
      description: string;
      category: string;
      stage: ProductStage;
      clusterId?: string;
      websiteUrl?: string;
      betaOpen: boolean;
    }) => {
      const initials = input.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      setStore((prev) => ({
        ...prev,
        products: [
          {
            id: uid("pr"),
            ownerId: prev.currentUserId,
            clusterId: input.clusterId,
            name: input.name,
            tagline: input.tagline,
            description: input.description,
            category: input.category,
            stage: input.stage,
            logoInitials: initials || "PT",
            logoColor: "#6F914F",
            websiteUrl: input.websiteUrl,
            upvotesCount: 1,
            betaOpen: input.betaOpen,
            updates: [],
            isDemo: false,
            createdAt: new Date().toISOString(),
          },
          ...prev.products,
        ],
      }));
      toast("Product published", `${input.name} is now visible in Build & Launch.`, "success");
    },
    [toast]
  );

  const addProductUpdate = useCallback(
    (productId: string, title: string, body: string) => {
      setStore((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === productId
            ? {
                ...p,
                updates: [{ id: uid("pu"), title, body, createdAt: new Date().toISOString() }, ...p.updates],
              }
            : p
        ),
      }));
      toast("Update posted", "Subscribers can now see your progress.", "success");
    },
    [toast]
  );

  const sendBetaRequest = useCallback(
    (input: Omit<BetaTesterRequest, "id" | "senderId" | "status" | "createdAt">) => {
      setStore((prev) => ({
        ...prev,
        betaRequests: [
          {
            id: uid("br"),
            ...input,
            senderId: prev.currentUserId,
            status: "pending",
            createdAt: new Date().toISOString(),
          },
          ...prev.betaRequests,
        ],
      }));
      toast("Invitation sent", "Contact details stay private until accepted.", "success");
    },
    [toast]
  );

  const respondBetaRequest = useCallback(
    (id: string, status: BetaTesterRequest["status"]) => {
      setStore((prev) => ({
        ...prev,
        betaRequests: prev.betaRequests.map((r) => (r.id === id ? { ...r, status } : r)),
      }));
      toast(`Invitation ${status}`, undefined, "success");
    },
    [toast]
  );

  const sendMessage = useCallback((conversationId: string, body: string) => {
    const text = body.trim();
    if (!text) return;
    setStore((prev) => ({
      ...prev,
      conversations: prev.conversations.map((c) =>
        c.id === conversationId
          ? {
              ...c,
              updatedAt: new Date().toISOString(),
              messages: [
                ...c.messages,
                { id: uid("m"), senderId: prev.currentUserId, body: text, createdAt: new Date().toISOString() },
              ],
            }
          : c
      ),
    }));
  }, []);

  const startConversation = useCallback(
    (otherUserId: string) => {
      const existing = store.conversations.find(
        (c) => !c.isGroup && c.participantIds.includes(otherUserId) && c.participantIds.includes(store.currentUserId)
      );
      if (existing) return existing.id;
      const id = uid("cv");
      setStore((prev) => ({
        ...prev,
        conversations: [
          {
            id,
            isGroup: false,
            participantIds: [prev.currentUserId, otherUserId],
            messages: [],
            updatedAt: new Date().toISOString(),
          },
          ...prev.conversations,
        ],
      }));
      return id;
    },
    [store.conversations, store.currentUserId]
  );

  const markNotificationRead = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, isRead: true })),
    }));
    toast("All caught up", "All notifications marked as read.");
  }, [toast]);

  const createChallenge = useCallback(
    (input: {
      organisationName: string;
      orgType: PlatformStore["challenges"][number]["orgType"];
      title: string;
      description: string;
      category: string;
      visibility: "public" | "private";
      deadline: string;
    }) => {
      setStore((prev) => ({
        ...prev,
        challenges: [
          {
            id: uid("ch"),
            ...input,
            status: "open",
            submissionsCount: 0,
            verified: false,
            isDemo: false,
          },
          ...prev.challenges,
        ],
      }));
      toast("Challenge published", "Builders can now discover and respond.", "success");
    },
    [toast]
  );

  const saveResearchNote = useCallback(
    (input: { title: string; content: string; clusterId?: string; opportunityId?: string }) => {
      setStore((prev) => ({
        ...prev,
        researchNotes: [
          {
            id: uid("rn"),
            ownerId: prev.currentUserId,
            title: input.title,
            content: input.content,
            clusterId: input.clusterId,
            opportunityId: input.opportunityId,
            updatedAt: new Date().toISOString(),
          },
          ...prev.researchNotes,
        ],
      }));
      toast("Research note saved", undefined, "success");
    },
    [toast]
  );

  const refreshFromServer = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/store", { cache: "no-store" });
      if (!res.ok) return;
      const payload = (await res.json()) as { data?: { store?: PlatformStore } };
      if (payload?.data?.store?.posts?.length) {
        setStore(payload.data.store);
      }
    } catch {
      // Keep existing client state
    }
  }, []);

  const resetDemoData = useCallback(() => {
    setStore(INITIAL_STORE);
    window.localStorage.removeItem(STORAGE_KEY);
    void fetch("/api/v1/admin/reset", { method: "POST" }).catch(() => undefined);
    toast("Demo data reset", "Restored the original seeded dataset on server and client.", "success");
  }, [toast]);

  return (
    <StoreContext.Provider
      value={{
        store,
        currentUser,
        isHydrated,
        isAuthenticated,
        toasts,
        toast,
        dismissToast,
        loginAsDemo,
        signUpDemo,
        logout,
        updateProfile,
        createPost,
        toggleLikePost,
        toggleExperiencePost,
        toggleBookmarkPost,
        sharePost,
        reportContent,
        toggleBookmarkOpportunity,
        toggleFollowUser,
        toggleFollowCluster,
        toggleUpvoteProduct,
        toggleWorkspaceOpportunity,
        addComment,
        submitClusterDispute,
        resolveDispute,
        createExperiment,
        recordExperimentSignal,
        createProduct,
        addProductUpdate,
        sendBetaRequest,
        respondBetaRequest,
        sendMessage,
        startConversation,
        markNotificationRead,
        markAllNotificationsRead,
        createChallenge,
        saveResearchNote,
        refreshFromServer,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
