"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FolderKanban, LogOut, Menu, User } from "lucide-react";
import { useProject } from "@/context/proj-context";
import { UserButton } from "../userButton";

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const router = useRouter();
  const { data: session } = authClient.useSession();
  const { projects, activeProject, setActiveProject } = useProject();

  const handleSignOut = async () => {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/sign-in");
        },
      },
    });
  };

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-zinc-800 bg-zinc-950/80 px-4 font-mono backdrop-blur-md sm:h-16 sm:px-6">
      {/* Left: Mobile Drawer Trigger + Project Switcher Selector */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition hover:border-zinc-700 hover:text-white md:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}

        <FolderKanban className="hidden h-4 w-4 shrink-0 text-zinc-400 sm:block" />
        <select
          value={activeProject?.id || ""}
          onChange={(e) => {
            const selected = projects.find((p) => p.id === e.target.value);
            if (selected) setActiveProject(selected);
          }}
          className="max-w-[155px] truncate rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-400 sm:max-w-xs sm:px-3"
        >
          {projects.length === 0 ? (
            <option value="" disabled>
              No Projects Found
            </option>
          ) : (
            projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Right: User Actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <User className="hidden h-3.5 w-3.5 sm:inline" />
          <span className="hidden max-w-[180px] truncate lg:inline">
            {session?.user?.email || session?.user?.name}
          </span>
          <UserButton />
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          className="h-8 gap-1.5 px-2.5 text-xs sm:px-3"
          title="Log Out"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Log Out</span>
        </Button>
      </div>
    </header>
  );
}