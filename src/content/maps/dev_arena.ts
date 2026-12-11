/**
 * `dev.arena` — the combat system's test cave (owner: combat). `?map=dev.arena`
 * - West hall (spot `west`): open floor for packs, two pillars, a storage-jar shelf (spot `jars`) for jar mimics.
 * - Centre (spot `default` / `centre`): a round 14-tile boss ring lit by four braziers (spot `boss` at its middle).
 * - East gallery (spot `east`): a cave pool, a lit vault lantern and a narrow corridor (path-following tests).
 * Debug: `monster <id> [n]`, `boss <id>`, `godmode`, `foes`, `killall` (see src/systems/combat/README.md).
 */
import type { MapDef } from '@/core/schema/world';

const W = 64, H = 34;

export default {
  id: 'dev.arena',
  name: 'Combat Arena',
  kind: 'cave',
  region: 'depths',
  width: W,
  height: H,
  ambient: [0.62, 0.58, 0.66],
  build(m) {
    m.fill('cave_wall');
    // west hall
    m.rect('cave_floor', 2, 4, 18, 26);
    m.rect('cave_wall', 8, 10, 2, 2);
    m.rect('cave_wall', 12, 20, 2, 2);
    // centre boss ring
    m.ellipse('cave_floor', 32, 17, 8, 8);
    // links
    m.rect('cave_floor', 19, 15, 6, 4);
    m.rect('cave_floor', 40, 16, 6, 3);
    // east gallery with a narrow corridor and a pool
    m.rect('cave_floor', 45, 6, 16, 22);
    m.rect('cave_wall', 50, 10, 1, 13);
    m.rect('cave_floor', 50, 16, 1, 2);
    m.ellipse('cave_water', 56, 23, 3, 2);
    // storage jars on the west wall (jar mimics hide among them)
    for (let i = 0; i < 6; i++) m.object('depths.storage_jar', 3 + i * 2, 4);
    m.object('depths.vault_lantern', 55, 8, { lit: true });
    // lights
    for (const [x, y] of [[26, 11], [38, 11], [26, 23], [38, 23]] as const) m.light(x, y, { radius: 96, color: [1, 0.78, 0.5], intensity: 1, flicker: 0.25 });
    for (const [x, y] of [[6, 8], [14, 16], [6, 26], [16, 27], [48, 9], [58, 14], [48, 26]] as const) m.light(x, y, { radius: 90, color: [1, 0.82, 0.58], intensity: 0.95, flicker: 0.2 });
    m.light(55, 8, { radius: 80, color: [1, 0.75, 0.45], intensity: 0.9, flicker: 0.3 });
    m.spot('default', 32, 21, 'up');
    m.spot('centre', 32, 21, 'up');
    m.spot('boss', 32, 15, 'down');
    m.spot('west', 10, 16, 'right');
    m.spot('jars', 8, 7, 'up');
    m.spot('east', 47, 17, 'right');
  },
} satisfies MapDef;
