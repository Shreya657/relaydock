"use client";

import React, { useEffect, useState } from "react";

export interface DocNavGroup {
  group: string;
  items: { id: string; label: string }[];
}

export const DOC_NAV_GROUPS: DocNavGroup[] = [
  {
    group: "Overview",
    items: [
      { id: "introduction", label: "What is RelayDock?" },
      { id: "how-it-works", label: "How It Works" },
      { id: "quickstart", label: "5-Minute Quickstart" },
    ],
  },
  {
    group: "Integration Modes",
    items: [
      { id: "authentication", label: "Authentication & Projects" },
      { id: "publish-events", label: "Publishing Events (API / SDK / CLI)" },
      { id: "inbound-tunnel", label: "Inbound Tunnel & Localhost" },
      { id: "cli-reference", label: "CLI Command Reference" },
    ],
  },
  {
    group: "Security & Reliability",
    items: [
      { id: "hmac-verification", label: "HMAC-SHA256 Signatures" },
      { id: "retries-dlq", label: "Retries, Backoff & DLQ" },
      { id: "circuit-breakers-ssrf", label: "Circuit Breakers & SSRF Guard" },
      { id: "api-status-codes", label: "HTTP Status & Headers" },
    ],
  },
];

export function DocsSidebar() {
  const [activeId, setActiveId] = useState<string>("introduction");

  useEffect(() => {
    const allIds = DOC_NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id));
    const elements = allIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((e) => e.isIntersecting);
        if (visible?.target?.id) {
          setActiveId(visible.target.id);
        }
      },
      { rootMargin: "-90px 0px -65% 0px", threshold: 0.1 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Mobile Horizontal Quick-Jump Bar */}
      <div className="mb-6 flex gap-2 overflow-x-auto border-b border-zinc-800 pb-3 lg:hidden">
        {DOC_NAV_GROUPS.flatMap((g) => g.items).map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`shrink-0 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition ${
              activeId === item.id
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-zinc-800 bg-zinc-900/60 text-zinc-400"
            }`}
          >
            {item.label}
          </a>
        ))}
      </div>

      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:col-span-3 lg:block">
        <nav className="sticky top-24 space-y-6">
          {DOC_NAV_GROUPS.map((section) => (
            <div key={section.group} className="space-y-1.5">
              <p className="px-3 font-mono text-[10px] font-semibold uppercase tracking-widest text-zinc-500">
                {section.group}
              </p>
              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      onClick={() => setActiveId(item.id)}
                      className={`block rounded-lg border-l-2 px-3 py-1.5 text-xs font-medium transition ${
                        isActive
                          ? "border-l-emerald-400 bg-zinc-900/90 text-emerald-300"
                          : "border-l-transparent text-zinc-400 hover:bg-zinc-900/40 hover:text-zinc-200"
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}