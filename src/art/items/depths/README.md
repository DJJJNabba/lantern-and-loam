# Depths and tool item icons (`src/art/items/depths`)

These are the `item.<itemId>` icons for every ItemDef in `src/content/items/depths_*.ts` and `src/content/items/tools.ts`
(182 sprites). All are 16×16, anchored top-left, drawn inside ~14×14, with a 1 px coloured outline (the darkest step
of the local ramp) and the highlight at the top-left. Owner: `art-items-depths`.

| File | Sprites | Notes |
|---|---|---|
| `tools.art.ts` | 34 | 6 tiered kinds × 5 tiers (hoe, watering_can, axe, pickaxe, sickle, fishing_rod) + shears, milk_pail, bug_net, hand_lantern |
| `weapons.art.ts` | 24 | blades, staffs, sickles, mallets |
| `gear.art.ts` | 32 | 10 hats (front ¾), 8 boots (side view, toes right), 14 charms (all hang from a cord loop) |
| `minerals.art.ts` | 34 | 5 ores, 5 bars, mistglass, embershard, 16 gems/minerals, 4 stone eggs |
| `relics.art.ts` | 30 | the six Archive sets (lamplighters, masons, tea table, water-works, votives of the Nine, reckonings) |
| `parts.art.ts` | 30 | 24 monster parts + 6 boss trophies |
| `lib.ts` | — | shared helpers (not an art module) |

## Grip pixel convention (held tools and weapons)

The player system draws the held item as its own icon swinging round the hand (ARCHITECTURE §9). Every tiered tool
and every weapon is drawn **diagonally**: butt at the bottom-left, business end at the upper-right. The haft is the shared
2 px staircase from `handle()`. At row `y` it covers x = 15−y (the lit pixel) and x = 16−y (the shaded pixel).

- **`GRIP = [3, 12]`** (exported from `lib.ts`) is the pixel the hand covers. The haft passes through it in every tool
  and weapon icon. Pin this pixel to the hand and rotate the icon around it.
- Each of these sprites also carries `meta.grip = [3, 12]`. Tiered tools add `meta.tier`.
- Exceptions, also in `meta.grip`: the kettle-cans use `[1, 8]` (the rear loop; spout up-right), `item.shears` uses
  `[3, 11]` (the spring bow), and `item.hand_lantern` uses `[1, 8]` (on its short pole). `item.bug_net` follows the
  standard `[3, 12]`. `item.milk_pail` is carried by its rope handle and has no grip.
- Swing frames: rotate around GRIP. The head sits within about 13 px of it, so a 90° arc fits a 32 px box.

## Tool tiers

Tool heads are drawn with the `tool` ramp. `toolIcon()` then bakes each tier by remapping `tool` to `copper`, `iron`,
`silver` or `moonsteel`. The **worn** tier keeps `tool`, so the `tier.*` palette rows still recolour it. Each tier
also gets a flourish (`TIER_ACCENT` in `lib.ts`):

| Tier | Head | Binding / grip | Flourish |
|---|---|---|---|
| worn | `tool` (iron-look) | frayed straw, hand-darkened haft | rust flecks (`clay.1`), a nicked edge |
| copper | copper | hemp cord (`cloth`) | — |
| iron | iron | indigo leather grip wrap | rivet |
| silver | silver | vermilion lacquer grip | brass rivet (`straw.3`), white glint |
| moonsteel | moonsteel (faintly emissive) | plum wrap, pale ash haft | `spirit` glints that glow at night |

## Helpers (`lib.ts`)

```ts
import { ai, toolIcon, handle, rockChunk, ingot, eggShape, overlay, GRIP } from './lib';
ai('item.x', { a: 'straw.4', b: 'straw.3' }, `...rows...`, {
  late: `...rows drawn after the outline (1 px cords and wisps stay crisp)...`,
  outline: { color: 'indigo.2' },   // pale or glassy things: a fixed outline colour
  post(c) {}, after(c) {}, meta: {},
});
toolIcon('item.hoe_iron', 'iron', (c, tier, acc) => { /* draw with tool.0..3, acc.k/K/r/g */ });
```
- `rockChunk(c, { ramp?, veins, ore, flecks })`: a faceted ¾ ore lump with 2×2 nuggets.
- `ingot(c, { ramp, mark: 'dot'|'ring'|'spiral'|'nine'|'crescent' })`: a stamped bar with a mint mark.
- `eggShape(c, [d, s, m, l])`: the ovoid used for the stone eggs.
- `weapons.art.ts` has its own `blade()`, `crescent()` and `malletHead()`, painted in diagonal coordinates
  (s = x−y along the weapon, p = x+y across it).

## Conventions

- Palette names only. Bronze is `straw` (lit) over `copper` (shade). Verdigris is `moss.3/4`. Gold uses `straw`
  (there is no gold ramp). Bone and horn use `paper`.
- Emissive ramps appear only on things that give light: the lit hand lantern, the Keeper's Pole flame, wick bead/dust,
  glow slime, embershard and ember accents, spirit glints on moonsteel and mistglass, the dreaming wick, and the
  Warden's Eye. The votive bear's honeycomb deliberately uses `autumn`, not `amber`, so it stays unlit.
- Glassy or pale items (mistglass, fogspar, glasswing pieces, fogwright pieces) use a fixed `indigo.2` or `slate.1`
  outline so they read on paper.
- All designs are original: the Hollen nine-dot, spirals and step-marks appear on the moonsteel bar, step keystone,
  sentinel core and bargain tablet.

## Verify

```
npx vite-node tools/art-preview.ts -- item.hoe_ item.relic_ --out .scratch/x.png --scale 6 --bg paper   # (+ --night)
npx tsc --noEmit        # no errors in src/art/items/depths
```
Proof sheets (category sheets on paper and dark at 6× and 1×, the tool-tier matrix, weapons rack, inventory mock
and a coverage diff) come from `npx vite-node .scratch/art-items-depths/proof.ts -- all`. The `.scratch` folder is
git-ignored; that script imports these modules directly and diffs ids against `tools/list-ids.ts` output.
