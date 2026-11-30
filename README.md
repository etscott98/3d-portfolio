# Erin Scott — Portfolio

A portfolio set in a vaulted Renaissance sculpture gallery, after the Uffizi
corridor in Florence. Scrolling walks the camera from one sculpture to the next;
at each stop, scrolling further orbits the piece so you can study it. Each stop
is one part of the portfolio. A curator (Claude) on the landing view answers
questions and rearranges the walk to show what you ask for.

Next.js 16 · React 19 · React Three Fiber · Lenis · Tailwind · Claude Haiku 5.5

## Run it

```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY for the chat (optional)
npm run dev
```

## How it fits together

| Piece | File |
| --- | --- |
| Home page: all copy, server-rendered | `app/page.tsx` |
| Site copy (bio, skills, testimonials) | `lib/content.ts` |
| Case studies as chapters of content blocks, and their grouping (`workGroups`) | `lib/projectData.ts` |
| Chapter rendering, shared by the reader and the full page | `components/case-study/Blocks.tsx` |
| In-gallery reader and curated tours | `components/gallery/CaseStudyReader.tsx`, `lib/reader.ts` |
| Full case-study page | `app/case-study/[id]/page.tsx` |
| **Gallery layout: rooms, pieces, camera poses** | `lib/gallery.ts` |
| Scroll state (outside React) | `lib/scroll.ts` |
| Lenis smooth scroll | `components/shared/SmoothScroll.tsx` |
| Section ↔ camera mapping, room label | `components/gallery/StationTracker.tsx` |
| Camera path + following spotlight | `components/gallery/CameraRig.tsx` |
| The vaulted hall (tiling CC0 textures, instanced architecture) | `components/gallery/Corridor.tsx` |
| Sculptures (light → HD swap), easel portrait | `components/gallery/Sculpture.tsx` |
| Curator: tools, room catalogue, offline fallback | `lib/curator.ts`, `app/api/chat/route.ts` |
| Applying the curator's actions (reorder, go to, reset) | `lib/tour.ts`, `components/home/Curator.tsx` |
| Procedural marble shader | `components/gallery/marble.ts` |
| Chat API | `app/api/chat/route.ts`, knowledge base in `lib/knowledge.ts` |

**Scroll → camera.** Lenis smooths the scroll and writes it to `scrollState`
(no React state, so scrolling never re-renders the page). `StationTracker`
measures each visible `<section data-station>` in on-screen order. In the middle
of a section (while its plaque is up) the camera dwells on the piece and orbits
it; across section boundaries it walks to the next piece. Plaques fade via a
`--p` CSS variable.

**Rendering on demand.** The canvas uses `frameloop="demand"`: it draws only
while the camera or spotlight is moving, and stops when idle.

## Editing case studies

Each project in `lib/projectData.ts` is a list of chapters, each a list of
blocks (`lead`, `p`, `list`, `cards`, `compare`, `quote`, `callout`, `stats`,
`figure`, `gallery`, `video`). Inline text supports `**bold**` and `*italic*`.
Use the shared chapter ids (`overview`, `role`, `problem`, `research`,
`process`, `solution`, `outcome`, `lessons`) so the curator can find them.
Lightsource and YGOLab are marked `wip: true` until their content is written.

## Adding or replacing sculptures

1. Get the source model into `assets-src/sculptures/raw/<name>/` (gitignored):
   - From Sketchfab: put `SKETCHFAB_TOKEN=...` in `.env.local`, then
     `node scripts/fetch-sketchfab.mjs <model-uid>:<name>` (records the credit in `assets-src/credits.json`).
   - Or drop an OBJ / glTF there yourself.
2. In `scripts/build-models.mjs`, add the model to `CONFIG`: its up axis if it isn't Y-up,
   and `normalMap: true` for low-poly scans whose detail lives in a normal map.
3. Run `node scripts/build-models.mjs <name>`. Output: `public/models/sculptures/<name>.glb`
   (~80K triangles, ~270 KB, or ~2 MB with a normal map; upright, 1 unit tall).
4. Point a piece at it in `lib/gallery.ts` (`model`, `height`, `credit`; it turns to face the well).

Each statue gets a light version (shown on arrival) and an `-hd` version that
loads as you approach it.

The hall's surface textures come from Poly Haven (CC0):
`node scripts/fetch-textures.mjs`.

A ready-made GLB works too, as long as it is Y-up with its base at y=0. Pieces
without a `model` show a placeholder form.

## The curator

`/api/chat` answers with `claude-haiku-5-5`. The whole portfolio (~10K tokens)
is sent with each question as a cached system prompt, so there is no vector
database.

The curator never moves the visitor on its own. It says briefly what in the
portfolio is relevant, then offers 1 to 4 choices through its one tool,
`offer_options`. Each choice carries the page action it triggers:

- `open`: a case study beside its statue, at one chapter
- `tour`: a guided sequence of chapters across projects, with a note per stop
- `arrange`: the gallery filtered and reordered like search results
- `go_to`: walk to one room
- `reset`: restore the full walk

The route returns `{ reply, options }` in a single API call; the browser runs
an option's action only when the visitor picks it (`lib/curatorChat.ts`,
`lib/tour.ts`). Visitors can always leave: the reader has Close / Exit tour
(and Escape), and a curated walk has "Show everything".

Cost is roughly $0.001–0.002 per question. There is a per-IP rate limit.
Without `ANTHROPIC_API_KEY`, a keyword-matching offline demo offers choices in
the same format, so the flow can be tried locally.

## Deploy

Vercel: import the repo, set `ANTHROPIC_API_KEY`, deploy.
