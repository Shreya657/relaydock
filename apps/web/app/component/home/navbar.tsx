"use client";

import Link from "next/link";
import { Radio, BookOpen, ArrowRight  } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { UserButton } from "../userButton";
import { LuGithub } from 'react-icons/lu';   
import { RelayDockLogo } from "../logo";

export function Navbar() {
  const { data: session, isPending } = authClient.useSession();

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-900/90 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        {/* Brand */}
        {/* <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 transition group-hover:border-emerald-400/60">
            <Radio className="h-4 w-4" />
          </div>
          <span className="font-mono text-base font-bold tracking-tight text-zinc-100">
            RelayDock
          </span>
        </Link> */}
        <RelayDockLogo/>

        {/* Center Links */}
        <nav className="hidden items-center gap-7 text-xs font-medium text-zinc-400 md:flex">
          <a href="#features" className="transition hover:text-zinc-100">
            Features
          </a>
          <a href="#architecture" className="transition hover:text-zinc-100">
            Architecture
          </a>
          <a href="#comparison" className="transition hover:text-zinc-100">
            Comparison
          </a>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 text-zinc-200 transition hover:text-emerald-400"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            Docs
          </Link>
          <a
            href="https://github.com/Shreya657/relaydock"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 transition hover:text-zinc-100"
          >
            <LuGithub className="h-3.5 w-3.5" />
            GitHub
          </a>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white md:hidden"
          >
            <BookOpen className="h-3.5 w-3.5 text-emerald-400" />
            Docs
          </Link>

          {isPending ? (
            <div className="h-8 w-28 animate-pulse rounded-lg bg-zinc-900" />
          ) : session ? (
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300"
              >
                Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <UserButton />
            </div>
          ) : (
            <>
              <Link
                href="/sign-in"
                className="hidden rounded-lg border border-zinc-800 bg-zinc-900/60 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-zinc-700 hover:text-white sm:inline-flex"
              >
                Sign in →
              </Link>
              <Link
                href="/sign-up"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-300"
              >
                Start building →
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}