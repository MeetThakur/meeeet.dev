# Design

The page is one long sunlit wall with a marble run bolted to it, and scrolling is gravity. The words are real HTML painted on the wall. A WebGL layer on top adds the machinery and relights the paint, so shadows fall across the text. The sun moves from morning in the header to night at the letterbox.

## Paint

| Band | Wall | Ink |
| --- | --- | --- |
| Header | `#f5ab17` | dark |
| About | `#f1e8d6` | dark |
| Ratings | `#1f3ec9` | light |
| ConvoMetrics | `#bf3f1d` | light |
| Krono | `#f1e8d6` | dark |
| Playdeck | `#f5ab17` | dark |
| Skills | `#1f3ec9` | light |
| Contact | `#101638` | light |

Ink is `#141a3c`, ivory is `#fff4df`. Parts are cobalt `#1b3fd6`, marigold `#ffb01f`, blush `#ffb9c9`, ivory, steel and brass. The ball is ivory with one vermilion band and is the only thing on the page with that pattern.

## Type

Anek Latin (Ek Type), one variable family. Width does the work of a second face: 125 for the name, 112 for project names, 100 for paragraphs, 75 to 85 for numbers. The 3D letters are cut from the same outlines.

## Rules

- Each contraption says something true about its section: a clock for Krono, the real wall-and-search game for Playdeck.
- A shadow may cross display type. It should not sit on small text.
- One solid button per project; the source link stays a plain underline.
- The navigation board tucks away on the way down and returns on the way up, at the top, or when the pointer nears the bottom edge.

## Code

- `src/app/page.tsx` paints the wall and marks where parts go with `data-rig`.
- Five paints only: marigold, cream, cobalt, terracotta and night. Objects use the same five, plus a little pink.
- The page moves one for one with the scroll, always. The ball chases it on its own clock (`World.pace` and `World.frame`); never slow the page down to wait for the ball.
- A frame has about 8 ms on a 120 Hz screen. The 3D is drawn at up to three million pixels; the words are real text and stay sharp.
- `src/world/build.ts` lays out the whole run, top to bottom. `src/world/run.ts` is the ball's path; `src/world/rigs/` holds one file per contraption.
- `src/world/shade.ts` has the wall shader and soft shadows. `scripts/plaster.mjs` bakes `public/tex/plaster.webp`.
- One world unit is one CSS pixel at the wall. Below 900px the layout stacks.
- Set `NEXT_PUBLIC_WORLD_DEBUG=1` to get `window.__world`.
