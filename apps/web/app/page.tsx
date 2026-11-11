"use client";

import Link from "next/link";
import { authClient } from "@/lib/auth-client";
import { ArrowRight, LogIn, LogOut, UserPlus, Zap } from "lucide-react";
import { UserButton } from "./component/userButton";

export default function Home() {
  const { data: session, isPending } = authClient.useSession();

  const handleSignOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.reload();
        },
      },
    });
  };

  return (
    <main className="relative min-h-screen overflow-hidden bg-zinc-950 text-white selection:bg-emerald-400 selection:text-black">
      {/* Background Subtle Grid Accent */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#27272a15_1px,transparent_1px),linear-gradient(to_bottom,#27272a15_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

      <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 pt-20 text-center">
        
        {/* Top Badge */}
        <div className="mb-6 inline-flex animate-fade-in items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/60 px-4 py-1.5 text-xs text-zinc-400 backdrop-blur-sm">
          <Zap className="h-3.5 w-3.5 text-emerald-400" />
          <span>High-Throughput Webhook Engine</span>
        </div>

        {/* Hero Title */}
        <h1 className="text-5xl font-extrabold tracking-tight sm:text-6xl md:text-7xl">
          Deliver Webhooks with <br />
          <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
            Guaranteed Speed & Security
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mt-6 max-w-2xl text-base text-zinc-400 sm:text-lg transition-all duration-700">
          RelayDock provides row-level queue polling, automatic exponential retries, 
          HMAC signature verification, and real-time delivery inspection.
        </p>

        {/* CTA Button Group */}
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          {isPending ? (
            <div className="h-12 w-36 animate-pulse rounded-xl bg-zinc-800" />
          ) : session ? (
            <>
              <Link
                href="/dashboard"
                className="group inline-flex items-center gap-2 rounded-xl bg-emerald-400 px-6 py-3.5 text-sm font-semibold text-black transition-all hover:bg-emerald-300 hover:shadow-lg hover:shadow-emerald-400/20 active:scale-95"
              >
                Go to Dashboard
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <button
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-3.5 text-sm font-semibold text-zinc-300 transition hover:border-red-900/50 hover:bg-red-950/20 hover:text-red-400 active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </button>
              <UserButton/>
            </>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-black transition-all hover:bg-zinc-200 hover:shadow-lg hover:shadow-white/10 active:scale-95"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Link>

              <Link
                href="/sign-up"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 px-6 py-3.5 text-sm font-semibold text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800/60 active:scale-95"
              >
                <UserPlus className="h-4 w-4" />
                Create Account
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
}