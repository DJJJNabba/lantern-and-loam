# art/fonts — original bitmap fonts

Three original pixel fonts as art modules (default export `SpriteSource[]`), built straight from ASCII glyph grids
(no art-kit dependency):

| file | sprite | line | caps / x-height | character |
|---|---|---|---|---|
| `body.art.ts` | `font.body` | 10 | 7 / 5 | warm proportional UI + dialogue face; full ASCII, curly quotes, dashes, `… • ° × ♥ ★ ← → ↑ ↓ é à ü ñ ö` |
| `small.art.ts` | `font.small` | 7 | 5 / 4 | compact labels, stack counts, clock; tabular squared digits |
| `title.art.ts` | `font.title` | 16 | 12 / 8 | slanted brush-cut display for headings and the logo |

Each sprite's frames are fixed-size glyph cells in palette index `PAL_WHITE` (tinted when drawn), followed by
generated bold variants. `meta.font` carries the metrics read by `src/engine/ui/font` (see its README for the format
and for how to draw text).

`glyph-grid.ts`: `parseGrids` (grid format + validation), `buildFontSprite(spec)`, `fontSource(spec)`,
`autoKernPair` (shape-based kerning for the listed `kernPairs`), `slantGlyph` (the title's italic shear).

To add or change a glyph, edit the grid blocks (`>N` = block starts at cell row N; header = one character per glyph;
then one `#`/`.` token per glyph per row). Verify with:

```
npx vitest run src/art/fonts
npx vite-node src/engine/ui/font/preview.ts   # writes .scratch/fonts/glyphs-*.png and specimens
```
