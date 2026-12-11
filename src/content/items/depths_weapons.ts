/**
 * Twenty-four weapons in four families. `weapon.level` is the floor around which each appears in loot tables.
 * Family identity (see docs/design/depths.md §6):
 *   blade  — balanced: 2.0 swings/s, 30 px reach, 6% crit ×1.75.
 *   staff  — reach and push: 1.4 swings/s, 42 px reach, heavy knockback, 4% crit ×1.6.
 *   sickle — fast and sharp: 2.8 swings/s, 24 px reach, 12% crit ×1.6; weak into armour.
 *   mallet — slow and crushing: 1.0 swings/s, 30 px reach, huge knockback, 3% crit ×2.5; breaks armour.
 * `tags` carry `obtain.<how>`: shop (Delvers' Lodge), chest, drop, boss, forge, gift.
 * Owner: depthsdata.
 */
import type { ItemDef, WeaponSpec } from '@/core/schema';

const FAMILY: Record<WeaponSpec['type'], Omit<WeaponSpec, 'type' | 'damage' | 'level'>> = {
  blade: { speed: 2.0, reach: 30, knockback: 24, critChance: 0.06, critMult: 1.75 },
  staff: { speed: 1.4, reach: 42, knockback: 44, critChance: 0.04, critMult: 1.6 },
  sickle: { speed: 2.8, reach: 24, knockback: 12, critChance: 0.12, critMult: 1.6 },
  mallet: { speed: 1.0, reach: 30, knockback: 64, critChance: 0.03, critMult: 2.5 },
};

const w = (id: string, name: string, type: WeaponSpec['type'], damage: [number, number], level: number, price: number,
  obtain: string, description: string, over: Partial<WeaponSpec> = {}, extra: Partial<ItemDef> = {}): ItemDef => ({
  id, name, description, category: 'weapon', price, stack: 1,
  tags: ['weapon', `weapon.${type}`, `obtain.${obtain}`],
  weapon: { type, damage, level, ...FAMILY[type], ...over },
  ...extra,
});

const DEFS: ItemDef[] = [
  // ── Blades ─────────────────────────────────────────────────────────────────
  w('rusted_delver_blade', 'Rusted Delver\'s Blade', 'blade', [3, 5], 1, 10, 'gift',
    'A short blade with a cord-wrapped grip that still smells of someone else\'s pipe smoke.'),
  w('copper_shortblade', 'Copper Shortblade', 'blade', [6, 9], 6, 150, 'shop',
    'A rosy-edged shortblade that hums faintly after every swing.', {}, { buyPrice: 600 }),
  w('iron_hewing_blade', 'Iron Hewing Blade', 'blade', [11, 15], 15, 400, 'shop',
    'A broad iron blade with a fuller that whistles low as it cuts the air.', {}, { buyPrice: 2200 }),
  w('vault_sword', 'Vault-Keeper\'s Sword', 'blade', [17, 22], 25, 700, 'chest',
    'A long, plain sword whose pommel is a tiny bronze lantern, cold to the touch.'),
  w('seamcutter', 'Seamcutter', 'blade', [26, 33], 40, 1200, 'boss',
    'A mistglass-edged blade that trails a thread of fog behind each stroke.', { critChance: 0.08 }),
  w('moonsteel_longblade', 'Moonsteel Longblade', 'blade', [36, 46], 55, 2400, 'forge',
    'A long blue-white blade that rings like a struck bowl and leaves frost on the scabbard.'),

  // ── Staffs ─────────────────────────────────────────────────────────────────
  w('cedar_staff', 'Cedar Walking Staff', 'staff', [4, 6], 1, 40, 'shop',
    'A knobbed cedar staff, sticky with resin near the top where no hand goes.', {}, { buyPrice: 250 }),
  w('lantern_pole', 'Lantern Pole', 'staff', [9, 13], 12, 260, 'shop',
    'A lamplighter\'s pole with a brass hook that clinks against stone as you walk.', {}, { buyPrice: 1400 }),
  w('iron_shod_staff', 'Iron-Shod Staff', 'staff', [14, 19], 20, 450, 'chest',
    'An oak staff capped with iron that rings sharply when it taps the floor.'),
  w('keepers_pole', 'Keeper\'s Pole', 'staff', [20, 27], 30, 900, 'boss',
    'The Unlit Keeper\'s pole, its lamp-cage now holding a small, patient flame.',
    { knockback: 52 }, { effect: { id: 'glow', value: 64 } }),
  w('fogpiercer_staff', 'Fogpiercer', 'staff', [25, 33], 36, 1000, 'chest',
    'A staff tipped with a mistglass point that parts the fog in a narrow, cold lane.'),
  w('emberwood_staff', 'Emberwood Staff', 'staff', [32, 42], 46, 1500, 'chest',
    'A staff of root-wood from the hot deep that stays warm as a sleeping cat.'),

  // ── Sickles ────────────────────────────────────────────────────────────────
  w('grass_hook', 'Grass Hook', 'sickle', [2, 4], 2, 30, 'shop',
    'A field hook sharpened for fighting, its edge bright against a grass-stained back.', {}, { buyPrice: 300 }),
  w('moss_reaper', 'Moss Reaper', 'sickle', [4, 6], 8, 120, 'drop',
    'A little sickle so furred with green moss that it swings without a sound.'),
  w('whisker_crescent', 'Whisker Crescent', 'sickle', [8, 11], 20, 500, 'boss',
    'A pale crescent ground from Old Gutterwhisker\'s whisker-bone, slick and cool as a wet stone.',
    { critChance: 0.14 }),
  w('silver_moon_sickle', 'Silver Moon Sickle', 'sickle', [11, 14], 27, 700, 'shop',
    'A thin silver crescent that catches lamplight like a new moon in a puddle.', {}, { buyPrice: 4200 }),
  w('glasswing_sickle', 'Glasswing Sickle', 'sickle', [14, 18], 34, 950, 'drop',
    'A sickle with a blade of fused glasswing scales that chime softly as you swing.'),
  w('cinder_crescent', 'Cinder Crescent', 'sickle', [19, 24], 48, 1400, 'chest',
    'A black crescent with a red-hot inner edge that hisses when it touches damp air.', { critChance: 0.15 }),

  // ── Mallets ────────────────────────────────────────────────────────────────
  w('rice_pounder', 'Rice-Pounder Mallet', 'mallet', [8, 12], 4, 80, 'shop',
    'A wooden mochi mallet whose head is still dusted with old rice flour.', {}, { buyPrice: 500 }),
  w('crock_breaker', 'Crock-Breaker', 'mallet', [12, 17], 10, 220, 'boss',
    'A mallet banded with the Brine Crock\'s iron hoops, faintly smelling of plum vinegar.'),
  w('cooper_mallet', 'Cooper\'s Mallet', 'mallet', [16, 22], 16, 380, 'chest',
    'A barrel-maker\'s mallet with a hornbeam head that lands with a deep, round thud.'),
  w('stonebreaker_maul', 'Stonebreaker Maul', 'mallet', [22, 30], 24, 650, 'shop',
    'A long-handled maul whose granite head leaves grit on your palms.', {}, { buyPrice: 3600 }),
  w('kilnback_maul', 'Kilnback Maul', 'mallet', [44, 58], 50, 2000, 'boss',
    'A maul cut from Old Kilnback\'s shell-brick, glowing dull orange along every crack.', { knockback: 72 }),
  w('heartstone_mallet', 'Heartstone Mallet', 'mallet', [56, 72], 58, 2800, 'chest',
    'A mallet of moonmilk stone that thrums with a slow heartbeat on each blow.'),
];

export default DEFS;
