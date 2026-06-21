import { GitHubIcon, LinkedInIcon } from "./icons";

/** Social links - edit/extend this list to add more. */
const SOCIALS = [
  {
    label: "GitHub",
    href: "https://github.com/tietoa-Bobby",
    Icon: GitHubIcon,
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/bobby-richardson-76a154253/",
    Icon: LinkedInIcon,
  },
] as const;

/** Footer - quiet icon links over the ink. No backend. */
export default function Footer() {
  return (
    <footer className="relative mx-auto w-full max-w-6xl px-6 pb-14 pt-8">
      <div className="glass flex flex-col items-center gap-6 rounded-2xl px-6 py-8 sm:flex-row sm:justify-between">
        <p className="font-display text-lg text-washi/80">Bobby Richardson</p>

        <nav className="flex items-center gap-2" aria-label="Social links">
          {SOCIALS.map(({ label, href, Icon }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={label}
              title={label}
              className="flex h-10 w-10 items-center justify-center rounded-full text-washi/65 transition-colors hover:bg-washi/10 hover:text-washi"
            >
              <Icon />
            </a>
          ))}
        </nav>
      </div>

      <p className="mt-6 text-center text-xs text-washi/35">
        © {new Date().getFullYear()} Bobby Richardson · 墨流し
      </p>
    </footer>
  );
}
