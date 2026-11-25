"use client";

import React, { useState } from "react";
import { Check, Copy, Terminal, Code2, Globe } from "lucide-react";

export interface CodeTabOption {
  id: "api" | "sdk" | "cli" | "mcp" | string;
  label: string;
  language: string;
  code: string;
}

export function SingleCodeBlock({
  code,
  language = "bash",
  filename,
}: {
  code: string;
  language?: string;
  filename?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#09090b]">
      <div className="flex items-center justify-between border-b border-zinc-800/80 bg-zinc-900/50 px-4 py-2">
        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-400">
          <span className="uppercase text-emerald-400">{language}</span>
          {filename && (
            <>
              <span className="text-zinc-700">•</span>
              <span className="text-zinc-300">{filename}</span>
            </>
          )}
        </div>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-100"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-zinc-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function MultiModeCodeTabs({
  tabs,
  title,
}: {
  tabs: CodeTabOption[];
  title?: string;
}) {
  const [activeId, setActiveId] = useState<CodeTabOption["id"]>(tabs[0]?.id ?? "api");
  const [copied, setCopied] = useState(false);

  const current = tabs.find((t) => t.id === activeId) ?? tabs[0];

  const handleCopy = () => {
    if (!current) return;
    navigator.clipboard.writeText(current.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const getIcon = (id: CodeTabOption["id"]) => {
    if (id === "api") return <Globe className="h-3.5 w-3.5" />;
    if (id === "sdk") return <Code2 className="h-3.5 w-3.5" />;
    return <Terminal className="h-3.5 w-3.5" />;
  };

  if (!current) return null;

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-800 bg-[#09090b] shadow-lg shadow-black/40">
      {/* Header Bar with 3-Way Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800/90 bg-zinc-900/60 px-3 py-2">
        <div className="flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-950 p-0.5">
          {tabs.map((tab) => {
            const isActive = tab.id === current.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveId(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 font-mono text-xs font-medium transition ${
                  isActive
                    ? "bg-emerald-400/15 text-emerald-300 shadow-sm ring-1 ring-emerald-500/30"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {getIcon(tab.id)}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {title && (
            <span className="hidden font-mono text-[11px] text-zinc-500 sm:inline">
              {title}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition hover:border-zinc-700 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      {/* Code Viewport */}
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-zinc-200 sm:text-[13px]">
        <code>{current.code}</code>
      </pre>
    </div>
  );
}