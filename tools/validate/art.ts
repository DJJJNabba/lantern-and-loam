/**
 * Art coverage: the sprite ids content expects (ARCHITECTURE §5/§9, ART_BIBLE §4), their frame counts, sizes,
 * animation names, nine-slice meta, palette range, and orphan sprites. Owner: devtools.
 */
import type { BakedSprite } from '@/core/art';
import type { Content } from '@/core/content';
import { Collector } from './types';
import type { MapInfo } from './world';
import { CHAR_ANIMS, CONTENT_SPRITE_PREFIXES, EMOTIONS, UI_ICONS, UI_NINE, UI_SKIN } from './known';

export type ArtDomain = 'item' | 'crop' | 'tree' | 'obj' | 'terrain' | 'char' | 'portrait' | 'animal' | 'monster' | 'build' | 'ui' | 'decor';

export interface Expect {
  sprite: string;
  domain: ArtDomain;
  /** `registry:id` (or file) that needs it. */
  owner: string;
  minFrames?: number;
  /** Exact frame-count rule, e.g. dual-grid terrain: multiple of 16. */
  framesMultipleOf?: number;
  anims?: string[];
  size?: [number, number];
  /** [minW, maxW, minH, maxH] */
  sizeRange?: [number, number, number, number];
  nine?: boolean;
  wallSet?: boolean;
  /** Missing is only informational (e.g. water drawn by a shader). */
  optional?: boolean;
}

/** Every sprite id that content (and ARCHITECTURE §9) expects to exist. */
export function expectedSprites(content: Content, maps?: Map<string, MapInfo>): Expect[] {
  const out: Expect[] = [];
  const add = (e: Expect) => out.push(e);
  for (const d of content.items.all()) add({ sprite: d.sprite ?? `item.${d.id}`, domain: 'item', owner: `items:${d.id}`, size: [16, 16] });
  for (const d of content.crops.all()) add({ sprite: d.sprite ?? `crop.${d.id}`, domain: 'crop', owner: `crops:${d.id}`, size: [16, 32], minFrames: (d.stages?.length ?? 0) + 1 + (d.regrowDays ? 1 : 0) });
  for (const d of content.trees.all()) add({ sprite: d.sprite ?? `tree.${d.id}`, domain: 'tree', owner: `trees:${d.id}`, minFrames: (d.stages?.length ?? 0) + 1, sizeRange: [16, 64, 16, 96] });
  for (const d of content.objects.all()) {
    const isMachine = d.behavior === 'machine';
    add({
      sprite: d.sprite ?? `obj.${d.id}`, domain: 'obj', owner: `objects:${d.id}`,
      minFrames: d.connects ? 16 : d.variants ?? 1, anims: isMachine ? ['idle', 'working', 'done'] : undefined,
    });
  }
  for (const d of content.terrains.all()) {
    if (d.kind === 'void') continue;
    add({
      sprite: d.sprite ?? `terrain.${d.id}`, domain: 'terrain', owner: `terrains:${d.id}`, size: [16, 16],
      framesMultipleOf: d.autotile === 'dual' ? 16 : undefined, wallSet: d.autotile === 'wall', optional: d.autotile === 'water',
    });
  }
  for (const d of content.npcs.all()) {
    add({ sprite: d.sprite ?? `char.${d.id}`, domain: 'char', owner: `npcs:${d.id}`, size: [24, 32], anims: CHAR_ANIMS });
    add({ sprite: d.portrait ?? `portrait.${d.id}`, domain: 'portrait', owner: `npcs:${d.id}`, size: [48, 48], anims: EMOTIONS });
  }
  for (const d of content.animals.all()) add({ sprite: d.sprite ?? `animal.${d.id}`, domain: 'animal', owner: `animals:${d.id}`, sizeRange: [8, 48, 8, 48] });
  for (const d of content.monsters.all()) add({ sprite: d.sprite ?? `monster.${d.id}`, domain: 'monster', owner: `monsters:${d.id}`, sizeRange: d.boss ? [32, 128, 32, 128] : [8, 40, 8, 40] });
  for (const d of content.buildings.all()) {
    const obj = d.object ? content.objects.find(d.object) : undefined;
    if (obj) continue; // drawn through its object def (covered above)
    add({ sprite: `build.${d.id}`, domain: 'build', owner: `buildings:${d.id}` });
  }
  for (const id of UI_SKIN) add({ sprite: id, domain: 'ui', owner: 'docs/ARCHITECTURE.md', nine: UI_NINE.has(id) });
  for (const id of UI_ICONS) add({ sprite: id, domain: 'ui', owner: 'docs/ARCHITECTURE.md', size: [12, 12] });
  if (maps) {
    const seen = new Set<string>();
    for (const m of maps.values()) for (const dc of m.map?.decor ?? []) {
      if (seen.has(dc.sprite)) continue; seen.add(dc.sprite);
      add({ sprite: dc.sprite, domain: 'decor', owner: `maps:${m.id}` });
    }
  }
  return out;
}

function animNames(b: BakedSprite): Set<string> {
  const s = new Set<string>();
  for (const k of Object.keys(b.anims ?? {})) { s.add(k); s.add(k.replace(/_/g, '.')); }
  return s;
}

export async function checkArt(root: Collector, maps: Map<string, MapInfo>): Promise<{ expected: Expect[]; present: Set<string> }> {
  const c = root.in('art');
  const { art, content } = c.data;
  const expected = expectedSprites(content, maps);
  const variantBase = new Set([...art.sources.keys()].filter((k) => k.includes('@')).map((k) => k.slice(0, k.indexOf('@'))));
  const present = new Set<string>();
  const missingByOwnerFile = new Map<string, { domain: string; ids: string[]; total: number }>();

  let palSize = 256;
  try { palSize = (await import('@/art/palette')).palette.size; }
  catch (e) { c.warn('palette', 'src/art/palette.ts', `palette failed to load (${(e as Error).message}); index range check uses 256`); }

  const byFileDomain = (file: string, domain: string) => {
    const k = `${file}|${domain}`;
    return missingByOwnerFile.get(k) ?? missingByOwnerFile.set(k, { domain, ids: [], total: 0 }).get(k)!;
  };
  for (const e of expected) {
    const file = (e.owner.includes(':') ? c.data.fileOf(e.owner) : e.owner) ?? '';
    const bucket = byFileDomain(file, e.domain);
    bucket.total++;
    const ok = art.sources.has(e.sprite) || variantBase.has(e.sprite);
    if (!ok) { if (!e.optional) bucket.ids.push(e.sprite); continue; }
    present.add(e.sprite);
    const b = art.baked.get(e.sprite);
    if (!b) continue; // not baked (bake failed or --no-bake)
    const n = b.frames.length;
    const where = `sprite:${e.sprite}`;
    if (e.minFrames && n < e.minFrames) c.error('sprite-frames', where, `${e.sprite} has ${n} frame${n === 1 ? '' : 's'}, ${e.owner} needs ≥ ${e.minFrames}`);
    if (e.framesMultipleOf && (n < e.framesMultipleOf || n % e.framesMultipleOf)) c.error('sprite-frames', where, `${e.sprite} has ${n} frames; dual-grid terrain needs a multiple of ${e.framesMultipleOf}`);
    if (e.wallSet && !b.meta?.wall) c.warn('sprite-wallset', where, `${e.sprite}: wall terrain sprite is not a wallSet (no meta.wall)`);
    if (e.size && (b.w !== e.size[0] || b.h !== e.size[1])) c.warn('sprite-size', where, `${e.sprite} is ${b.w}×${b.h}, expected ${e.size[0]}×${e.size[1]}`);
    if (e.sizeRange) {
      const [a0, a1, h0, h1] = e.sizeRange;
      if (b.w < a0 || b.w > a1 || b.h < h0 || b.h > h1) c.warn('sprite-size', where, `${e.sprite} is ${b.w}×${b.h}, expected ${a0}–${a1} × ${h0}–${h1}`);
    }
    if (e.anims) {
      const have = animNames(b);
      const miss = e.anims.filter((a) => !have.has(a));
      if (miss.length) {
        const sev = e.domain === 'obj' ? 'info' : 'error';
        if (!(e.domain === 'obj' && b.frames.length === 1)) c.add(sev, 'sprite-anims', where, `${e.sprite} lacks anim${miss.length === 1 ? '' : 's'}: ${miss.slice(0, 12).join(', ')}${miss.length > 12 ? ` … (+${miss.length - 12})` : ''}`);
      }
    }
    if (e.nine && !b.meta?.slice) c.error('sprite-nine', where, `${e.sprite} is a nine-slice skin but has no meta.slice`);
  }
  for (const [k, v] of missingByOwnerFile) {
    if (!v.ids.length) continue;
    const file = k.split('|')[0];
    c.gap('sprite-missing', file || 'docs/ARCHITECTURE.md', `${v.ids.length}/${v.total} ${v.domain} sprites missing: ${v.ids.slice(0, 10).join(', ')}${v.ids.length > 10 ? ` … (+${v.ids.length - 10})` : ''}`);
  }

  // every baked sprite: frame sizes consistent, palette range, anim frame refs
  for (const [id, b] of art.baked) {
    const where = `sprite:${id}`;
    let bad = 0;
    for (const f of b.frames) {
      if (f.w !== b.w || f.h !== b.h || f.idx.length !== f.w * f.h) { c.error('sprite-frame-size', where, `${id}: a frame is ${f.w}×${f.h} (${f.idx.length} px), sprite says ${b.w}×${b.h}`); break; }
      for (let i = 0; i < f.idx.length; i++) if (f.idx[i] >= palSize) bad++;
    }
    if (bad) c.error('palette-range', where, `${id}: ${bad} pixel${bad === 1 ? '' : 's'} use palette indices ≥ ${palSize}`);
    for (const [name, a] of Object.entries(b.anims ?? {})) {
      if (a.frames.some((fi) => fi < 0 || fi >= b.frames.length)) c.error('sprite-anim-frame', where, `${id}: anim "${name}" references a frame out of range`);
    }
  }

  // orphans: content-domain sprites nobody expects
  const want = new Set(expected.map((e) => e.sprite));
  const orphans = new Map<string, string[]>();
  for (const [id, rec] of art.sources) {
    if (id.includes('@')) continue; // seasonal variants follow their base sprite
    if (!CONTENT_SPRITE_PREFIXES.some((p) => id.startsWith(p))) continue;
    if (!want.has(id)) (orphans.get(rec.file) ?? orphans.set(rec.file, []).get(rec.file)!).push(id);
  }
  for (const [file, ids] of orphans) {
    c.info('sprite-orphan', file, `${ids.length} sprite${ids.length === 1 ? '' : 's'} not referenced by any content definition (fine if code draws them): ${ids.slice(0, 12).join(', ')}${ids.length > 12 ? ` … (+${ids.length - 12})` : ''}`);
  }
  return { expected, present };
}
