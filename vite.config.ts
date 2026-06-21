import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// This deploys to https://tietoa-bobby.github.io (a user/org GitHub Pages
// site served from the domain root), so the base path is "/".
// If you ever move this to a project page (e.g. user.github.io/portfolio),
// change base to "/portfolio/".
export default defineConfig({
  base: "/",
  plugins: [react()],
  build: {
    target: "es2020",
    // Keep the bundle lean; the ink engine is the heavy part and is mounted
    // lazily, so the initial paint stays fast with no layout shift.
    chunkSizeWarningLimit: 800,
  },
});
