import { formatUpdated, type Project } from "../../lib/github";
import { languageColor } from "../../lib/languageColors";
import { ExternalLinkIcon, GitHubIcon, StarIcon } from "../icons";

interface Props {
  project: Project;
  /** Stagger index for the reveal animation. */
  index?: number;
}

/**
 * A single project card. Glassy/translucent so the ink reads through it.
 * The whole card is a link to the repo; the "Live demo" button (when a
 * homepage is set) is a nested link with its own click target.
 */
export default function ProjectCard({ project, index = 0 }: Props) {
  const {
    name,
    description,
    url,
    homepage,
    language,
    stars,
    updatedAt,
  } = project;

  return (
    <article
      className="glass group relative flex h-full flex-col rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 hover:border-washi/20 hover:bg-washi/[0.07] motion-reduce:transform-none motion-reduce:transition-none"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      {/* Primary link: covers the card surface for an easy, large target. */}
      <a
        href={url}
        target="_blank"
        rel="noreferrer noopener"
        className="absolute inset-0 rounded-2xl"
        aria-label={`${name} on GitHub`}
      />

      <div className="relative flex items-start justify-between gap-3">
        <h3 className="font-display text-xl font-medium leading-snug text-washi">
          {name}
        </h3>
        {stars > 0 && (
          <span className="mt-1 inline-flex shrink-0 items-center gap-1 text-xs text-washi/55">
            <StarIcon className="text-washi/70" />
            {stars}
          </span>
        )}
      </div>

      <p className="relative mt-3 line-clamp-3 grow text-sm leading-relaxed text-washi/65">
        {description}
      </p>

      {/* Meta: language + last-updated */}
      <div className="relative mt-5 flex items-center gap-4 text-xs text-washi/55">
        {language && (
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: languageColor(language) }}
              aria-hidden="true"
            />
            {language}
          </span>
        )}
        <span>{formatUpdated(updatedAt)}</span>
      </div>

      {/* Actions: an explicit repo link, plus a Live demo when set. These are
          nested, higher z-index links so they win clicks over the card cover. */}
      <div className="relative z-10 mt-4 flex items-center gap-2 text-xs">
        <a
          href={url}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-full border border-washi/15 bg-washi/5 px-3 py-1.5 font-medium text-washi/80 transition-colors hover:border-washi/35 hover:bg-washi/10 hover:text-washi"
        >
          <GitHubIcon width={13} height={13} />
          GitHub
        </a>

        {homepage && (
          <a
            href={homepage}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex items-center gap-1.5 rounded-full border border-washi/20 bg-washi/5 px-3 py-1.5 font-medium text-washi/85 transition-colors hover:border-washi/40 hover:bg-washi/10 hover:text-washi"
          >
            Live demo
            <ExternalLinkIcon />
          </a>
        )}
      </div>
    </article>
  );
}
