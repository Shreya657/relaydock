import React from "react";
import { cn } from "@/lib/utils";

interface RelayDockLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function RelayDockLogo({ collapsed = false, className }: RelayDockLogoProps) {
  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 border border-emerald-500/20">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-5 w-5 text-emerald-400"
        >
          <path
            d="M12 7.5L8 14.5H16L12 7.5Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
            className="opacity-40"
          />
          <path
            d="M12 4.5V11"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M5 16.5L10 13.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M19 16.5L14 13.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M8.5 4.5C10 3.5 14 3.5 15.5 4.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M3.5 11C3 13 4.5 16.5 6 18"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M18 18C19.5 16.5 21 13 20.5 11"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="12" cy="4.5" r="1.5" fill="currentColor" />
          <circle cx="5" cy="16.5" r="1.5" fill="currentColor" />
          <circle cx="19" cy="16.5" r="1.5" fill="currentColor" />
          
          <circle cx="12" cy="12.5" r="1" fill="#0a0a0a" stroke="currentColor" strokeWidth="1.5" />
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