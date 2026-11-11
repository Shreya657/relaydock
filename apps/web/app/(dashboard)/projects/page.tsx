"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Plus,
  FolderKanban,
  Check,
  Trash2,
  Edit2,
  Copy,
  Key,
  Webhook,
  Activity,
  AlertTriangle,
  X,
} from "lucide-react";
import { Project, useProject } from "@/context/proj-context";

export default function ProjectsPage() {
  const { projects, activeProject, setActiveProject, refreshProjects, loading } = useProject();

  // Create Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit Modal State
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  // Raw Key Modal State (Shown once on project creation)
  const [createdKeyData, setCreatedKeyData] = useState<{
    projectName: string;
    apiKey: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  // 1. Create Project Handler
  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setCreateError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name,
            ...(description.trim() ? { description } : {}),
          }),
        }
      );

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Failed to create project");
      }

      setName("");
      setDescription("");
      setIsCreateOpen(false);
      await refreshProjects();

      // Extract raw default API key returned from atomic transaction
      if (body.data?.defaultApiKey?.apiKey) {
        setCreatedKeyData({
          projectName: body.data.name,
          apiKey: body.data.defaultApiKey.apiKey,
        });
      }
    } catch (err: any) {
      setCreateError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Edit Project Handler (PATCH)
  const handleUpdateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProject) return;

    setIsSubmitting(true);
    setEditError(null);

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${editingProject.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: editName,
            description: editDescription,
          }),
        }
      );

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.message || body.error || "Failed to update project");
      }

      setEditingProject(null);
      await refreshProjects();
    } catch (err: any) {
      setEditError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Delete Project Handler (DELETE)
  const handleDeleteProject = async (id: string, name: string) => {
    if (
      !confirm(
        `Are you sure you want to delete "${name}"? This action cannot be undone and will delete all endpoints, API keys, and event logs.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001"}/v1/projects/${id}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      if (res.ok) {
        await refreshProjects();
      }
    } catch (err) {
      console.error("Failed to delete project", err);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 font-mono">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Projects</h1>
          <p className="text-xs text-zinc-400">
            Create and manage isolated environments for webhooks, keys, and delivery streams
          </p>
        </div>
        <Button
          onClick={() => setIsCreateOpen(true)}
          className="gap-2 bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          Create Project
        </Button>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-xl border border-zinc-800 bg-zinc-900/40"
            />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-12 text-center">
          <FolderKanban className="h-10 w-10 text-zinc-600 mb-3" />
          <h3 className="text-sm font-semibold text-zinc-300">No Projects Found</h3>
          <p className="mt-1 text-xs text-zinc-500 max-w-sm">
            You don't have any projects setup. Create your first project to generate API keys and configure webhook endpoints.
          </p>
          <Button
            onClick={() => setIsCreateOpen(true)}
            className="mt-4 gap-2 text-xs"
          >
            <Plus className="h-4 w-4" />
            Create Project
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const isActive = activeProject?.id === p.id;
            return (
              <div
                key={p.id}
                className={`group relative flex flex-col justify-between rounded-xl border p-5 transition ${
                  isActive
                    ? "border-emerald-500/50 bg-emerald-500/5 shadow-lg shadow-emerald-500/5"
                    : "border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/70"
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-emerald-500/20 bg-emerald-500/10 text-emerald-400">
                        <FolderKanban className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-white truncate max-w-[150px]">
                          {p.name}
                        </h3>
                      </div>
                    </div>

                    {isActive && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-400 font-medium">
                        <Check className="h-3 w-3" />
                        Active
                      </span>
                    )}
                  </div>

                  {p.description ? (
                    <p className="text-xs text-zinc-400 line-clamp-2">
                      {p.description}
                    </p>
                  ) : (
                    <p className="text-xs italic text-zinc-600">No description provided</p>
                  )}

                  {/* Resource Counts from Backend _count */}
                  <div className="grid grid-cols-3 gap-2 border-t border-zinc-800/80 pt-3 text-[11px] text-zinc-400">
                    <div className="flex items-center gap-1">
                      <Webhook className="h-3 w-3 text-teal-400" />
                      <span>{p._count?.endpoints ?? 0} endpoints</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Key className="h-3 w-3 text-emerald-400" />
                      <span>{p._count?.apiKeys ?? 0} keys</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Activity className="h-3 w-3 text-cyan-400" />
                      <span>{p._count?.events ?? 0} events</span>
                    </div>
                  </div>
                </div>

                {/* Actions Bar */}
                <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-3">
                  <Button
                    variant={isActive ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => setActiveProject(p)}
                    disabled={isActive}
                    className="h-7 text-[11px]"
                  >
                    {isActive ? "Active Workspace" : "Switch Workspace"}
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setEditingProject(p);
                        setEditName(p.name);
                        setEditDescription(p.description || "");
                      }}
                      className="h-7 w-7 text-zinc-400 hover:text-white"
                      title="Edit project"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDeleteProject(p.id, p.name)}
                      className="h-7 w-7 text-zinc-500 hover:text-red-400"
                      title="Delete project"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 1. Create Project Modal Dialog */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Create New Project</h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-400">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateProject} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400">Project Name</label>
                <Input
                  type="text"
                  placeholder="e.g., E-Commerce Core"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Description (Optional)</label>
                <Input
                  type="text"
                  placeholder="Main webhook dispatch pipeline"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setIsCreateOpen(false)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
                >
                  {isSubmitting ? "Creating..." : "Create Project"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Edit Project Modal Dialog */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-950 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Edit Project</h2>
              <button
                onClick={() => setEditingProject(null)}
                className="text-zinc-500 hover:text-zinc-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="rounded border border-red-900/50 bg-red-950/30 p-3 text-xs text-red-400">
                {editError}
              </div>
            )}

            <form onSubmit={handleUpdateProject} className="space-y-4">
              <div>
                <label className="text-xs text-zinc-400">Project Name</label>
                <Input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs text-zinc-400">Description</label>
                <Input
                  type="text"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setEditingProject(null)}
                  className="text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-emerald-500 text-black hover:bg-emerald-400 text-xs font-semibold"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Raw API Key Reveal Modal (Shown after Project creation) */}
      {createdKeyData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-emerald-500/40 bg-zinc-950 p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-400">
              <Key className="h-5 w-5" />
              <h2 className="text-base font-bold text-white">
                Default API Key Generated
              </h2>
            </div>

            <p className="text-xs text-zinc-300">
              Project <span className="font-bold text-white">"{createdKeyData.projectName}"</span> has been created. Save this API key now; it will not be displayed again.
            </p>

            <div className="relative rounded-lg border border-zinc-800 bg-zinc-900 p-3">
              <code className="text-xs text-emerald-400 break-all select-all font-mono">
                {createdKeyData.apiKey}
              </code>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => copyToClipboard(createdKeyData.apiKey)}
                className="mt-2 w-full gap-2 text-xs border border-zinc-700 bg-zinc-800 hover:bg-zinc-700"
              >
                <Copy className="h-3.5 w-3.5 text-zinc-400" />
                {copied ? "Copied to Clipboard!" : "Copy Secret Key"}
              </Button>
            </div>

            <div className="flex items-start gap-2 rounded border border-amber-500/20 bg-amber-500/10 p-3 text-[11px] text-amber-400">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Store this key securely in your environment variables (`RELAYDOCK_API_KEY`).
              </span>
            </div>

            <Button
              onClick={() => setCreatedKeyData(null)}
              className="w-full text-xs font-semibold bg-zinc-100 text-black hover:bg-zinc-200"
            >
              I Have Saved My Secret Key
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}