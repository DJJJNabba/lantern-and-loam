/**
 * The animal card (`ranch.card`, args { aid }): portrait, name (rename), species + age, affection as five knots,
 * a warm mood line, today's care, the product timer, sell (two taps), and ◀ ▶ to flip through the animals of the
 * same home (koi and silk moths are reached this way from their pond / trays). Reads the store; calls actions.
 */
import type { Game } from '@/core/game';
import type { RGB } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import type { RanchCore } from './core';
import { daysToProduct, isGrown, knots, moodLine, needsTool, saleValue, type AnimalRec } from './model';
import type { AnimalDef } from '@/core/schema/farm';

export const CARD = 'ranch.card';
const fmt = (n: number): string => n.toLocaleString('en-US');

/** A big UI portrait: the animal sheet when baked (idle, scale 2) else a block stand-in in the animal's colours. */
const SWATCH: Record<string, RGB[]> = {
  hen: [[0.74, 0.4, 0.2], [0.86, 0.2, 0.16]], duck: [[0.93, 0.91, 0.86], [0.55, 0.4, 0.26]], angora_rabbit: [[0.96, 0.95, 0.92], [0.95, 0.62, 0.66]],
  goat: [[0.94, 0.92, 0.86], [0.55, 0.52, 0.48]], shaggy_cow: [[0.66, 0.34, 0.18], [0.5, 0.24, 0.12]], koi: [[0.98, 0.52, 0.18], [0.97, 0.95, 0.9]],
  silk_moth: [[0.95, 0.93, 0.84], [0.75, 0.7, 0.6]], bee_colony: [[0.9, 0.7, 0.2], [0.2, 0.15, 0.1]],
};

export function portrait(f: UiFrame, game: Game, a: AnimalRec, def: AnimalDef, x: number, y: number, w: number, h: number, t: number): void {
  f.panel({ x, y, w, h }, 'inset');
  const baby = !isGrown(a, def);
  const sheet = baby && game.sprites.has(`animal.${a.species}.baby`) ? `animal.${a.species}.baby` : `animal.${a.species}`;
  if (game.sprites.has(sheet)) {
    const anim = game.sprites.anim(sheet, 'idle.down') ? 'idle.down' : game.sprites.anim(sheet, 'idle') ? 'idle' : null;
    const fr = anim ? game.sprites.animFrame(sheet, anim, t) : game.sprites.frame(sheet, 0);
    const sc = Math.max(1, Math.min(3, Math.floor(Math.min((w - 8) / fr.w, (h - 8) / fr.h))));
    f.sprite(fr as never, Math.round(x + (w - fr.w * sc) / 2), Math.round(y + h - 6 - fr.h * sc), { scale: sc });
    return;
  }
  const [c0, c1] = SWATCH[a.species] ?? SWATCH.hen!;
  const s = baby ? 2 : 3;
  const cx = x + w / 2, by = y + h - 10 - Math.round(Math.abs(Math.sin(t * 2)) * 2);
  const rgba = (c: RGB, al = 1): [number, number, number, number] => [c[0], c[1], c[2], al];
  f.draw.rect(cx - 7 * s, by + 1, 14 * s, 2, [0, 0, 0, 0.2]);
  f.draw.rect(cx - 6 * s, by - 7 * s, 11 * s, 7 * s, rgba(c0));
  f.draw.rect(cx + 3 * s, by - 11 * s, 4 * s, 5 * s, rgba(c0));
  f.draw.rect(cx + 4 * s, by - 12 * s, 2 * s, 1 * s, rgba(c1));
  f.draw.rect(cx + 5 * s, by - 10 * s, 1 * s, 1 * s, [0.1, 0.08, 0.06, 1]);
  f.draw.rect(cx - 7 * s, by - 6 * s, 2 * s, 3 * s, rgba(c1));
}

function productLine(a: AnimalRec, def: AnimalDef, game: Game): string {
  const item = game.content.items.find(def.product)?.name ?? def.product;
  if (a.ready) {
    const tool = def.collect === 'pail' ? 'the milk pail' : 'the shears';
    return `{c:leaf.2}${game.content.items.find(a.ready.item)?.name ?? item} ready!{/c} Bring ${tool}.`;
  }
  const d = daysToProduct(a, def);
  const every = def.productDays === 1 ? 'every day' : `every ${def.productDays} days`;
  if (!isGrown(a, def)) return `${item} ${every}, once grown (in ${def.matureDays - a.age} day${def.matureDays - a.age === 1 ? '' : 's'}).`;
  const when = d === null ? '' : d <= 1 ? ' - next one tomorrow' : ` - next in ${d} days`;
  return `${item} ${every}${when}.${needsTool(def) ? '' : ' (laid in the home)'}`;
}

export function cardScreen(game: Game, core: RanchCore) {
  let aid = '';
  let editing = false;
  let draft = '';
  let confirmSell = false;
  let msg: { text: string; bad: boolean; at: number } | null = null;
  let age = 0;
  const call = async (id: string, args: unknown): Promise<boolean> => {
    try { await game.net.call(id, args); return true; } catch (e) { msg = { text: (e as Error).message, bad: true, at: age }; return false; }
  };
  return {
    id: CARD, pause: false,
    onOpen(args: { aid: string }) { aid = args?.aid ?? ''; editing = false; confirmSell = false; msg = null; age = 0; },
    draw(f: UiFrame) {
      age = f.age;
      const a = core.animal(aid);
      const def = a ? core.def(a.species) : undefined;
      if (!a || !def) { f.close(); return; }
      const s = f.safe;
      const W = 272, H = f.touch ? 176 : 162;
      const X = Math.round(s.x + (s.w - W) / 2), Y = Math.round(s.y + (s.h - H) / 2);
      const pop = f.anim('card.pop', 1, 14);
      f.panel({ x: X, y: Y + Math.round((1 - pop) * 8), w: W, h: H }, 'paper');
      f.closeButton?.({ x: X + W - 15, y: Y + 4, w: 11, h: 11 });
      const home = core.home(a.home);
      const mates = core.animalsIn(a.home);
      const idx = mates.findIndex((m) => m.id === a.id);
      // portrait + flip arrows
      portrait(f, game, a, def, X + 8, Y + 8, 84, 84, age);
      if (mates.length > 1) {
        const bh = f.touch ? 20 : 16;
        if (f.button('card.prev', { x: X + 8, y: Y + 95, w: 40, h: bh }, '<', { tip: 'Previous animal' })) { aid = mates[(idx - 1 + mates.length) % mates.length]!.id; editing = false; confirmSell = false; }
        if (f.button('card.next', { x: X + 52, y: Y + 95, w: 40, h: bh }, '>', { tip: 'Next animal' })) { aid = mates[(idx + 1) % mates.length]!.id; editing = false; confirmSell = false; }
        f.text(`${idx + 1} / ${mates.length} in the ${home?.name.toLowerCase() ?? 'home'}`, X + 50, Y + 95 + bh + 3, { font: 'small', color: 'ink.1', align: 'center' });
      } else if (home) f.text(`Lives in the ${home.name.toLowerCase()}`, X + 50, Y + 96, { font: 'small', color: 'ink.1', align: 'center' });

      // name / rename
      const RX = X + 100, RW = W - 108;
      const th = f.touch ? 18 : 16; // touch targets >= 18 px (M-12)
      if (editing) {
        draft = f.textInput('card.name', { x: RX, y: Y + 6, w: RW - 54, h: th }, draft, { max: 14, placeholder: 'A good name' });
        if (f.button('card.nameok', { x: RX + RW - 50, y: Y + 6, w: 38, h: th }, 'Save')) {
          const n = draft.trim();
          editing = false;
          if (n && n !== a.name) void call('ranch.rename', { aid: a.id, name: n });
        }
      } else {
        f.text(a.name, RX, Y + 8, { font: 'title', color: 'ink.0' });
        const nw = f.measure(a.name, { font: 'title' }).w;
        if (f.button('card.rename', { x: Math.min(RX + nw + 4, RX + RW - 52), y: f.touch ? Y + 5 : Y + 7, w: 40, h: f.touch ? 18 : 14 }, 'Rename', { style: 'button.secondary', tip: 'Give a new name' })) { editing = true; draft = a.name; }
      }
      const grown = isGrown(a, def);
      const ageTxt = grown ? `${def.name}, ${a.age} day${a.age === 1 ? '' : 's'} on the farm` : `Young ${def.name.toLowerCase()}, grown in ${def.matureDays - a.age} day${def.matureDays - a.age === 1 ? '' : 's'}`;
      f.text(ageTxt, RX, Y + 25, { font: 'small', color: 'ink.1' });
      // affection knots
      const ks = knots(a.affection);
      ks.forEach((k, i) => {
        const id = k === 2 ? 'ui.bond.full' : k === 1 ? 'ui.bond.half' : 'ui.bond.empty';
        const bob = k === 2 ? Math.round(Math.sin(age * 3 + i) * 0.5) : 0;
        if (game.sprites.has(id)) f.sprite(id, RX + i * 14, Y + 36 + bob);
        else f.text(k === 2 ? '{c:vermilion.1}♥{/c}' : k === 1 ? '{c:vermilion.1}♡{/c}' : '{c:ink.2}♡{/c}', RX + i * 14, Y + 37);
      });
      f.text(`affection ${Math.round(a.affection / 10)}%`, RX + 74, Y + 39, { font: 'small', color: 'ink.1' });
      // mood + care + product
      f.text(`"${moodLine(a, def, game.clock.dayIndex)}"`, RX, Y + 52, { font: 'small', color: 'ink.0', wrap: RW });
      const care = [
        a.petted ? '{c:leaf.2}petted today{/c}' : '{c:ink.2}not petted yet{/c}',
        a.out ? '{c:leaf.2}out grazing{/c}' : a.handFed ? '{c:leaf.2}hand-fed{/c}' : '',
      ].filter(Boolean).join(', ');
      f.text(care, RX, Y + 80, { font: 'small', color: 'ink.1', wrap: RW });
      f.text(productLine(a, def, game), RX, Y + 92, { font: 'small', color: 'ink.0', wrap: RW });

      // actions
      const by = Y + H - (f.touch ? 26 : 22), bh = f.touch ? 20 : 17;
      const value = saleValue(a, def);
      const label = confirmSell ? `Sure? +{i:ui.icon.coin}${fmt(value)}` : `Sell {i:ui.icon.coin} ${fmt(value)}`;
      if (f.button('card.sell', { x: RX, y: by, w: 84, h: bh }, label, { tip: 'Bram will find them a good home', style: confirmSell ? 'danger' : undefined })) {
        if (!confirmSell) confirmSell = true;
        else { confirmSell = false; void call('ranch.sell', { aid: a.id }).then((ok) => { if (ok) game.ui.close(CARD); }); }
      }
      f.focus('card.done'); // keys/pad start on Done, not Rename (F-17)
      if (f.button('card.done', { x: X + W - 64, y: by, w: 56, h: bh }, 'Done')) f.close();
      if (msg && age - msg.at < 3) f.text(msg.text, X + W / 2, by - 11, { font: 'small', color: msg.bad ? 'vermilion.1' : 'leaf.2', align: 'center' });
    },
  };
}
