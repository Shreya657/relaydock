"use client";

import React, { useState } from "react";
import {
  User,
  LayoutDashboard,
  Server,
  Database,
  Cpu,
  ShieldCheck,
  Radio,
  Terminal,
  Globe,
  Webhook,
} from "lucide-react";

type FlowPreset = "all" | "outbound" | "inbound" | "dashboard";

interface ArchNode {
  id: string;
  title: string;
  subtitle: string;
  x: number; // center X in 1240x680 viewBox
  y: number; // center Y in 1240x680 viewBox
  icon: React.ElementType;
  accent: "emerald" | "amber";
  flows: Exclude<FlowPreset, "all">[];
}

interface ArchEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  labelX: number;
  labelY: number;
  path: string;
  accent: "emerald" | "amber";
  flows: Exclude<FlowPreset, "all">[];
}

const NODES: ArchNode[] = [
  // Top Row: User & Control Plane (y = 85)
  {
    id: "developer",
    title: "Developer / App",
    subtitle: "SDK, API & Browser",
    x: 125,
    y: 85,
    icon: User,
    accent: "emerald",
    flows: ["outbound", "dashboard"],
  },
  {
    id: "dashboard",
    title: "Next.js Console",
    subtitle: "Logs, Replay & Keys",
    x: 425,
    y: 85,
    icon: LayoutDashboard,
    accent: "emerald",
    flows: ["dashboard"],
  },
  {
    id: "api",
    title: "Fastify Core API",
    subtitle: "Auth, Ingress & Queue",
    x: 745,
    y: 85,
    icon: Server,
    accent: "emerald",
    flows: ["outbound", "inbound", "dashboard"],
  },
  {
    id: "postgres",
    title: "PostgreSQL + Redis",
    subtitle: "Events & Attempt Logs",
    x: 1095,
    y: 235,
    icon: Database,
    accent: "emerald",
    flows: ["outbound", "inbound", "dashboard"],
  },

  // Bottom-Left Zone: Inbound Tunnel Engine (x = 185 & 485)
  {
    id: "provider",
    title: "Stripe / Razorpay",
    subtitle: "POST /in/:sourceToken",
    x: 185,
    y: 380,
    icon: Webhook,
    accent: "amber",
    flows: ["inbound"],
  },
  {
    id: "sse",
    title: "EventEmitter SSE",
    subtitle: "Zero-Polling Stream",
    x: 185,
    y: 575,
    icon: Radio,
    accent: "amber",
    flows: ["inbound"],
  },
  {
    id: "cli",
    title: "@relaydock/cli",
    subtitle: "localhost:3000 Forward",
    x: 485,
    y: 575,
    icon: Terminal,
    accent: "amber",
    flows: ["inbound"],
  },

  // Bottom-Right Zone: Outbound Worker Pool (x = 765)
  {
    id: "worker",
    title: "Delivery Worker",
    subtitle: "Atomic Row Claiming",
    x: 765,
    y: 380,
    icon: Cpu,
    accent: "emerald",
    flows: ["outbound"],
  },
  {
    id: "guard",
    title: "SSRF & HMAC Guard",
    subtitle: "Breaker + SHA-256 Sign",
    x: 765,
    y: 575,
    icon: ShieldCheck,
    accent: "emerald",
    flows: ["outbound"],
  },
  {
    id: "receiver",
    title: "Customer Endpoint",
    subtitle: "2xx ACK or Retry",
    x: 1095,
    y: 495,
    icon: Globe,
    accent: "emerald",
    flows: ["outbound"],
  },
];

const EDGES: ArchEdge[] = [
  // Developer -> Dashboard (clear horizontal gap x=229..321)
  {
    id: "dev-dash",
    from: "developer",
    to: "dashboard",
    label: "Manage",
    labelX: 275,
    labelY: 85,
    path: "M 229 85 L 321 85",
    accent: "emerald",
    flows: ["dashboard"],
  },
  // Dashboard -> API (clear horizontal gap x=529..641)
  {
    id: "dash-api",
    from: "dashboard",
    to: "api",
    label: "Logs & Replay",
    labelX: 585,
    labelY: 85,
    path: "M 529 85 L 641 85",
    accent: "emerald",
    flows: ["dashboard"],
  },
  // Developer -> API (routed cleanly underneath at y=162)
  {
    id: "dev-api",
    from: "developer",
    to: "api",
    label: "POST /v1/events",
    labelX: 425,
    labelY: 162,
    path: "M 125 127 L 125 162 L 690 162 L 690 127",
    accent: "emerald",
    flows: ["outbound"],
  },
  // API -> Postgres + Redis
  {
    id: "api-pg",
    from: "api",
    to: "postgres",
    label: "Persist & Queue",
    labelX: 965,
    labelY: 85,
    path: "M 849 85 L 1095 85 L 1095 193",
    accent: "emerald",
    flows: ["outbound", "inbound", "dashboard"],
  },
  // Provider -> API Ingress (routed at y=222)
  {
    id: "prov-api",
    from: "provider",
    to: "api",
    label: "POST /in/:token",
    labelX: 430,
    labelY: 222,
    path: "M 185 338 L 185 222 L 725 222 L 725 127",
    accent: "amber",
    flows: ["inbound"],
  },
  // API -> EventEmitter SSE (routed at y=274 down to x=315 corridor)
  {
    id: "api-sse",
    from: "api",
    to: "sse",
    label: "Emit Event",
    labelX: 485,
    labelY: 274,
    path: "M 755 127 L 755 274 L 325 274 L 325 545 L 289 545",
    accent: "amber",
    flows: ["inbound"],
  },
  // SSE -> CLI (clear horizontal gap x=289..381)
  {
    id: "sse-cli",
    from: "sse",
    to: "cli",
    label: "SSE Push",
    labelX: 335,
    labelY: 590,
    path: "M 289 590 L 381 590",
    accent: "amber",
    flows: ["inbound"],
  },
  // CLI -> API /ack (routed straight up x=485 to y=322 then into API)
  {
    id: "cli-api",
    from: "cli",
    to: "api",
    label: "POST /ack (ms)",
    labelX: 555,
    labelY: 322,
    path: "M 485 533 L 485 322 L 665 322 L 665 127",
    accent: "amber",
    flows: ["inbound"],
  },
  // Postgres/Redis -> Worker
  {
    id: "pg-worker",
    from: "postgres",
    to: "worker",
    label: "Claim Job",
    labelX: 955,
    labelY: 380,
    path: "M 1035 277 L 1035 380 L 869 380",
    accent: "emerald",
    flows: ["outbound"],
  },
  // Worker -> SSRF & HMAC Guard
  {
    id: "worker-guard",
    from: "worker",
    to: "guard",
    label: "Sign & Validate",
    labelX: 765,
    labelY: 478,
    path: "M 765 422 L 765 533",
    accent: "emerald",
    flows: ["outbound"],
  },
  // Guard -> Customer Endpoint
  {
    id: "guard-recv",
    from: "guard",
    to: "receiver",
    label: "HMAC Webhook",
    labelX: 945,
    labelY: 575,
    path: "M 869 575 L 965 575 L 965 495 L 991 495",
    accent: "emerald",
    flows: ["outbound"],
  },
  // Customer Endpoint -> Postgres Attempt Log
  {
    id: "recv-pg",
    from: "receiver",
    to: "postgres",
    label: "Log Attempt",
    labelX: 1095,
    labelY: 365,
    path: "M 1095 453 L 1095 277",
    accent: "emerald",
    flows: ["outbound"],
  },
];

export function ArchitectureDiagram() {
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [activePreset, setActivePreset] = useState<FlowPreset>("all");

  const isEdgeHighlighted = (edge: ArchEdge) => {
    if (hoveredNodeId) {
      return edge.from === hoveredNodeId || edge.to === hoveredNodeId;
    }
    if (activePreset !== "all") {
      return edge.flows.includes(activePreset);
    }
    return false;
  };

  const connectedNodeIds = new Set<string>();
  if (hoveredNodeId) {
    connectedNodeIds.add(hoveredNodeId);
    for (const edge of EDGES) {
      if (edge.from === hoveredNodeId) connectedNodeIds.add(edge.to);
      if (edge.to === hoveredNodeId) connectedNodeIds.add(edge.from);
    }
  }

  const isNodeHighlighted = (node: ArchNode) => {
    if (hoveredNodeId) {
      return connectedNodeIds.has(node.id);
    }
    if (activePreset !== "all") {
      return node.flows.includes(activePreset);
    }
    return false;
  };

  const isDimmed = hoveredNodeId !== null || activePreset !== "all";

  return (
    <div className="space-y-5">
      <style>{`
        @keyframes relaydockDash {
          to {
            stroke-dashoffset: -24;
          }
        }
        .animate-relaydock-flow {
          stroke-dasharray: 6 6;
          animation: relaydockDash 0.85s linear infinite;
        }
      `}</style>

      {/* Top Interactive Flow Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/70 p-1 font-mono text-xs">
          {(
            [
              { id: "all", label: "Full System" },
              { id: "outbound", label: "Outbound Delivery" },
              { id: "inbound", label: "Inbound CLI Tunnel" },
              { id: "dashboard", label: "Control Plane & Logs" },
            ] as { id: FlowPreset; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActivePreset(tab.id)}
              className={`rounded-lg px-3 py-1.5 transition ${
                activePreset === tab.id
                  ? "bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-500/30"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

       
      </div>

      {/* Interactive Canvas */}
      <div className="relative overflow-x-auto rounded-2xl border border-zinc-800/90 bg-[#08080a] p-4 shadow-2xl shadow-black/70">
        {/* Subtle Architectural Grid Background */}
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#27272a18_1px,transparent_1px),linear-gradient(to_bottom,#27272a18_1px,transparent_1px)] bg-[size:3rem_3rem]" />

        <div className="relative mx-auto min-w-[1040px] max-w-[1240px] aspect-[1240/680]">
          {/* Dashed Zone Container 1: Inbound Tunnel Engine */}
          <div
            className={`absolute rounded-2xl border border-dashed transition-colors duration-300 ${
              activePreset === "inbound" ||
              (hoveredNodeId && ["provider", "sse", "cli"].includes(hoveredNodeId))
                ? "border-amber-500/40 bg-amber-500/[0.02]"
                : "border-zinc-800/80 bg-zinc-900/10"
            }`}
            style={{
              left: "4.5%",
              top: "45.5%",
              width: "44.5%",
              height: "50%",
            }}
          >
            <span className="absolute -top-3 left-4 bg-[#08080a] px-2 font-mono text-[11px] text-zinc-500">
              Inbound Tunnel Engine
            </span>
          </div>

          {/* Dashed Zone Container 2: Outbound Worker Pool */}
          <div
            className={`absolute rounded-2xl border border-dashed transition-colors duration-300 ${
              activePreset === "outbound" ||
              (hoveredNodeId && ["worker", "guard"].includes(hoveredNodeId))
                ? "border-emerald-500/40 bg-emerald-500/[0.02]"
                : "border-zinc-800/80 bg-zinc-900/10"
            }`}
            style={{
              left: "51.5%",
              top: "45.5%",
              width: "20.5%",
              height: "50%",
            }}
          >
            <span className="absolute -top-3 left-4 bg-[#08080a] px-2 font-mono text-[11px] text-zinc-500">
              Outbound Worker Pool
            </span>
          </div>

          {/* SVG Connector Lines & Edge Labels */}
          <svg
            viewBox="0 0 1240 680"
            className="pointer-events-none absolute inset-0 h-full w-full"
          >
            <defs>
              <marker
                id="arrow-dim"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#3f3f46" />
              </marker>
              <marker
                id="arrow-emerald"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#34d399" />
              </marker>
              <marker
                id="arrow-amber"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#fbbf24" />
              </marker>
            </defs>

            {EDGES.map((edge) => {
              const highlighted = isEdgeHighlighted(edge);
              const strokeColor = highlighted
                ? edge.accent === "amber"
                  ? "#fbbf24"
                  : "#34d399"
                : "#27272a";
              const markerId = highlighted
                ? edge.accent === "amber"
                  ? "url(#arrow-amber)"
                  : "url(#arrow-emerald)"
                : "url(#arrow-dim)";

              const pillWidth = edge.label.length * 6.6 + 16;

              return (
                <g
                  key={edge.id}
                  className="transition-opacity duration-300"
                  style={{ opacity: isDimmed && !highlighted ? 0.3 : 1 }}
                >
                  <path
                    d={edge.path}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={highlighted ? 2.2 : 1.25}
                    markerEnd={markerId}
                    className={highlighted ? "animate-relaydock-flow" : ""}
                  />

                  <g transform={`translate(${edge.labelX}, ${edge.labelY})`}>
                    <rect
                      x={-pillWidth / 2}
                      y={-10}
                      width={pillWidth}
                      height={20}
                      rx={5}
                      fill="#0d0d10"
                      stroke={
                        highlighted
                          ? edge.accent === "amber"
                            ? "#f59e0b80"
                            : "#10b98180"
                          : "#27272a"
                      }
                      strokeWidth={1}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="font-mono text-[10px]"
                      fill={
                        highlighted
                          ? edge.accent === "amber"
                            ? "#fde68a"
                            : "#a7f3d0"
                          : "#71717a"
                      }
                    >
                      {edge.label}
                    </text>
                  </g>
                </g>
              );
            })}
          </svg>

          {/* Interactive Service Nodes */}
          {NODES.map((node) => {
            const Icon = node.icon;
            const highlighted = isNodeHighlighted(node);
            const isHovered = hoveredNodeId === node.id;

            const activeBorder =
              node.accent === "amber"
                ? "border-amber-400/90 bg-amber-950/30 shadow-[0_0_28px_-4px_rgba(251,191,36,0.35)]"
                : "border-emerald-400/90 bg-emerald-950/30 shadow-[0_0_28px_-4px_rgba(52,211,153,0.35)]";

            const activeTopCap =
              node.accent === "amber"
                ? "border-amber-400/60 bg-amber-400/20"
                : "border-emerald-400/60 bg-emerald-400/20";

            const iconColor = highlighted
              ? node.accent === "amber"
                ? "text-amber-300"
                : "text-emerald-300"
              : "text-zinc-500";

            return (
              <div
                key={node.id}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                style={{
                  left: `${(node.x / 1240) * 100}%`,
                  top: `${(node.y / 680) * 100}%`,
                  width: "208px",
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer select-none transition-all duration-300 ${
                  isHovered ? "scale-[1.03] z-20" : "z-10"
                } ${isDimmed && !highlighted ? "opacity-45" : "opacity-100"}`}
              >
                {/* Stacked 3D Top Lip */}
                <div
                  className={`mx-1.5 h-1.5 rounded-t-lg border-x border-t transition-colors duration-300 ${
                    highlighted
                      ? activeTopCap
                      : "border-zinc-800/80 bg-zinc-900/60"
                  }`}
                />

                {/* Main Node Card */}
                <div
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 backdrop-blur-sm transition-all duration-300 ${
                    highlighted
                      ? activeBorder
                      : "border-zinc-800/90 bg-[#0d0d10]/95 hover:border-zinc-700"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                      highlighted
                        ? node.accent === "amber"
                          ? "border-amber-400/40 bg-amber-400/10"
                          : "border-emerald-400/40 bg-emerald-400/10"
                        : "border-zinc-800 bg-zinc-900/70"
                    }`}
                  >
                    <Icon className={`h-4 w-4 transition-colors ${iconColor}`} />
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`truncate text-xs font-semibold transition-colors ${
                        highlighted ? "text-white" : "text-zinc-200"
                      }`}
                    >
                      {node.title}
                    </p>
                    <p className="truncate font-mono text-[10px] text-zinc-500">
                      {node.subtitle}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}