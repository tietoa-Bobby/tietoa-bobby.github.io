# Portfolio

Bobby Richardson's portfolio: one page, and one continuous line that changes shape as you scroll.

## Run it

Needs Node 22.13 or newer.

```sh
npm install
npm run dev       # work on it
npm test          # unit tests and layer checks
npm run build     # production build in dist/
npm run preview   # look at the production build
```

## Add a project

1. Copy `src/projects/_template` to a new folder, such as `src/projects/my-project`.
2. In its `index.ts`, rename the export and set `slug` and `title`.
3. Write the wording in `captions.tsx`.
4. Choose what the line becomes in each step in `scenes.ts`. The helpers are in `src/engine/shapes`.
5. Draw any words or extras in `paint.ts`, or delete it and its lines in `index.ts`.
6. Import the project in `src/projects/index.ts` and add it to the list. The bio in `src/content/site.ts` says "The two below", so reword that too.
7. Run `npm run dev` and scroll through it, then run `npm test` and `npm run build`.

The menu, links and "Skip to" links update themselves. With three or more projects, the menu shows one "Work" link.

For a recording, give a step a `Media` component that uses `src/ui/Recording.tsx`. `valstack` is an example.

## Change the wording

- Name, bio and links: `src/content/site.ts`.
- Projects: the captions in each project's folder. The word buttons are in `equidistant/TryWords.tsx`.
- Page title and description: `index.html`.

## How it fits together

| Folder | What it does |
| --- | --- |
| `src/engine/` | Scroll timeline, morphing, drawing and shapes. Knows nothing about any project. |
| `src/projects/` | One folder per project. |
| `src/page/` | Intro, About, Contact, menu and project layout. |
| `src/ui/` | The recording player. |
| `src/content/` | Name, bio and links. |

`src/engine/types.ts` describes what a project provides. `AGENTS.md` has the rules for changing the code.
