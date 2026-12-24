# Portfolio: the connecting line

One page. One continuous line on a fixed canvas changes shape as you scroll through
intro, About, each project and Contact. The look is settled: if something should look
different, say so; don't change it.

## Commands

- `npm run dev` starts the site locally.
- `npm run build` type-checks, builds, and writes the content into `dist/index.html`.
- `npm test` runs the unit tests and the layer checks.

Development happens on Windows, so scripts must be Node, not shell.

## Layers

- `src/engine/` scroll timeline, morphing, canvas, colours, shapes. Knows no project.
- `src/ui/` small shared components, such as the recording player. Imports neither page nor projects.
- `src/projects/<slug>/` one folder per project. May import from `engine/` and `ui/` only.
- `src/page/` hero, About, Contact, menu and showcase layout. Reaches projects only through `projects/index.ts`.
- `src/content/site.ts` name, bio and links.

Adding a project means adding one folder and one line in `src/projects/index.ts`.
`src/engine/types.ts` is the contract. Only the lead changes it.

## Engine rules

- Scenes are pure functions of their inputs, so scrolling up gives the same picture as scrolling down.
- Timings use the project's own scene ids, never a position on the page.
- Measure each anchor at most once per frame. Never measure inside `shape`.
- Request animation frames only while something is changing. Stop when the page is still or the tab is hidden.
- Per-frame values never go into React state. React renders content; the engine draws and sets `--bg`, `--fg` and `--ac`.
- Interactive state stays in its project folder and calls `redraw`.
- No scroll or animation library.

## Content rules

- Wording is Bobby's and lives in `content/site.ts` and each project's captions.
- Plain British English. No em dashes. No invented facts, results, quotes or skills.
- Equidistant: only the CLOCK and HEART sample words and scores. Never a real daily puzzle. Keep the note that some positions are approximate.
- Val Stack is private. Every player, map, round and number shown is made up and labelled so. The one real figure is the 421 defence rounds. Never copy anything from its repo.
- No other projects. No dead links. Contact shows only GitHub and LinkedIn.

## Quality bar

- With reduced motion, scenes switch without morphing and nothing plays by itself.
- The canvas is hidden from screen readers, and captions make sense without it.
- Everything works by keyboard with visible focus. Text meets WCAG AA in every settled scene.
- No sideways scrolling from 360px up.
- No unused code, files or dependencies.

## Git

- A push to `main` deploys the live site. Work on a branch and open a pull request; Bobby merges. Conventional commits.
- This repo is public. Never add private Val Stack data, secrets or personal details.
