/**
 * GitHub Linguist language → colour map (a curated subset of the common ones).
 * Used for the little colour dot next to a project's primary language.
 * Unknown languages fall back to a neutral washi grey.
 */
export const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572A5",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Java: "#b07219",
  Kotlin: "#A97BFF",
  Swift: "#F05138",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  Go: "#00ADD8",
  Rust: "#dea584",
  Ruby: "#701516",
  PHP: "#4F5D95",
  Shell: "#89e051",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  Dart: "#00B4AB",
  Lua: "#000080",
  Elixir: "#6e4a7e",
  Haskell: "#5e5086",
  Astro: "#ff5a03",
  GLSL: "#5686a5",
  Jupyter: "#DA5B0B",
  "Jupyter Notebook": "#DA5B0B",
};

const FALLBACK_COLOR = "#9a9488";

export function languageColor(language: string | null | undefined): string {
  if (!language) return FALLBACK_COLOR;
  return LANGUAGE_COLORS[language] ?? FALLBACK_COLOR;
}
