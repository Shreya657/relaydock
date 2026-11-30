"use client";

import { useState } from "react";
import { ProjectProvider } from "@/context/proj-context";
import { Sidebar } from "../component/dashboard/sidebar";
import { Header } from "../component/dashboard/header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <ProjectProvider>
      <div className="flex h-dvh overflow-hidden bg-zinc-950 text-zinc-100">
        <Sidebar
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
        </div>
      </div>
    </ProjectProvider>
  );
}