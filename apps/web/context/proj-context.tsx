"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { authClient } from "@/lib/auth-client";

export interface ProjectCount {
  endpoints: number;
  apiKeys: number;
  events: number;
}

export interface Project {
  id: string;
  name: string;
  description?: string | null;
  createdAt: string;
  _count?: ProjectCount;
}

interface ProjectContextType {
  projects: Project[];
  activeProject: Project | null;
  setActiveProject: (project: Project) => void;
  loading: boolean;
  refreshProjects: () => Promise<void>;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: React.ReactNode }) {
  const { data: session } = authClient.useSession();
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL;
    if (!apiUrl || typeof window === "undefined") return;

    const originalFetch = window.fetch;
    window.fetch = (input, init) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      if (url.startsWith(apiUrl)) {
        return originalFetch(url.replace(apiUrl, ""), {
          ...init,
          credentials: "include",
        });
      }
      return originalFetch(input, init);
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);



  const fetchProjects = async () => {
    if (!session) return;
    try {
      setLoading(true);
      const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";
      const res = await fetch(
        `${apiBase}/v1/projects`,
        {
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );
      if (res.ok) {
        const body = await res.json();
        const projectList: Project[] = body.data || [];
        setProjects(projectList);
        
        // Preserve current active project or default to the first one
        if (projectList.length > 0) {
          setActiveProject((prev) => {
            if (prev) {
              const updated = projectList.find((p) => p.id === prev.id);
              return updated || projectList[0];
            }
            return projectList[0];
          });
        } else {
          setActiveProject(null);
        }
      }
    } catch (err) {
      console.error("Failed to fetch projects", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [session]);

  return (
    <ProjectContext.Provider
      value={{
        projects,
        activeProject,
        setActiveProject,
        loading,
        refreshProjects: fetchProjects,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error("useProject must be used within a ProjectProvider");
  }
  return context;
}