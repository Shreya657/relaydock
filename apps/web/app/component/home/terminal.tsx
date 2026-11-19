"use client";

import { useEffect, useRef, useState } from "react";

const TERMINAL_LINES = [
  {
    type: "command",
    text: "$ relaydock listen --source src_7a40295f38 --forward http://localhost:3000/webhooks",
  },
  {
    type: "step",
    symbol: "✦",
    text: "Connecting to RelayDock SSE stream...",
  },
  {
    type: "step",
    symbol: "✦",
    text: "Capturing inbound payload [payment.captured]...",
  },
  {
    type: "step",
    symbol: "✦",
    text: "Persisting raw event & headers to Postgres [id: cmwl7e]",
  },
  {
    type: "step",
    symbol: "✦",
    text: "Forwarding to localhost:3000/webhooks... done (18ms)",
  },
  {
    type: "success",
    symbol: "✓",
    text: "Delivered with 200 OK — logged & replayable",
  },
  {
    type: "link",
    symbol: "↗",
    text: "https://api.relaydock.dev/in/src_7a40295f38",
  },
] as const;

export function TerminalShowcase() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [visibleCount, setVisibleCount] = useState(0);
  const [hasTriggered, setHasTriggered] = useState(false);

  // Trigger animation when scrolled into view
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasTriggered) {
          setHasTriggered(true);
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasTriggered]);

  // Reveal lines sequentially once triggered
  useEffect(() => {
    if (!hasTriggered) return;

    const interval = setInterval(() => {
      setVisibleCount((prev) => {
        if (prev >= TERMINAL_LINES.length) {
          clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 380);

    return () => clearInterval(interval);
  }, [hasTriggered]);

  return (
    <div ref={containerRef} className="relative mx-auto mt-16 max-w-4xl">
      {/* Soft Ambient Glow Behind Terminal */}
      <div className="pointer-events-none absolute -inset-x-8 top-1/2 h-44 -translate-y-1/2 rounded-full bg-emerald-500/15 blur-3xl" />

      {/* Outer Frame with Subtle Corner Brackets */}
      <div className="relative rounded-2xl border border-zinc-800/80 bg-zinc-950/80 p-1.5 shadow-2xl shadow-black">
        <span className="pointer-events-none absolute -left-1.5 -top-1.5 h-3 w-3 border-l border-t border-zinc-600/80" />
        <span className="pointer-events-none absolute -right-1.5 -top-1.5 h-3 w-3 border-r border-t border-zinc-600/80" />
        <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 h-3 w-3 border-b border-l border-zinc-600/80" />
        <span className="pointer-events-none absolute -bottom-1.5 -right-1.5 h-3 w-3 border-b border-r border-zinc-600/80" />

        {/* Inner Terminal Card */}
        <div className="overflow-hidden rounded-xl border border-zinc-800/90 bg-[#09090b]/95 backdrop-blur-sm">
          {/* Minimal Header Bar */}
          <div className="flex items-center justify-between border-b border-zinc-800/70 bg-zinc-900/40 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
              <span className="h-2.5 w-2.5 rounded-full bg-zinc-700" />
            </div>

            <span className="font-mono text-[11px] font-medium tracking-[0.2em] text-zinc-500">
              RELAYDOCK
            </span>

            <span className="font-mono text-[11px] text-zinc-600">⌘ K</span>
          </div>

          {/* Centered Sequential Terminal Output */}
          <div className="flex min-h-[290px] flex-col items-center justify-center px-6 py-10 text-center font-mono text-xs leading-relaxed sm:text-[13px]">
            <div className="space-y-3">
              {TERMINAL_LINES.map((line, index) => {
                const isVisible = index < visibleCount;

                if (line.type === "command") {
                  return (
                    <p
                      key={index}
                      className={`text-zinc-200 transition-all duration-500 ${
                        isVisible
                          ? "translate-y-0 opacity-100"
                          : "translate-y-2 opacity-0"
                      }`}
                    >
                      {line.text}
                    </p>
                  );
                }

                if (line.type === "step") {
                  return (
                    <p
                      key={index}
                      className={`text-zinc-400 transition-all duration-500 ${
                        isVisible
                          ? "translate-y-0 opacity-100"
                          : "translate-y-2 opacity-0"
                      }`}
                    >
                      <span className="mr-2 text-emerald-400">{line.symbol}</span>
                      {line.text}
                    </p>
                  );
                }

                if (line.type === "success") {
                  return (
                    <p
                      key={index}
                      className={`text-emerald-400 transition-all duration-500 ${
                        isVisible
                          ? "translate-y-0 opacity-100"
                          : "translate-y-2 opacity-0"
                      }`}
                    >
                      <span className="mr-2">{line.symbol}</span>
                      {line.text}
                    </p>
                  );
                }

                return (
                  <p
                    key={index}
                    className={`text-emerald-300/90 transition-all duration-500 ${
                      isVisible
                        ? "translate-y-0 opacity-100"
                        : "translate-y-2 opacity-0"
                    }`}
                  >
                    <span className="mr-2">{line.symbol}</span>
                    {line.text}
                  </p>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}