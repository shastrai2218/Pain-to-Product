"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Check, Mail, Sparkles } from "lucide-react";
import { BrandLogo } from "@/components/logo";
import { Badge, Button, Card } from "@/components/ui";
import { useStore } from "@/lib/store";
import { createSupabaseBrowserClient, isSupabaseBrowserConfigured } from "@/lib/supabase/browser";
import type { UserRole } from "@/lib/types";

const ROLES: { id: UserRole; label: string; desc: string }[] = [
  { id: "contributor", label: "Problem Contributor", desc: "Share real-world friction & validate solutions." },
  { id: "founder", label: "Founder / Entrepreneur", desc: "Discover clusters, test demand & launch MVPs." },
  { id: "developer", label: "Developer / Builder", desc: "Build practical products linked to verified pain." },
  { id: "researcher", label: "Researcher", desc: "Synthesize evidence, root causes & field notes." },
  { id: "organisation", label: "Organisation", desc: "Run public or private civic innovation challenges." },
];

export default function AuthPage() {
  const router = useRouter();
  const { store, loginAsDemo, signUpDemo, toast } = useStore();
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "onboarding">("login");

  const [email, setEmail] = useState("aarav@example.demo");
  const [password, setPassword] = useState("demo-password");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [location, setLocation] = useState("");
  const [role, setRole] = useState<UserRole>("founder");
  const [interests, setInterests] = useState<string[]>(["infrastructure", "agriculture"]);

  const toggleInterest = (slug: string) => {
    setInterests((prev) =>
      prev.includes(slug) ? prev.filter((x) => x !== slug) : [...prev, slug]
    );
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        toast("Sign in failed", error.message, "error");
        return;
      }
      toast("Signed in", "Authenticated with Supabase Auth.", "success");
      router.push("/home");
      return;
    }
    loginAsDemo(email);
    router.push("/home");
  };

  const handleGoogleLogin = async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/home` },
      });
      if (error) toast("Google sign-in failed", error.message, "error");
      return;
    }
    loginAsDemo("aarav@example.demo");
    router.push("/home");
  };

  const handleSignupStart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/home`,
          data: { full_name: name.trim() },
        },
      });
      if (error) {
        toast("Sign up failed", error.message, "error");
        return;
      }
      toast("Check your email", "Verification link sent via Supabase Auth.", "success");
    }
    setMode("onboarding");
  };

  const finishOnboarding = () => {
    signUpDemo({
      name: name || "New Builder",
      username: username || name.toLowerCase().replace(/[^a-z0-9]/g, "_"),
      email: email || "builder@example.demo",
      role,
      location,
      interests,
    });
    router.push("/home");
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F6F3] px-4 py-10">
      <div className="mb-6">
        <Link href="/">
          <BrandLogo size={30} />
        </Link>
      </div>

      <Card className="w-full max-w-md p-6 sm:p-7">
        {mode === "login" && (
          <>
            <h1 className="text-xl font-semibold text-[#17211B]">Sign in to Pain-to-Product</h1>
            <p className="mt-1 text-xs text-[#68746B]">
              {isSupabaseBrowserConfigured()
                ? "Live Supabase Auth enabled."
                : "Local demo authentication — add Supabase keys in .env.local for live auth."}
            </p>
            <form onSubmit={handleLogin} className="mt-5 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#17211B]">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
                  required
                />
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-medium text-[#17211B]">Password</label>
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-[11px] text-[#6F914F] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
                  required
                />
              </div>
              <Button type="submit" className="w-full" size="lg">
                Sign in <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="my-4 flex items-center gap-3 text-[11px] text-[#68746B]">
              <div className="h-px flex-1 bg-[#DDE4DA]" /> OR <div className="h-px flex-1 bg-[#DDE4DA]" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={handleGoogleLogin}
            >
              {isSupabaseBrowserConfigured()
                ? "Continue with Google"
                : "Continue with Google (Demo Flow)"}
            </Button>

            <p className="mt-5 text-center text-xs text-[#68746B]">
              New here?{" "}
              <button
                onClick={() => setMode("signup")}
                className="font-semibold text-[#17211B] hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </p>
          </>
        )}

        {mode === "signup" && (
          <>
            <h1 className="text-xl font-semibold text-[#17211B]">Create your account</h1>
            <p className="mt-1 text-xs text-[#68746B]">
              Join contributors, founders, developers, and researchers.
            </p>
            <form onSubmit={handleSignupStart} className="mt-5 space-y-3">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
                required
              />
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Username (optional)"
                className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
                required
              />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-[#DDE4DA] bg-[#F5F6F3]/60 px-3.5 py-2 text-sm outline-none focus:border-[#6F914F] focus:bg-white"
                required
              />
              <Button type="submit" className="w-full" size="lg">
                Continue to Onboarding <ArrowRight className="h-4 w-4" />
              </Button>
            </form>
            <p className="mt-5 text-center text-xs text-[#68746B]">
              Already have an account?{" "}
              <button
                onClick={() => setMode("login")}
                className="font-semibold text-[#17211B] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </p>
          </>
        )}

        {mode === "forgot" && (
          <>
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-[#EDF0EB] text-[#6F914F]">
              <Mail className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-semibold text-[#17211B]">Reset password</h1>
            <p className="mt-1 text-xs text-[#68746B]">
              In production this sends a Supabase Auth / email verification link.
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const supabase = createSupabaseBrowserClient();
                if (supabase) {
                  const { error } = await supabase.auth.resetPasswordForEmail(email, {
                    redirectTo: `${window.location.origin}/auth`,
                  });
                  if (error) {
                    toast("Reset failed", error.message, "error");
                    return;
                  }
                  toast("Reset email sent", `Check ${email} for the password reset link.`, "success");
                } else {
                  toast("Reset link simulated", `Demo mode: no email sent to ${email}.`, "success");
                }
                setMode("login");
              }}
              className="mt-4 space-y-3"
            >
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-sm outline-none focus:border-[#6F914F]"
                required
              />
              <Button type="submit" className="w-full">Send reset link</Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setMode("login")}>
                Back to sign in
              </Button>
            </form>
          </>
        )}

        {mode === "onboarding" && (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Badge variant="lime"><Sparkles className="h-3 w-3" /> Personalise Feed</Badge>
            </div>
            <h1 className="text-xl font-semibold text-[#17211B]">How will you use Pain-to-Product?</h1>
            <div className="space-y-2">
              {ROLES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setRole(r.id)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    role === r.id
                      ? "border-[#6F914F] bg-[#F4F9EB]"
                      : "border-[#DDE4DA] bg-white hover:bg-[#F5F6F3]"
                  }`}
                >
                  <div>
                    <div className="text-xs font-semibold text-[#17211B]">{r.label}</div>
                    <div className="text-[11px] text-[#68746B]">{r.desc}</div>
                  </div>
                  {role === r.id && <Check className="h-4 w-4 text-[#6F914F]" />}
                </button>
              ))}
            </div>

            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (optional, e.g., Pune, Maharashtra)"
              className="w-full rounded-xl border border-[#DDE4DA] px-3.5 py-2 text-xs outline-none focus:border-[#6F914F]"
            />

            <div>
              <div className="mb-1.5 text-xs font-medium text-[#17211B]">Select interests</div>
              <div className="flex flex-wrap gap-1.5">
                {store.categories.map((cat) => {
                  const active = interests.includes(cat.slug);
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => toggleInterest(cat.slug)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                        active ? "bg-[#17211B] text-white" : "bg-[#EDF0EB] text-[#68746B]"
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={finishOnboarding}
                className="text-xs text-[#68746B] hover:underline cursor-pointer"
              >
                Skip optional steps
              </button>
              <Button onClick={finishOnboarding}>
                Finish & enter feed <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
