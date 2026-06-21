/* =========================================================================
   GitHub projects data layer
   -------------------------------------------------------------------------
   Pulls all of the owner's public repos (newest-updated first) and normalises
   them into the shape the UI renders. Forks and archived repos are filtered
   out as noise.

   Unauthenticated requests are limited to 60/hour per IP. We handle that
   (and any other failure) gracefully by surfacing a typed error so the UI
   can fall back to a small hardcoded list.
   ========================================================================= */

const GITHUB_USER = "tietoa-bobby";
const REPOS_URL = `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`;

/** Normalised project shape consumed by the cards. */
export interface Project {
  id: number;
  name: string; // prettified, human title
  rawName: string; // original repo name (for keys / fallback links)
  description: string | null;
  url: string; // repo html_url
  homepage: string | null; // "Live demo" link when set
  language: string | null;
  stars: number;
  updatedAt: string; // ISO timestamp
  topics: string[];
}

/** Raw subset of the GitHub repos API response we rely on. */
interface GitHubRepo {
  id: number;
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  pushed_at: string;
  updated_at: string;
  fork: boolean;
  archived: boolean;
  topics?: string[];
}

export type GitHubErrorKind = "rate-limit" | "network" | "unknown";

export class GitHubError extends Error {
  kind: GitHubErrorKind;
  constructor(kind: GitHubErrorKind, message: string) {
    super(message);
    this.name = "GitHubError";
    this.kind = kind;
  }
}

/** repo-name → "Repo Name": strip separators, title-case each word. */
export function prettifyName(name: string): string {
  return name
    .replace(/[-_.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .map((w) =>
      // Keep all-caps acronyms (API, CLI, 3D) as-is; otherwise title-case.
      /^[A-Z0-9]{2,}$/.test(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ");
}

/**
 * Per-repo display overrides, keyed by the exact repo name (lower-cased).
 * A place to fine-tune individual cards without touching GitHub itself.
 *   - hideHomepage: drop the repo's homepage so no "Live demo" button shows.
 */
const REPO_OVERRIDES: Record<string, { hideHomepage?: boolean }> = {
  "portfolio-v1": { hideHomepage: true },
};

function normalise(repo: GitHubRepo): Project {
  const override = REPO_OVERRIDES[repo.name.toLowerCase()];
  const homepage =
    repo.homepage && repo.homepage.trim() ? repo.homepage.trim() : null;
  return {
    id: repo.id,
    name: prettifyName(repo.name),
    rawName: repo.name,
    description: repo.description,
    url: repo.html_url,
    homepage: override?.hideHomepage ? null : homepage,
    language: repo.language,
    stars: repo.stargazers_count,
    updatedAt: repo.updated_at || repo.pushed_at,
    topics: repo.topics ?? [],
  };
}

/**
 * Fetch all public repos, newest-updated first (forks/archived excluded).
 * Throws a {@link GitHubError} on rate-limit / network / unexpected failures
 * so the caller can decide to show the fallback list.
 */
export async function fetchPortfolioProjects(
  signal?: AbortSignal
): Promise<Project[]> {
  let res: Response;
  try {
    res = await fetch(REPOS_URL, {
      signal,
      headers: {
        // mercy-preview asks the API to include each repo's `topics` array
        // (still surfaced on the Project model, though no longer used to filter).
        Accept: "application/vnd.github.mercy-preview+json",
      },
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new GitHubError("network", "Could not reach GitHub.");
  }

  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    if (remaining === "0" || res.status === 429) {
      throw new GitHubError(
        "rate-limit",
        "GitHub's hourly rate limit was reached. Showing a saved selection."
      );
    }
    throw new GitHubError("unknown", `GitHub returned ${res.status}.`);
  }

  if (!res.ok) {
    throw new GitHubError("unknown", `GitHub returned ${res.status}.`);
  }

  const repos = (await res.json()) as GitHubRepo[];

  return repos
    .filter((r) => !r.fork && !r.archived)
    .map(normalise)
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
}

/* -------------------------------------------------------------------------
   FALLBACK LIST  (edit me)
   -------------------------------------------------------------------------
   Shown only if the live API fails or rate-limits. Keep a couple of your
   best repos here so the section is never empty. These mirror the `Project`
   shape - just fill in the fields you care about.
   ------------------------------------------------------------------------- */
export const FALLBACK_PROJECTS: Project[] = [
  {
    id: -1,
    name: "Suminagashi",
    rawName: "suminagashi",
    description:
      "A real-time GPU fluid simulation rendering Japanese marbled ink in the browser (WebGL2, Stable Fluids).",
    url: `https://github.com/${GITHUB_USER}`,
    homepage: null,
    language: "JavaScript",
    stars: 0,
    updatedAt: new Date().toISOString(),
    topics: [],
  },
  {
    id: -2,
    name: "Portfolio",
    rawName: "tietoa-bobby.github.io",
    description:
      "This site - a one-page portfolio over a living ink background, with projects pulled live from GitHub.",
    url: `https://github.com/${GITHUB_USER}/tietoa-bobby.github.io`,
    homepage: "https://tietoa-bobby.github.io",
    language: "TypeScript",
    stars: 0,
    updatedAt: new Date().toISOString(),
    topics: [],
  },
];

/** Format an ISO date as a short, relative-ish "Updated …" label. */
export function formatUpdated(iso: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";
  const days = Math.floor((Date.now() - then) / 86_400_000);
  if (days <= 0) return "Updated today";
  if (days === 1) return "Updated yesterday";
  if (days < 30) return `Updated ${days} days ago`;
  if (days < 365) {
    const m = Math.round(days / 30);
    return `Updated ${m} month${m > 1 ? "s" : ""} ago`;
  }
  const y = Math.round(days / 365);
  return `Updated ${y} year${y > 1 ? "s" : ""} ago`;
}
