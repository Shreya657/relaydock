import React from "react";
import { cn } from "@/lib/utils";

interface RelayDockLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function RelayDockLogo({ collapsed = false, className }: RelayDockLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/25 ">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-4.5 w-4.5 text-emerald-400"
        >
          <path
            d="M6.5 8.5C6.5 6.01472 8.51472 4 11 4H15.5C17.9853 4 20 6.01472 20 8.5C20 10.9853 17.9853 13 15.5 13H12"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M4 16H11.5L15.5 20"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle
            cx="11.5"
            cy="13"
            r="2.25"
            fill="#0a0a0a"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle cx="16.5" cy="20" r="1.75" fill="currentColor" />
        </svg>
      </div>

      {!collapsed && (
        <span className="font-mono text-lg font-bold tracking-tight text-white whitespace-nowrap">
          Relay<span className="text-emerald-400">Dock</span>
        </span>
      )}
    </div>
  );
}