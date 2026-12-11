# dev/tools — developer pages (owner: devtools)

## sprites.html — the sprite browser
`npm run dev`, open `/dev/tools/sprites.html`. Bakes every `src/art/**/*.art.ts` sprite in the page (modules or
sprites that fail are listed at the top, never fatal) and shows a searchable grid.

- Search (space = AND over id and file), prefix chips (`item`, `crop`, `tree`, `obj`, `terrain`, `ui` …).
- Palette row switcher (every row of the palette: `season.*`, `tier.*`, `windows.lit`, `dye.*`, `wet` …).
- Backgrounds: checker, grass, dirt, dark, paper (palette colours). Zoom 1–8× (`+`/`-` keys, `/` focuses search).
- Animation playback: sprites with anims play their first anim, others cycle frames at 6 fps; crops/trees rest on
  their last (mature) frame. Click a card: every frame, a button per anim, anchor/meta/anims JSON.
- The URL keeps the state: `?q=item.&row=season.autumn&bg=grass&zoom=4&sel=tree.maple&play=0` — so
  `npm run shot -- --page dev/tools/sprites.html --params "q=crop.&bg=dirt&zoom=3" --out .scratch/<you>/crops.png`
  gives reviewers a reproducible sheet. `window.__ready` is set after the first render.
