"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FolderKanban,
  KeyRound,
  Webhook,
  Activity,
  ChevronLeft,
  ChevronRight,
  Radio,
  X,
} from "lucide-react";
import { RelayDockLogo } from "../logo";

const navigation = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "API Keys", href: "/api-keys", icon: KeyRound },
  { name: "Endpoints", href: "/endpoints", icon: Webhook },
  { name: "Events & Logs", href: "/events", icon: Activity },
  { name: "Inbound Tunnel", href: "/inbound", icon: Radio },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  // On mobile drawer, always render expanded labels even if desktop sidebar was collapsed
  const isCollapsedDesktop = collapsed;

  const renderNavContent = (isMobileDrawer: boolean) => {
    const hideText = !isMobileDrawer && isCollapsedDesktop;

    return (
      <>
        {/* Brand Header */}
        <div
          className={cn(
            "flex items-center justify-between pb-6",
            hideText ? "justify-center px-0" : "px-3"
          )}
        >
          <Link href="/" onClick={onCloseMobile}>
            <RelayDockLogo collapsed={hideText} />
          </Link>

          {isMobileDrawer && onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Scrollable Navigation Area */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
          {navigation.map((item) => {
            const isActive =
              pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onCloseMobile}
                title={hideText ? item.name : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg py-2.5 text-xs font-medium transition-colors",
                  hideText ? "justify-center px-0" : "px-3",
                  isActive
                    ? "border border-zinc-700/50 bg-zinc-800/80 text-emerald-400"
                    : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {!hideText && <span className="truncate">{item.name}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Footer Details */}
        <div
          className={cn(
            "border-t border-zinc-800 pt-4 text-[10px] text-zinc-500",
            hideText && "text-center"
          )}
        >
          {hideText ? "v1.0" : "RelayDock Engine v1.0.0"}
        </div>
      </>
    );
  };

  return (
    <>
      {/* Desktop Persistent Sidebar (md+) */}
      <aside
        className={cn(
          "relative hidden h-dvh shrink-0 select-none flex-col border-r border-zinc-800 bg-zinc-950 py-6 font-mono text-zinc-300 transition-all duration-300 md:flex",
          collapsed ? "w-16 px-2" : "w-64 px-4"
        )}
      >
        {/* Minimize / Expand Toggle Button */}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-7 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {renderNavContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer (<md) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />

          {/* Drawer Panel */}
          <aside className="relative z-10 flex h-dvh w-64 max-w-[80vw] select-none flex-col border-r border-zinc-800 bg-zinc-950 px-4 py-6 font-mono text-zinc-300 shadow-2xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}