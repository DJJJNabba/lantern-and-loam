# art/decor_extra — decor ids maps reference (owner: art-direction)

`aliases.art.ts` gives the decor ids that map builders already use but nobody drew under that name. Each is an alias
of the decor artist's sprite (same pixels, the atlas dedupes them), including every `@season` variant of the source.

| Id | Source | Notes |
|---|---|---|
| `decor.flower_yellow` (+@autumn @winter) | `decor.wildflowers.yellow` | 16×13, seasonal, sway via `scatterDecor(..., { sway })` |
| `decor.flower_white` (+@autumn @winter) | `decor.wildflowers.white` | 16×13 |
| `decor.tuft` | `decor.tuft.a` | 12×7 grass tuft, seasonal |
| `decor.pebble` | `decor.pebbles.a` | 14×8, use `layer: 'detail'` on paths |

Add an alias by adding a line to `ALIASES`; prefer the real ids (`decor.wildflowers.*`, `decor.tuft.a|b|c`,
`decor.pebbles.a|b|c`) in new maps. Verify: `npx vite-node tools/art-preview.ts -- decor.flower_ decor.tuft decor.pebble --out .scratch/<you>/d.png`.
