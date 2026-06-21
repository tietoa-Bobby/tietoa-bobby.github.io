import { useEffect, useState } from "react";
import {
  FALLBACK_PROJECTS,
  fetchPortfolioProjects,
  GitHubError,
  type Project,
} from "../lib/github";

export type ProjectsStatus = "loading" | "ready" | "fallback";

export interface ProjectsState {
  status: ProjectsStatus;
  projects: Project[];
  /** A user-facing note when we fell back (e.g. rate-limit message). */
  notice: string | null;
}

/**
 * Loads the GitHub-driven project list once on mount. On any failure it
 * resolves to the hardcoded fallback list with an explanatory notice, so the
 * UI always has something to render.
 */
export function useGitHubProjects(): ProjectsState {
  const [state, setState] = useState<ProjectsState>({
    status: "loading",
    projects: [],
    notice: null,
  });

  useEffect(() => {
    const controller = new AbortController();

    fetchPortfolioProjects(controller.signal)
      .then((projects) => {
        setState({ status: "ready", projects, notice: null });
      })
      .catch((err) => {
        if ((err as Error).name === "AbortError") return;
        const notice =
          err instanceof GitHubError
            ? err.message
            : "Couldn't load live projects. Showing a saved selection.";
        setState({
          status: "fallback",
          projects: FALLBACK_PROJECTS,
          notice,
        });
      });

    return () => controller.abort();
  }, []);

  return state;
}
