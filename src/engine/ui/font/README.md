# engine/ui/font — text layout and drawing

Pure, DOM-free text engine for the UI: markup parsing, layout (wrap, align, kerning, reveal), measuring, and
drawing through `UiDraw.sprite`. Glyph art lives in `src/art/fonts` (sprites `font.body`, `font.small`, `font.title`).

## Draw text

```ts
import { drawRichText, layoutText, drawText, measure, fonts, registerFont, setColorResolver } from '@/engine/ui/font';

// once, after the atlas is baked (non-font sprites are ignored):
fonts.registerAll(bakedSprites);            // or registerFont(baked) per font.* sprite
setColorResolver((name) => game.ui.color(name));   // optional; built-in ART_BIBLE table otherwise

// one-shot (what UiFrame.text should do):
const { w, h } = drawRichText(f.draw, 'Hello {c:amber.2}{player}{/c}!', x, y,
  { font: 'body', color: 'ink.0', wrap: 200, resolve: (n) => (n === 'player' ? name : undefined) });

// dialogue: lay out once per page, draw every frame with a growing reveal
const page = layoutText(text, { wrap: 300, reveal: Math.floor(t * 40), resolve });
drawText(f.draw, page, x, y, { color: 'ink.0' });
if (page.done) showNextArrow();
for (const m of page.marks) if (m.name === 'e' && m.index <= page.shown) portraitEmotion = m.arg;

measure('12,480', { font: 'small' });       // { w, h } (alias of measureText)
```

`TextOpts` from `src/core/ui.ts` maps 1:1: `font, color, align, wrap, shadow, outline, alpha, reveal, lineHeight`.

Over the world use `shadow: true` (1-px drop shadow, down-right) or `outline: true` (4-direction). `true` picks a
contrasting colour automatically (`ink.0` under light text, `paper.1` under dark); pass a colour to force one.
`scale: 2` draws chunky headings (integer scale only).

## Markup

| Markup | Meaning |
|---|---|
| `{c:vermilion.2}…{/c}` | colour: palette name, alias (`red gold green blue …`) or `#rrggbb`; nests |
| `{b}…{/b}` | bold (drawn bold frames; +1 px advance) |
| `{i:item.turnip}` | inline 16×16 sprite, scaled to the line height (`iconSize` overrides), 1 reveal unit |
| `{e:happy}`, `{player}`, `{farm}`, `{any:arg}` | passed to `resolve(name, arg)`. A string is inserted as **plain text** (never parsed). `null/undefined` makes an invisible **mark** listed in `layout.marks` with its reveal index (use for emotions, pauses, sfx) |
| `\n` | line break |
| `{{` | literal `{` |

Unclosed tags end at the end of the text; stray `{/c}` is ignored; a `{` that is not a tag prints as-is.
`stripMarkup(text)` gives plain text.

## Layout result (`TextLayout`)

`items` are positioned `glyph` (`frame`, `x`, `y` = cell top-left, `color`, `bold`, `index`, `line`) and `icon`
(`sprite`, `x`, `y`, `size`, `scale`) runs relative to the origin. `lines[]` give each line's aligned `x`, ink `w`, `y`.
`w`/`h` are the measured size (widest line's ink; `lines × lineHeight`) and ignore `reveal`, so boxes never resize
while typing. `total` revealable units (glyphs, spaces, icons), `shown`, `done`, `marks`.

Rules: word wrap at spaces (dropped at the break) and after `- – — /`; a word wider than `wrap` breaks between
characters; `U+00A0` never breaks. `align` centres/right-aligns each line inside `wrap` (or the widest line).
Wrapping is computed on the full text, so revealing never moves words. Kerning applies between adjacent glyphs.
Missing characters fall back: typographic → ASCII (`’`→`'`), accent stripped (`É`→`E`), other case, then `?`.

## Fonts and metrics

| id | look | line | caps | notes |
|---|---|---|---|---|
| `body` | warm proportional, rounded corners, flicked `l t` | 10 | 5×7 | full ASCII + `“”‘’–—…•°×♥★←→↑↓éàüñö` |
| `small` | compact labels, tabular squared digits (advance 4) | 7 | 3×5 | ASCII + `×•°…♥★←→↑↓`; for stack counts and the clock |
| `title` | tall slanted brush-cut display | 16 | ~8×12 | letters, digits, basic punctuation |

Stack counts: `small`, colour `paper.4`, `outline: 'ink.0'`, right-aligned to the slot's inner right edge,
top at slot y + 11.

`meta.font` on each `font.<id>` sprite (`FontMetrics` in `types.ts`):
`{ lineHeight, baseline, cellW, cellH, space, tracking, capHeight, xHeight, bold, boldOffset, glyphs: { [ch]: { frame, advance, left?, w } }, kerning: { "AV": -1 } }`.
Frames are fixed `cellW × cellH` cells drawn in `PAL_WHITE` (tinted at draw time), glyph at the cell's top-left;
`left` shifts the drawn cell (descender overhangs), `w` is ink width. Frame `frame + boldOffset` is the bold variant.

`FontRegistry.get(id)` never throws: unknown ids give `body`; before any atlas sprite is registered it bakes the
built-in sources from `src/art/fonts` itself (marked `builtin`), so measuring works from the first frame. A registered
atlas sprite replaces the builtin. Tests can use `new FontRegistry([])` for an empty registry.

## Adding glyphs

Edit the ASCII grids in `src/art/fonts/<font>.art.ts` (format documented in `glyph-grid.ts`): add the character to a
block header and one `#`/`.` token per row. Keep the stroke weight (body/small 1 px, title 2 px stems / 1 px
hairlines), sit caps on the baseline row, then add any overhanging pair to `kernPairs` (values are computed from the
shapes: tightened until one pixel of air remains, capped by `kernMax`). Bold frames and the title slant are generated.

## Verify

```
npx vitest run src/engine/ui/font src/art/fonts
npx vite-node src/engine/ui/font/preview.ts     # .scratch/fonts/*.png — open and look at them
```
`soft-blit.ts` is a tiny software `UiDraw` (RGBA buffer) used by the preview; handy for other previews too.
