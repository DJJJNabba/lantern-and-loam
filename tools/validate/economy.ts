/**
 * Economy smells: shop arbitrage (buy < sell), machine processes that lose value, items with no source
 * (unobtainable) and items with no use and no value. Owner: devtools.
 */
import type { ItemDef } from '@/core/schema';
import { Collector } from './types';
import type { ItemGraph } from './refs';

export function checkEconomy(root: Collector, g: ItemGraph): void {
  const c = root.in('economy');
  const { content } = c.data;
  const items = content.items;
  const price = (id: string) => items.find(id)?.price ?? 0;

  // ---- arbitrage
  for (const it of items.all()) {
    if (it.buyPrice !== undefined && it.price > 0 && it.buyPrice < it.price) c.error('arbitrage', `items:${it.id}`, `buyPrice ${it.buyPrice} < sell price ${it.price}: infinite money if any shop stocks it`);
  }
  for (const s of content.shops.all()) {
    for (const e of s.stock ?? []) {
      const it = items.find(e.item); if (!it) continue;
      const buy = e.price ?? it.buyPrice ?? it.price * 2;
      if (buy < it.price) c.error('arbitrage', `shops:${s.id}`, `${e.item} sells to the player for ${buy} but ships for ${it.price}`);
    }
  }

  // ---- machine processes that lose value
  for (const m of content.machines.all()) {
    const fuel = m.fuel ? (m.fuel.id ? price(m.fuel.id) : 0) * m.fuel.qty : 0;
    for (const [i, p] of m.processes.entries()) {
      if (!p.input || !p.output) continue;
      const out = items.find(p.output.id); if (!out) continue;
      if (out.category === 'seed' || out.category === 'sapling') continue; // value is in planting, not shipping
      const inputs: ItemDef[] = p.input.id ? [items.find(p.input.id)].filter((x): x is ItemDef => !!x)
        : p.input.tag ? (g.tags.get(p.input.tag) ?? []).map((id) => items.get(id)) : [];
      const extras = (p.extra ?? []).reduce((a, e) => a + (e.id ? price(e.id) : 0) * e.qty, 0);
      let worst: { id: string; inV: number; outV: number } | null = null; let losers = 0;
      for (const src of inputs) {
        const unit = p.output.flavor && out.flavored ? src.price * out.flavored.mult + out.flavored.add : out.price;
        const outV = unit * (p.output.qty ?? 1);
        const inV = src.price * p.input.qty + extras + fuel;
        if (outV < inV) { losers++; if (!worst || inV - outV > worst.inV - worst.outV) worst = { id: src.id, inV, outV }; }
      }
      if (worst) c.warn('process-loses', `machines:${m.id}`, `processes[${i}] → ${out.id}: loses value for ${losers}/${inputs.length} input${inputs.length === 1 ? '' : 's'} (worst ${worst.id}: ${worst.inV} in → ${worst.outV} out)`);
    }
  }
  for (const r of content.recipes.all()) {
    const out = items.find(r.output?.id); if (!out || !out.price) continue;
    const inV = (r.inputs ?? []).reduce((a, e) => a + (e.id ? price(e.id) : 0) * e.qty, 0);
    const outV = out.price * (r.output.qty ?? 1);
    if (inV > 0 && outV < inV * 0.8 && r.kind !== 'craft') c.info('recipe-loses', `recipes:${r.id}`, `${out.id}: ingredients worth ${inV}, result ships for ${outV}`);
  }

  // ---- unobtainable / unused (aggregated per owning file)
  const storeReady = content.shops.size > 0 && content.recipes.size > 0;
  const noSource = new Map<string, string[]>();
  const noUse = new Map<string, string[]>();
  const push = (m: Map<string, string[]>, id: string) => { const f = c.data.fileOf(`items:${id}`) ?? ''; (m.get(f) ?? m.set(f, []).get(f)!).push(id); };
  for (const it of items.all()) {
    if (!g.sources.get(it.id)?.size) push(noSource, it.id);
    const useful = g.uses.get(it.id)?.size || it.price > 0 || it.edible || it.tool || it.weapon || it.gear || it.places || it.plants
      || ['book', 'key', 'artifact', 'furniture'].includes(it.category);
    if (!useful) push(noUse, it.id);
  }
  for (const [f, ids] of noSource) {
    c.add(storeReady ? 'warning' : 'gap', 'unobtainable', f, `${ids.length} item${ids.length === 1 ? '' : 's'} with no source (not sold, dropped, grown, crafted, caught, foraged or rewarded): ${ids.slice(0, 12).join(', ')}${ids.length > 12 ? ` … (+${ids.length - 12})` : ''}`);
  }
  for (const [f, ids] of noUse) c.info('unused', f, `${ids.length} item${ids.length === 1 ? '' : 's'} with no use and no sell value: ${ids.slice(0, 12).join(', ')}${ids.length > 12 ? ' …' : ''}`);
}
