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
  Zap,
  ChevronLeft,
  ChevronRight,
  Radio
} from "lucide-react";
import { RelayDockLogo } from "../logo";

const navigation = [
  { name: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { name: "Projects", href: "/projects", icon: FolderKanban },
  { name: "API Keys", href: "/api-keys", icon: KeyRound },
  { name: "Endpoints", href: "/endpoints", icon: Webhook },
  { name: "Events & Logs", href: "/events", icon: Activity },
  {name:"Inbound Tunnel", href:"/inbound", icon:Radio}
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "relative flex h-screen flex-col border-r border-zinc-800 bg-zinc-950 py-6 text-zinc-300 font-mono transition-all duration-300 select-none",
        collapsed ? "w-16 px-2" : "w-64 px-4"
      )}
    >
      {/* Minimize / Expand Toggle Button */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-7 z-20 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
        title={collapsed ? "Expand sidebar" : "Minimize sidebar"}
      >
        {collapsed ? (
          <ChevronRight className="h-3.5 w-3.5" />
        ) : (
          <ChevronLeft className="h-3.5 w-3.5" />
        )}
      </button>

      {/* Brand Header */}
      {/* <div className={cn("flex items-center gap-2 pb-6", collapsed ? "justify-center px-0" : "px-3")}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <Zap className="h-4 w-4" />
        </div>
        {!collapsed && (
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
            RelayDock
          </span>
        )}
      </div> */}
<Link href="/">
      <div className={cn("flex items-center pb-6", collapsed ? "justify-center px-0" : "px-3")}>
  <RelayDockLogo collapsed={collapsed} />
</div>
</Link>

      {/* Scrollable Navigation Area */}
      <nav className="flex-1 space-y-1 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-zinc-800 scrollbar-track-transparent">
        {navigation.map((item) => {
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.name}
              href={item.href}
              title={collapsed ? item.name : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg py-2.5 text-xs font-medium transition-colors",
                collapsed ? "justify-center px-0" : "px-3",
                isActive
                  ? "bg-zinc-800/80 text-emerald-400 border border-zinc-700/50"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
              )}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && (
                <span className="truncate">{item.name}</span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer Details */}
      <div className={cn("border-t border-zinc-800 pt-4 text-[10px] text-zinc-500", collapsed && "text-center")}>
        {collapsed ? "v1.0" : "RelayDock Engine v1.0.0"}
      </div>
    </aside>
  );
}