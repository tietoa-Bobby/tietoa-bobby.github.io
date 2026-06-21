import { useGitHubProjects } from "../../hooks/useGitHubProjects";
import { useScrollReveal } from "../../hooks/useScrollReveal";
import ProjectCard from "./ProjectCard";
import ProjectCardSkeleton from "./ProjectCardSkeleton";

const SKELETON_COUNT = 6;

/**
 * Projects - auto-populated from GitHub (repos tagged `portfolio`).
 * Shows loading skeletons while fetching, the live grid when ready, and a
 * saved fallback list with a small notice if the API fails or rate-limits.
 */
export default function Projects() {
  const { status, projects, notice } = useGitHubProjects();
  const { ref, visible } = useScrollReveal<HTMLDivElement>({ threshold: 0.08 });

  const isLoading = status === "loading";

  return (
    <section
      id="projects"
      ref={ref}
      className="relative mx-auto w-full max-w-6xl scroll-mt-16 px-6 py-24 sm:py-32"
    >
      {/* Section heading */}
      <div
        className={`mb-12 transition-all duration-700 ${
          visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
        }`}
      >
        <p className="mb-3 text-[11px] uppercase tracking-widest2 text-washi/45">
          Selected work
        </p>
        <h2 className="font-display text-3xl font-medium text-washi sm:text-4xl">
          Projects
        </h2>
        {notice && (
          <p className="mt-4 max-w-prose text-sm text-washi/55">{notice}</p>
        )}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: SKELETON_COUNT }).map((_, i) => (
              <ProjectCardSkeleton key={i} />
            ))
          : projects.map((project, i) => (
              <div
                key={project.id}
                className={`transition-all duration-700 ${
                  visible
                    ? "translate-y-0 opacity-100"
                    : "translate-y-6 opacity-0"
                }`}
                style={{ transitionDelay: `${Math.min(i, 9) * 70}ms` }}
              >
                <ProjectCard project={project} index={i} />
              </div>
            ))}
      </div>

      {/* Empty state: API succeeded but there are no public repos to show. */}
      {!isLoading && projects.length === 0 && (
        <p className="text-sm text-washi/55">
          No public repositories to show yet. New repos will appear here
          automatically.
        </p>
      )}
    </section>
  );
}
