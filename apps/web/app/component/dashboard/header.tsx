"use client";

import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FolderKanban, LogOut, User } from "lucide-react";
import { useProject } from "@/context/proj-context";
import { UserButton } from "../userButton";

export function Header() {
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
    <header className="flex h-16 items-center justify-between border-b border-zinc-800 bg-zinc-950/80 px-6 backdrop-blur-md font-mono">
      {/* Project Switcher Selector */}
      <div className="flex items-center gap-3">
        <FolderKanban className="h-4 w-4 text-zinc-400" />
        <select
          value={activeProject?.id || ""}
          onChange={(e) => {
            const selected = projects.find((p) => p.id === e.target.value);
            if (selected) setActiveProject(selected);
          }}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 focus:outline-none focus:ring-1 focus:ring-emerald-400"
        >
          {projects.length === 0 ? (
            <option value="" disabled>No Projects Found</option>
          ) : (
            projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))
          )}
        </select>
      </div>

      {/* User Actions */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <User className="h-3.5 w-3.5" />
          <span>{session?.user?.email || session?.user?.name}</span>
          <UserButton/>
        </div>
        

        <Button
          variant="outline"
          size="sm"
          onClick={handleSignOut}
          className="h-8 gap-1.5 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          Log Out
        </Button>
      </div>
    </header>
  );
}