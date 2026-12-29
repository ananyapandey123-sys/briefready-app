import { ProjectSchema } from "./share";
import type { Project } from "./types";

const KEY = "briefready.projects.v1";

export function loadProjects(): Project[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return (Array.isArray(raw) ? raw : []).flatMap((p) => {
      const ok = ProjectSchema.safeParse(p);
      return ok.success ? [ok.data as Project] : [];
    });
  } catch {
    return [];
  }
}

/** False when the browser refuses storage, so the page can say so. */
export function saveProjects(projects: Project[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}
