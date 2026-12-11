/**
 * A WEEK OF VILLAGE LIFE (qa-town): the real npc system walks all 28 villagers over the real maps at an accelerated
 * clock (speed 20, sampled every 10 game minutes, player parked out of the way on cloudgate so villagers walk
 * unwatched). Default: a spring week (clear) + rain Thursday + mist Saturday + winter snow Tuesday. `QA_LONG=1`: every
 * weekday × {clear, rain, mist} × 4 seasons (+ snow in winter) = 91 days.
 *
 * Checks (failures only for invariants; everything else is listed in .scratch/qa-town/life/*.json|md):
 * plan resolved · arrives at every stop (missed / late) · stuck (stationary off-stop ≥ 60 min) · sleeps in own bed ·
 * two villagers on one tile ≥ 30 min · stands on a warp · shops staffed while open · square vs cast.md · children at
 * school · Lune nocturnal · Fen Tue/Sat only · Sable mist only. Heat maps: .scratch/qa-town/heat/<map>.png.
 * `QA_DOCS=1` also writes docs/qa/town-schedules.md.
 *
 * Run: npx vitest run tests/qa/town/village-life.test.ts            (~15 s)
 *      QA_LONG=1 npx vitest run tests/qa/town/village-life.test.ts  (~2 min)
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Season, Weather } from '@/core/types';
import type { Harness } from '../../integration/_harness';
import { readPng, writePng } from '../../../tools/png';
import { DOW, simulateDay, stopTile, type DayRun } from './_life';
import { LONG, OUT, ROOT, harness, hhmm, inArea, mdTable, writeOut } from './_town';

let h: Harness;
const runs: DayRun[] = [];
const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const YEAR: Record<string, number> = { clear: 1, rain: 2, mist: 3, snow: 4 };

beforeAll(async () => {
  h = await harness(5);
  const days: { season: Season; day: number; weather: Weather }[] = [];
  if (LONG) {
    for (const season of SEASONS) for (const weather of ['clear', 'rain', 'mist'] as Weather[]) for (let d = 1; d <= 7; d++) days.push({ season, day: d, weather });
    for (let d = 1; d <= 7; d++) days.push({ season: 'winter', day: d, weather: 'snow' });
  } else {
    for (let d = 1; d <= 7; d++) days.push({ season: 'spring', day: d, weather: 'clear' });
    days.push({ season: 'spring', day: 4, weather: 'rain' }, { season: 'spring', day: 6, weather: 'mist' }, { season: 'winter', day: 2, weather: 'snow' });
  }
  for (const d of days) runs.push(simulateDay(h, { ...d, year: YEAR[d.weather] }));
}, 900_000);

const sq = (spot: string): boolean => spot.startsWith('square.') || spot.startsWith('pantry.awning') || spot === 'lantern.post.1' || spot === 'chime.post';

interface Finding { day: string; npc: string; what: string }

describe('village life', () => {
  it('every villager resolves a plan every day; Fen is here Tue/Sat only, Sable only in mist', () => {
    const bad: string[] = [];
    for (const r of runs) {
      for (const [id, p] of Object.entries(r.plans)) {
        if (p.plan === 'none' || !p.stops.length) bad.push(`${r.key}: ${id} has no plan`);
        const present = r.samples[id]!.some((s) => s.map !== 'offstage');
        if (id === 'fen' && present !== (r.dow === 1 || r.dow === 5)) bad.push(`${r.key}: fen present=${present}`);
        if (id === 'sable' && present !== (r.weather === 'mist')) bad.push(`${r.key}: sable present=${present}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('arrival audit: missed and late stops, stuck villagers, off-stop, beds, shared tiles, warps', () => {
    const g = h.g;
    const missed: Finding[] = [], late: Finding[] = [], stuck: Finding[] = [], bed: Finding[] = [], shared: Finding[] = [], onWarp: Finding[] = [], offStop: Finding[] = [];
    let stopsSeen = 0, arrivedOnTime = 0;
    const awayBeds = new Set<string>();
    for (const r of runs) {
      for (const [id, samples] of Object.entries(r.samples)) {
        const stops = r.plans[id]!.stops;
        // arrivals
        for (let i = 0; i < stops.length; i++) {
          const st = stops[i]!;
          if (st.map === 'offstage') continue;
          if (st.time > 1540) continue;
          stopsSeen++;
          const arr = samples.find((s) => s.stop === i && s.arrived);
          const until = stops[i + 1]?.time ?? 1560;
          if (!arr) { missed.push({ day: r.key, npc: id, what: `${hhmm(st.time)} ${st.map}/${st.spot} never reached (next ${hhmm(until)})` }); continue; }
          const delay = arr.t - st.time;
          if (delay > 90) late.push({ day: r.key, npc: id, what: `${hhmm(st.time)} ${st.map}/${st.spot} reached ${hhmm(arr.t)} (+${delay} min)` });
          else arrivedOnTime++;
          // off-stop: arrived somewhere else than the stop
          const tile = stopTile(g, st);
          if (tile && arr.map === st.map) {
            const d = Math.max(Math.abs(arr.tx - tile.tx), Math.abs(arr.ty - tile.ty));
            if (d > 1) offStop.push({ day: r.key, npc: id, what: `${st.map}/${st.spot} (${tile.tx},${tile.ty}) arrived at ${arr.tx},${arr.ty}` });
          } else if (tile && arr.map !== st.map) offStop.push({ day: r.key, npc: id, what: `${st.map}/${st.spot} arrived on ${arr.map} ${arr.tx},${arr.ty}` });
          if (tile) {
            const w = g.world.map(st.map).warps.find((x) => inArea(x, tile.tx, tile.ty));
            if (w) onWarp.push({ day: r.key, npc: id, what: `${st.map}/${st.spot} is on a ${w.kind} warp → ${w.to.map}` });
          }
        }
        // stuck: walking but not moving for >= 60 min
        let runStart = -1;
        for (let k = 1; k < samples.length; k++) {
          const a = samples[k]!, b = samples[k - 1]!;
          const still = !a.arrived && a.map !== 'offstage' && a.map === b.map && a.tx === b.tx && a.ty === b.ty && !b.arrived;
          if (still) { if (runStart < 0) runStart = b.t; if (a.t - runStart >= 60) { stuck.push({ day: r.key, npc: id, what: `${a.map} ${a.tx},${a.ty} from ${hhmm(runStart)} (stop ${a.stop})` }); runStart = -1e9; } }
          else if (runStart !== -1e9 || a.arrived) runStart = -1;
        }
        // bed at 01:50: the plan's last sleep stop (Fen under the ropeway roof in bad weather, Maren at the cabin on
        // Sundays), else home
        const def = g.content.npcs.find(id)!;
        const last = samples[samples.length - 1]!;
        const sleepStop = [...stops].reverse().find((s) => s.doing === 'sleep');
        const want = sleepStop ?? def.home;
        if (sleepStop && (sleepStop.map !== def.home.map || sleepStop.spot !== def.home.spot)) awayBeds.add(`${id}: ${r.plans[id]!.plan} sleeps at ${sleepStop.map}/${sleepStop.spot} (home ${def.home.map}/${def.home.spot})`);
        const home = g.world.hasMap(want.map) ? g.world.map(want.map).spot(want.spot) : undefined;
        if (last.map !== 'offstage' && (!home || last.map !== want.map || Math.abs(last.tx - home.tx) + Math.abs(last.ty - home.ty) > 1 || last.doing !== 'sleep')) {
          bed.push({ day: r.key, npc: id, what: `at ${hhmm(last.t)}: ${last.map} ${last.tx},${last.ty} doing ${last.doing ?? '-'} (bed ${want.map}/${want.spot})` });
        }
      }
      // shared tiles (both arrived, same tile, >= 30 min)
      const ids = Object.keys(r.samples);
      const n = r.samples[ids[0]!]!.length;
      const runs2 = new Map<string, number>();
      for (let k = 0; k < n; k++) {
        const occ = new Map<string, string[]>();
        for (const id of ids) {
          const s = r.samples[id]![k];
          if (!s || !s.arrived || s.map === 'offstage') continue;
          const key = `${s.map}:${s.tx},${s.ty}`;
          occ.set(key, [...(occ.get(key) ?? []), id]);
        }
        const now = new Set<string>();
        for (const [key, who] of occ) if (who.length > 1) {
          const kk = `${key}:${who.join('+')}`; now.add(kk);
          const c = (runs2.get(kk) ?? 0) + 1; runs2.set(kk, c);
          if (c === 3) shared.push({ day: r.key, npc: who.join('+'), what: `${key} from ${hhmm(r.samples[ids[0]!]![k - 2]!.t)}` });
        }
        for (const kk of [...runs2.keys()]) if (!now.has(kk)) runs2.delete(kk);
      }
    }
    const uniq = (f: Finding[]): Finding[] => { const s = new Set<string>(); return f.filter((x) => { const k = `${x.npc}|${x.what.replace(/\d\d:\d\d|\+\d+ min|at \d+,\d+|from \S+/g, '')}`; if (s.has(k)) return false; s.add(k); return true; }); };
    const report = { days: runs.length, stopsSeen, arrivedOnTime, missed, late, stuck, bed, shared, onWarp: uniq(onWarp), offStop, awayBeds: [...awayBeds] };
    writeOut('life/arrivals.json', report);
    const sec = (title: string, f: Finding[], max = 80): string => `\n## ${title} (${f.length})\n${mdTable(['day', 'npc', 'what'], f.slice(0, max).map((x) => [x.day, x.npc, x.what]))}${f.length > max ? `\n… ${f.length - max} more in arrivals.json` : ''}`;
    writeOut('life/arrivals.md', [`# Village life — ${runs.length} days, ${stopsSeen} stops, ${arrivedOnTime} reached within 90 min`,
      sec('Missed stops', missed), sec('Late (> 90 min)', late), sec('Stuck ≥ 60 min', stuck), sec('Not in own bed at 01:50', bed),
      sec('Two on one tile ≥ 30 min', shared), sec('Stop on a warp', uniq(onWarp)), sec('Arrived off the stop', offStop),
      `\n## Sleeps away from home by design (${awayBeds.size})\n${[...awayBeds].map((x) => `- ${x}`).join('\n')}`].join('\n'));
    console.log(`days ${runs.length}: stops ${stopsSeen}, on time ${arrivedOnTime}, missed ${missed.length}, late ${late.length}, stuck ${stuck.length}, bed ${bed.length}, shared ${shared.length}, warp ${uniq(onWarp).length}, off-stop ${offStop.length}`);
    expect(stopsSeen).toBeGreaterThan(runs.length * 150);
    // invariants that hold today and must keep holding
    expect(stuck.map((s) => `${s.day} ${s.npc} ${s.what}`)).toEqual([]);
    expect(uniq(onWarp).map((s) => `${s.npc} ${s.what}`)).toEqual([]);
    expect(bed.map((s) => `${s.day} ${s.npc} ${s.what}`)).toEqual([]);
  });

  it('shops are staffed whenever they are open', () => {
    const gaps: string[] = [];
    const notes: string[] = [];
    const total: Record<string, { open: number; away: number; awayPlanned: number }> = {};
    for (const r of runs) {
      for (const s of r.shops) {
        const t = (total[s.shop] ??= { open: 0, away: 0, awayPlanned: 0 });
        if (s.open) { t.open++; continue; }
        t.away++;
        if (s.planned) { t.awayPlanned++; gaps.push(`${r.key} ${hhmm(s.t)} ${s.shop}: keeper should be at the counter but is not (note: ${s.note ? 'Back at…' : 'none'})`); }
        else if (!s.note) gaps.push(`${r.key} ${hhmm(s.t)} ${s.shop}: open hours, nobody there, no note`);
        else notes.push(`${r.key} ${hhmm(s.t)} ${s.shop}: errand note`);
      }
    }
    writeOut('life/shops.json', { total, gaps, notes });
    const per = Object.entries(total).map(([k, v]) => `${k} open ${v.open} / away ${v.away} (late keeper ${v.awayPlanned})`);
    console.log(per.join('\n'));
    console.log(gaps.slice(0, 40).join('\n'));
    // a keeper who should be at the counter by their own plan but is not = the shop looks closed
    expect(Object.keys(total).length).toBeGreaterThan(8);
    writeOut('life/shops.md', `# Shop staffing\n\n${mdTable(['shop', 'open samples', 'away samples', 'away although planned at counter'], Object.entries(total).map(([k, v]) => [k, v.open, v.away, v.awayPlanned]))}\n\n## Gaps\n${gaps.map((x) => `- ${x}`).join('\n')}`);
  });

  it('children at school on weekdays, Lune is nocturnal, the square roughly matches cast.md', () => {
    const issues: string[] = [];
    for (const r of runs) {
      const at = (id: string, t: number) => r.samples[id]!.find((s) => s.t >= t);
      if (r.dow <= 4) for (const kid of ['pim', 'juno']) for (const t of [600, 720]) {
        const s = at(kid, t);
        if (s && s.map !== 'int.school') issues.push(`${r.key} ${hhmm(t)} ${kid} not at school (${s.map} ${s.tx},${s.ty})`);
      }
      const lune = at('lune', 1380);
      if (lune && lune.doing === 'sleep') issues.push(`${r.key} 23:00 lune asleep`);
      const luneDay = at('lune', 600);
      if (luneDay && luneDay.doing !== 'sleep' && luneDay.doing !== 'nap') issues.push(`${r.key} 10:00 lune awake (${luneDay.doing}) — night owl?`);
    }
    // square hour by hour vs cast.md
    const cast = readFileSync(join(ROOT, 'docs/design/cast.md'), 'utf8');
    const tbl = cast.slice(cast.indexOf('## Who is in the square'), cast.indexOf('## Who knows what'));
    const rows = tbl.split('\n').filter((l) => /^\| \d\d/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));
    const cols: [string, (r: DayRun) => boolean][] = [
      ['Tue clear', (r) => r.season === 'spring' && r.dow === 1 && r.weather === 'clear'],
      ['Wed clear', (r) => r.season === 'spring' && r.dow === 2 && r.weather === 'clear'],
      ['Sat clear', (r) => r.season === 'spring' && r.dow === 5 && r.weather === 'clear'],
      ['Sun clear', (r) => r.season === 'spring' && r.dow === 6 && r.weather === 'clear'],
      ['Rain Thu', (r) => r.season === 'spring' && r.dow === 3 && r.weather === 'rain'],
      ['Snow Tue (winter)', (r) => r.season === 'winter' && r.dow === 1 && r.weather === 'snow'],
    ];
    const names = (s: string): string[] => s === '—' || !s ? [] : s.split(',').map((x) => x.replace(/\(.*?\)/g, '').trim().toLowerCase()).filter(Boolean);
    const squareRows: (string | number)[][] = [];
    let agree = 0, cells = 0;
    for (const row of rows) {
      const hour = parseInt(row[0]!, 10);
      if (Number.isNaN(hour) || row[0]!.includes('+')) continue;
      const out: string[] = [String(hour).padStart(2, '0')];
      cols.forEach(([, pick], ci) => {
        const r = runs.find(pick);
        if (!r) { out.push('(not run)'); return; }
        const seen = new Set<string>();
        for (const [id, ss] of Object.entries(r.samples)) for (const s of ss) {
          if (s.t < hour * 60 || s.t >= hour * 60 + 60 || !s.arrived || s.map !== 'kettlewick') continue;
          const st = r.plans[id]!.stops[s.stop];
          if (st && st.map === 'kettlewick' && sq(st.spot)) seen.add(id);
        }
        const want = new Set(names(row[ci + 1] ?? ''));
        const miss = [...want].filter((x) => !seen.has(x)), extra = [...seen].filter((x) => !want.has(x));
        cells++; if (!miss.length && !extra.length) agree++;
        out.push(!miss.length && !extra.length ? `✓ ${[...seen].join(', ') || '—'}` : `${[...seen].join(', ') || '—'}${miss.length ? ` · missing ${miss.join(', ')}` : ''}${extra.length ? ` · extra ${extra.join(', ')}` : ''}`);
      });
      squareRows.push(out);
    }
    writeOut('life/square.md', `# The square, hour by hour — simulated vs cast.md (${agree}/${cells} cells agree)\n\n${mdTable(['h', ...cols.map((c) => c[0])], squareRows)}\n`);
    writeOut('life/people.json', issues);
    console.log(`square cells agree ${agree}/${cells}; people issues ${issues.length}\n${issues.slice(0, 30).join('\n')}`);
    expect(issues.filter((i) => i.includes('not at school'))).toEqual([]);
  });

  it('heat maps of where villagers spend their time + per-villager timelines', () => {
    const g = h.g;
    const heat = new Map<string, Map<number, number>>();
    for (const r of runs) for (const ss of Object.values(r.samples)) for (const s of ss) {
      if (s.map === 'offstage') continue;
      const m = heat.get(s.map) ?? new Map<number, number>(); heat.set(s.map, m);
      const k = s.ty * 1000 + s.tx; m.set(k, (m.get(k) ?? 0) + 1);
    }
    let written = 0;
    for (const [mapId, counts] of heat) {
      const m = g.world.map(mapId);
      const W = m.width * 16, H = m.height * 16;
      const basePath = join(OUT, 'heat', 'base', `${mapId}.png`);
      let rgba: Uint8Array;
      if (existsSync(basePath)) { const b = readPng(basePath); if (b.w !== W || b.h !== H) continue; rgba = b.rgba; for (let i = 0; i < rgba.length; i += 4) { rgba[i] = rgba[i]! * 0.55; rgba[i + 1] = rgba[i + 1]! * 0.55; rgba[i + 2] = rgba[i + 2]! * 0.55; } }
      else {
        rgba = new Uint8Array(W * H * 4);
        for (let ty = 0; ty < m.height; ty++) for (let tx = 0; tx < m.width; tx++) {
          const c = m.isSolid(tx, ty) ? 30 : 70;
          for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const i = ((ty * 16 + y) * W + tx * 16 + x) * 4; rgba[i] = c; rgba[i + 1] = c; rgba[i + 2] = c; rgba[i + 3] = 255; }
        }
      }
      const max = Math.max(...counts.values());
      for (const [k, c] of counts) {
        const tx = k % 1000, ty = Math.floor(k / 1000);
        const v = Math.log(1 + c) / Math.log(1 + max);
        const col = v > 0.66 ? [255, 60 + 160 * (1 - v), 40] : v > 0.33 ? [255, 200, 40] : [60, 200, 255];
        for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) {
          const px = tx * 16 + x, py = ty * 16 + y;
          if (px >= W || py >= H) continue;
          const i = (py * W + px) * 4; const a = 0.35 + 0.6 * v;
          rgba[i] = rgba[i]! * (1 - a) + col[0]! * a; rgba[i + 1] = rgba[i + 1]! * (1 - a) + col[1]! * a; rgba[i + 2] = rgba[i + 2]! * (1 - a) + col[2]! * a; rgba[i + 3] = 255;
        }
      }
      writePng(join(OUT, 'heat', `${mapId}.png`), W, H, rgba);
      written++;
    }
    // timelines: spring Tue clear (or the first run) — planned leave time vs arrival
    const pick = runs.find((r) => r.season === 'spring' && r.dow === 1 && r.weather === 'clear') ?? runs[0]!;
    const lines: string[] = [`# Villager timelines — ${pick.key} (simulated by tests/qa/town/village-life.test.ts)`, '',
      'Each stop: planned departure → simulated arrival (Δ minutes). ✗ = never reached before the next stop. Generated; do not edit by hand.', ''];
    for (const def of g.content.npcs.all()) {
      const p = pick.plans[def.id]!;
      const ss = pick.samples[def.id]!;
      const rows = p.stops.map((st, i) => {
        const arr = ss.find((s) => s.stop === i && s.arrived);
        return [hhmm(st.time), `${st.map}/${st.spot}`, st.doing ?? '', st.map === 'offstage' ? 'absent' : arr ? `${hhmm(arr.t)} (+${arr.t - st.time})` : '✗'];
      });
      lines.push(`## ${def.name} (\`${def.id}\`) — plan \`${p.plan}\``, mdTable(['leaves', 'stop', 'doing', 'arrived'], rows), '');
    }
    writeOut('life/timelines.md', lines.join('\n'));
    if (process.env.QA_DOCS) writeOut('../../docs/qa/town-schedules.md', lines.join('\n'));
    console.log(`heat maps ${written}; days ${runs.length}; sim ms ${runs.reduce((a, r) => a + r.ms, 0)}`);
    expect(written).toBeGreaterThan(5);
  });
});

void DOW;
