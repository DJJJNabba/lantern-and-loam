# art/soil — tilled ground, paddy bunds, seed mound, fertilizer overlays

Owner: art-crops. One module, `soil.art.ts`. Ids, frame layout and usage are documented in
`src/art/crops/README.md` (section "Soil"). Summary:
- `soil.tilled`, `soil.tilled.wet` — dual-grid sets, frame = `variant*16 + mask` (TL=1 TR=2 BL=4 BR=8), 3 variants,
  no outline. Dry tilled drawn with the `wet` palette row also gives a watered look.
- `soil.paddy_bund` — dual-grid overlay (inside = paddy tiles), interior transparent, 2 variants.
- `soil.seed_mound` (16×16, bottom-centre) and `soil.fert.quality|speed|retain|mist` (16×16, top-left overlays).

Verify: `npx vitest run src/art/crops` · `npx vite-node tools/art-preview.ts -- soil. --anim --scale 6 --bg grass --out .scratch/<you>/soil.png`
