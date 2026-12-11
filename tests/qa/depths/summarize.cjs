// node tests/qa/depths/summarize.cjs (from the repo root)  -> prints markdown tables from runs/descent-*.json
const fs = require('fs'), path = require('path');
const dir = path.join(process.cwd(), '.scratch/qa-depths/runs');
const runs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))) : [];
const BIOMES = ['Root Cellars', 'Drip Galleries', 'Lantern Vaults', 'Mistglass Seams', 'Ember Roots', 'Sleeping Deep'];
const q = (v, k) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.floor(k * s.length))] : NaN; };
const f1 = (x) => Number.isFinite(x) ? x.toFixed(1) : '–';
console.log(`seeds: ${runs.map((r) => r.seed).sort((a, b) => a - b).join(', ')} · floors played: ${runs.reduce((a, r) => a + r.floors.length, 0)}`);
console.log(`reached 60: ${runs.filter((r) => r.reached >= 60).length}/${runs.length} · dream calmed: ${runs.filter((r) => r.calmed).length}/${runs.length}`);
console.log('\n| Biome | floors | stairs found: median / p90 / max (s) | left floor median (s) | > 6 min | HP lost / floor median (% of max) | p90 % | defeats (energy / health) | timeouts |');
console.log('|---|---|---|---|---|---|---|---|---|');
for (let b = 0; b < 6; b++) {
  const fl = runs.flatMap((r) => r.floors.filter((f) => Math.floor((f.floor - 1) / 10) === b && f.floor % 10 !== 0));
  const found = fl.map((f) => f.found), left = fl.map((f) => f.left);
  const pct = fl.filter((f) => !f.defeated).map((f) => 100 * f.hpLost / Math.max(1, f.hpStart));
  const de = fl.filter((f) => f.defeated), deE = de.filter((f) => f.hpLost < f.hpStart * 0.5).length;
  console.log(`| ${BIOMES[b]} | ${fl.length} | ${f1(q(found, 0.5))} / ${f1(q(found, 0.9))} / ${f1(q(found, 1))} | ${f1(q(left, 0.5))} | ${found.filter((x) => x > 360).length} | ${f1(q(pct, 0.5))} | ${f1(q(pct, 0.9))} | ${de.length} (${deE} / ${de.length - deE}) | ${fl.filter((f) => f.stuck).length} |`);
}
console.log('\n| Boss floor | fights | won | fight length median / min / max (s) | HP lost median |');
console.log('|---|---|---|---|---|');
for (const fl of [10, 20, 30, 40, 50, 60]) {
  const xs = runs.flatMap((r) => r.floors.filter((f) => f.floor === fl));
  const t = xs.map((f) => f.bossTime ?? NaN);
  console.log(`| ${fl} | ${xs.length} | ${xs.filter((f) => f.bossTime !== undefined).length} | ${f1(q(t, 0.5))} / ${f1(q(t, 0))} / ${f1(q(t, 1))} | ${f1(q(xs.map((f) => f.hpLost), 0.5))} |`);
}
const viol = runs.flatMap((r) => r.violations);
console.log(`\nviolations (${viol.length}):`); for (const v of viol.slice(0, 40)) console.log(`- seed ${v.seed} floor ${v.floor}: ${v.what}`);
const hurts = runs.flatMap((r) => r.hurts);
const bad = hurts.filter((x) => x.kind.startsWith('melee') && x.telegraph < x.need - 0.02);
const unk = hurts.filter((x) => x.kind === 'unknown');
console.log(`\nhurts: ${hurts.length}, melee under telegraph: ${bad.length}, unexplained: ${unk.length}`);
const by = {}; for (const x of hurts) { const k = `${x.src} (${x.kind})`; by[k] = (by[k] || 0) + x.dmg; }
console.log('top damage sources:', Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 15).map(([k, v]) => `${k} ${v}`).join(' · '));
const ms = runs.flatMap((r) => r.floors.map((f) => f.simMs / Math.max(1, (Number.isFinite(f.left) ? f.left : f.found) || 1)));
const ents = runs.flatMap((r) => r.floors.map((f) => f.maxEntities));
console.log(`max entities on a floor: ${Math.max(...ents)} · loaded floors after surfacing: ${runs.map((r) => r.loadedAtEnd.length).reduce((a, b) => a + b, 0)}`);
const def = runs.flatMap((r) => r.defeats);
console.log(`defeats: ${def.length} · all at Lodge: ${def.every((d) => d.at === 'int.lodge')} · half hp: ${def.every((d) => d.hp === Math.ceil(d.maxHp / 2))} · protected lost: ${def.flatMap((d) => d.protectedLost).length} · max stacks lost: ${Math.max(0, ...def.map((d) => d.lostStacks))}`);
console.log(`errors: ${[...new Set(runs.flatMap((r) => r.errors))].slice(0, 5).join(' | ')}`);
