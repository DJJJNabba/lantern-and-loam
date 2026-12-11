# art/combat — combat fx sprites (owner: combat)

`combat.art.ts`. Light masks (white / `mist` / `snow`) tinted at draw time by `src/systems/combat/draw.ts`.

| Id | Frames | Use |
|---|---|---|
| `fx.combat.arc.<blade\|sickle\|staff\|mallet>.<r\|d>` | 5 (grow, full, full, dither fade ×2), 72×72, centre | swing crescents facing east (`r`) and south-east (`d`); drawn 8-way by 90° rotation, reverse sweeps mirrored |
| `fx.combat.ring.<r>` | 2 (solid, dashed) | telegraph outlines; r ∈ 8 10 12 14 16 18 20 24 28 32 40 48 56 64 72 80 |
| `fx.combat.disc.<r>` | 1 | dithered fill (telegraph progress, puddles, clouds) |
| `fx.combat.dash`, `fx.combat.chevron` | 1 | line / cone / fan telegraphs |
| `fx.combat.tell` | 1 | "!" over a winding-up monster |
| `fx.combat.crack`, `fx.combat.crack.big` | 4 | mallet ground cracks |
| `fx.combat.water_bead`, `ore_shard`, `slag_glob`, `coal`, `homing_flame` | 1–2 | projectiles (`homing_flame` is emissive `spirit`) |
| `fx.combat.votive` | 2 (lit, dark) | the Delving Dream's phase-2 votive lights |
| `ui.combat.dodge` | 1, 16×16 | touch dodge button glyph |
| `combat.blob.<s\|m\|l\|xl>` | 2 (`idle`, `move` anims) | placeholder monster bodies until `monster.<id>` sheets exist |

Verify: `npx vite-node tools/art-preview.ts -- fx.combat combat.blob ui.combat --out .scratch/combat/art.png --scale 4 --bg grass`
