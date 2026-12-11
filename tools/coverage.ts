/**
 * Art/content coverage dashboard for the orchestrator.
 *
 *   npx vite-node tools/coverage.ts -- [--out .scratch/devtools/coverage.md] [--all] [--json out.json]
 *
 * Prints (and writes) a markdown table per domain: needed, present, %, and the missing ids (first 20; --all = every id).
 * Domains: sprites per content kind (item, crop, tree, obj, terrain, char, portrait, animal, monster, build, ui, decor),
 * maps referenced by content vs defined, REQUIRED SPOTS placed, shops, sfx/music/ambience referenced vs defined.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { loadAll } from './validate/load';
import { expectedSprites } from './validate/art';
import { checkWorld } from './validate/world';
import { walkRefs } from './validate/refs';
import { scanCodeAudio } from './validate/audio';
import { Collector } from './validate/types';
import { ROOT, VIRTUAL_MAPS, requiredSpots } from './validate/known';

const argv = process.argv.slice(2).filter((a) => a !== '--');
const opt = (n: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : undefined; };
const all = argv.includes('--all');

interface Row { domain: string; needed: number; present: number; missing: string[] }

async function main(): Promise<void> {
  const t0 = performance.now();
  const warn = console.warn; const log = console.log; console.warn = () => {}; console.log = () => {};
  const data = await loadAll({ bake: false });
  const c = new Collector(data);
  const maps = await checkWorld(c);
  const graph = walkRefs(new Collector(data));
  console.warn = warn; console.log = log;
  const { content, art } = data;
  const rows: Row[] = [];
  const has = (id: string) => art.sources.has(id) || [...art.sources.keys()].some((k) => k.startsWith(`${id}@`));

  // sprites by domain
  const byDomain = new Map<string, Set<string>>();
  for (const e of expectedSprites(content, maps)) {
    if (e.optional) continue;
    (byDomain.get(e.domain) ?? byDomain.set(e.domain, new Set()).get(e.domain)!).add(e.sprite);
  }
  for (const [d, ids] of byDomain) {
    const list = [...ids];
    rows.push({ domain: `sprites: ${d}`, needed: list.length, present: list.filter(has).length, missing: list.filter((i) => !has(i)) });
  }

  // maps referenced by content (schedules, homes, buildings, fish, rites, festivals, warps)
  const refMaps = new Set<string>();
  for (const n of content.npcs.all()) { if (n.home) refMaps.add(n.home.map); for (const s of n.schedules ?? []) for (const st of s.stops) refMaps.add(st.map); }
  for (const b of content.buildings.all()) if (b.interior) refMaps.add(b.interior);
  for (const f of content.fish.all()) f.maps?.forEach((m) => refMaps.add(m));
  for (const r of content.rites.all()) if (r.location) refMaps.add(r.location.map);
  for (const f of content.festivals.all()) refMaps.add(f.map);
  for (const m of maps.values()) for (const w of m.map?.warps ?? []) refMaps.add(w.to.map.split(':')[0]);
  for (const m of requiredSpots().keys()) refMaps.add(m);
  const mapList = [...refMaps].map((m) => m.split(':')[0]).filter((m) => !VIRTUAL_MAPS.has(m));
  const uniqMaps = [...new Set(mapList)];
  rows.push({ domain: 'maps (referenced)', needed: uniqMaps.length, present: uniqMaps.filter((m) => content.maps.has(m)).length, missing: uniqMaps.filter((m) => !content.maps.has(m)) });

  // required spots
  const spotMissing: string[] = []; let spotNeeded = 0;
  for (const [m, spots] of requiredSpots()) {
    if (VIRTUAL_MAPS.has(m)) continue;
    const info = maps.get(m);
    for (const s of spots.keys()) { spotNeeded++; if (!info?.spots.has(s)) spotMissing.push(`${m}@${s}`); }
  }
  rows.push({ domain: 'required spots (cast.md)', needed: spotNeeded, present: spotNeeded - spotMissing.length, missing: spotMissing });

  // shops referenced by NPCs / festivals / recipes
  const shops = new Set<string>();
  for (const n of content.npcs.all()) if (n.shop) shops.add(n.shop);
  for (const f of content.festivals.all()) if (f.shop) shops.add(f.shop);
  for (const r of content.recipes.all()) if (r.unlock?.shop) shops.add(r.unlock.shop);
  rows.push({ domain: 'shops (referenced)', needed: shops.size, present: [...shops].filter((s) => content.shops.has(s)).length, missing: [...shops].filter((s) => !content.shops.has(s)) });

  // audio referenced by content + code
  const code = scanCodeAudio();
  const sfxIds = new Set([...graph.sfxRefs.keys(), ...code.sfx.keys()]);
  const musicIds = new Set([...code.music.keys(), ...content.maps.all().map((m) => m.music).filter((x): x is string => !!x), ...content.biomes.all().map((b) => b.music).filter((x): x is string => !!x)]);
  const ambIds = new Set([...code.ambience.keys(), ...content.maps.all().flatMap((m) => m.ambience ?? [])]);
  const audioRow = (domain: string, ids: Set<string>, reg: { has(id: string): boolean }) =>
    rows.push({ domain, needed: ids.size, present: [...ids].filter((i) => reg.has(i)).length, missing: [...ids].filter((i) => !reg.has(i)) });
  audioRow('sfx (referenced)', sfxIds, content.sfx);
  audioRow('music (referenced)', musicIds, content.music);
  audioRow('ambience (referenced)', ambIds, content.ambience);

  // registries overview
  const regs = Object.keys(content).filter((k) => k !== 'registry').map((k) => `${k} ${content.registry(k).size}`);

  const pct = (r: Row) => (r.needed ? Math.floor((100 * r.present) / r.needed) : 100);
  const L: string[] = ['# Coverage', '', `Generated by \`npx vite-node tools/coverage.ts\` on ${new Date().toISOString().slice(0, 16).replace('T', ' ')}.`, '',
    '| domain | needed | present | % | missing |', '|---|---:|---:|---:|---|'];
  for (const r of rows) {
    const miss = all ? r.missing : r.missing.slice(0, 20);
    L.push(`| ${r.domain} | ${r.needed} | ${r.present} | ${pct(r)}% | ${miss.map((m) => `\`${m}\``).join(' ')}${!all && r.missing.length > 20 ? ` … +${r.missing.length - 20}` : ''} |`);
  }
  const tn = rows.filter((r) => r.domain.startsWith('sprites')).reduce((a, r) => [a[0] + r.needed, a[1] + r.present], [0, 0]);
  L.push('', `**Sprites overall: ${tn[1]}/${tn[0]} (${tn[0] ? Math.floor((100 * tn[1]) / tn[0]) : 100}%)** · art files ${art.files.length}, sprite sources ${art.sources.size}`, '');
  L.push(`Registries: ${regs.join(' · ')}`, '');
  const md = L.join('\n');
  const out = resolve(ROOT, opt('out') ?? '.scratch/devtools/coverage.md');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, md);
  const json = opt('json');
  if (json) writeFileSync(resolve(ROOT, json), JSON.stringify(rows.map((r) => ({ ...r, pct: pct(r) })), null, 1));
  console.log(md);
  console.log(`\ncoverage: wrote ${out.replace(/\\/g, '/')} in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

main().catch((e) => { console.error('coverage: crashed', e); process.exit(3); });
