/**
 * Local UI of world-basics: the paper reading screen for signs / books / lore (with a writing field for writable
 * signs) and the area-name title card (HUD element). Everything fits the 400x216 safe box and works by touch.
 */
import type { Game } from '@/core/game';
import type { UiFrame, UiScreen } from '@/core/ui';
import type { Rect } from '@/core/types';
import type { Runtime } from './runtime';
import { publishHudRect } from '@/systems/menu/hud-slots';
import { isWritable, signText, SIGN_MAX } from './sign';

export const SIGN_SCREEN = 'wb.sign';

export interface SignArgs { map: string; uid: number }
export type WriteSign = (a: { map: string; uid: number; text?: string; icon?: string | null }) => Promise<unknown>;

export function signScreen(game: Game, write: WriteSign): UiScreen<SignArgs> {
  let args: SignArgs | null = null;
  let editing = false;
  let draft = '';
  let busy = false;
  const err = (e: unknown) => { try { game.ui.toast(e instanceof Error ? e.message : 'That did not work.', { kind: 'bad' }); } catch { /* */ } };
  return {
    id: SIGN_SCREEN,
    modal: true,
    onOpen(a) { args = a; editing = false; draft = ''; busy = false; },
    draw(f: UiFrame) {
      const a = args;
      let o;
      try { o = a ? game.world.map(a.map).object(a.uid) : undefined; } catch { o = undefined; }
      if (!a || !o) { f.close(); return; }
      const def = game.world.objectDef(o.type);
      const st = signText(game, o, def);
      const writable = isWritable(def);
      const s = f.safe;
      const pad = 14;
      const w = Math.min(s.w - 24, 336);
      const body = st.text ? st.text.replace(/\n\n/g, '\n \n') : (writable ? '{c:ink.4}The board is blank.{/c}' : '');
      const bodyH = f.measure(body, { wrap: w - pad * 2 - 8 }).h;
      const footer = writable ? 28 : 22;
      const head = 34 + (st.author ? 11 : 0) + (st.title.length > 30 ? 10 : 0);
      // grow with the text: a short sign gets a small card, a long book page scrolls inside the full height
      const want = head + Math.max(editing ? 52 : 24, bodyH + 10) + footer + 8;
      const h = Math.max(96, Math.min(s.h - 12, want));
      const ease = Math.min(1, f.age / 0.18);
      const r: Rect = { x: Math.round(s.x + (s.w - w) / 2), y: Math.round(s.y + (s.h - h) / 2 + (1 - ease) * 10), w, h };
      f.panel(r, 'paper');
      let y = r.y + 10;
      const icon = typeof o.state.icon === 'string' ? o.state.icon : null;
      const tx = r.x + pad + (icon ? 22 : 0);
      if (icon) f.item({ id: icon, qty: 1 }, r.x + pad, y - 2, { qty: false });
      // long book titles: the title font when it fits beside the close button, else the body font (wrapped)
      const titleW = r.x + r.w - pad - 14 - tx;
      if (f.measure(`{b}${st.title}{/b}`, { font: 'title' }).w <= titleW) {
        f.text(`{b}${st.title}{/b}`, tx, y, { font: 'title', color: 'ink.1' });
        y += 18;
      } else {
        const th = f.measure(`{b}${st.title}{/b}`, { wrap: titleW }).h;
        f.text(`{b}${st.title}{/b}`, tx, y + 2, { wrap: titleW, color: 'ink.1' });
        y += Math.max(18, th + 6);
      }
      if (st.author) { f.text(st.author, tx, y, { font: 'small', color: 'ink.3' }); y += 11; }
      // ornament rule
      f.draw.rect(r.x + pad, y + 1, r.w - pad * 2, 1, game.ui.color('paper.2'));
      y += 6;
      const area: Rect = { x: r.x + pad, y, w: r.w - pad * 2, h: r.y + r.h - footer - y };
      if (editing) {
        f.text('Write on the sign:', area.x, area.y + 2, { font: 'small', color: 'ink.3' });
        draft = f.textInput('wb.sign.input', { x: area.x, y: area.y + 14, w: area.w, h: f.touch ? 22 : 18 }, draft, { placeholder: 'A few words...', max: SIGN_MAX });
        f.text(`${draft.length}/${SIGN_MAX}`, area.x + area.w, area.y + (f.touch ? 40 : 36), { font: 'small', color: 'ink.4', align: 'right' });
      } else {
        const off = f.scrollBegin('wb.sign.scroll', area, bodyH + 6);
        f.text(body, area.x, area.y + off + 2, { wrap: area.w - 8, color: 'ink.1' });
        f.scrollEnd();
      }
      // footer buttons
      const bh = f.touch ? 20 : 18;
      const by = r.y + r.h - bh - 7;
      let bx = r.x + r.w - pad;
      const btn = (id: string, label: string, bw: number): boolean => { bx -= bw; const hit = f.button(id, { x: bx, y: by, w: bw, h: bh }, label, { disabled: busy }); bx -= 6; return hit; };
      // back/cancel on the LEFT as a paper plaque (style guide §3.5); actions from the right
      const back = (id: string, label: string): boolean => f.button(id, { x: r.x + pad, y: by, w: 56, h: bh }, label, { style: 'button.secondary' });
      if (editing) {
        if (btn('wb.sign.save', 'Save', 56)) {
          busy = true;
          write({ map: a.map, uid: a.uid, text: draft }).then(() => { editing = false; }).catch(err).finally(() => { busy = false; });
        }
        if (back('wb.sign.cancel', 'Cancel')) editing = false;
      } else {
        if (back('wb.sign.close', 'Close')) f.close();
        if (writable) {
          if (btn('wb.sign.write', 'Write', 56)) { editing = true; draft = typeof o.state.text === 'string' ? o.state.text : ''; f.focus('wb.sign.input'); }
          if (icon && btn('wb.sign.icon', 'Clear icon', 74)) {
            busy = true;
            write({ map: a.map, uid: a.uid, icon: null }).catch(err).finally(() => { busy = false; });
          }
        }
      }
      if (writable && !editing && !icon) f.text('{c:ink.4}Tip: use an item on the sign to hang its picture.{/c}', r.x + pad, by + 5, { font: 'small' });
      f.closeButton?.({ x: r.x + r.w - 16, y: r.y + 4, w: 12, h: 12 });
    },
    onBack() { if (editing) { editing = false; return true; } return false; },
  };
}

/** Area-name title card (HUD): eases in, holds, eases out. */
export const TITLE_IN = 0.6;
export const TITLE_HOLD = 2.2;
export const TITLE_OUT = 0.9;

export function titleAlpha(t: number): number {
  if (t < 0) return 0;
  if (t < TITLE_IN) { const k = t / TITLE_IN; return k * k * (3 - 2 * k); }
  if (t < TITLE_IN + TITLE_HOLD) return 1;
  const k = (t - TITLE_IN - TITLE_HOLD) / TITLE_OUT;
  return k >= 1 ? 0 : 1 - k * k * (3 - 2 * k);
}

export function drawTitleCard(f: UiFrame, rt: Runtime): void {
  const c = rt.title;
  if (!c) return;
  const a = titleAlpha(c.t);
  if (a <= 0) return;
  const cx = f.w / 2;
  // narrow screens (phones): sit below the HUD badge chips / tracker row instead of across them (fix-polish)
  const y = f.safe.y + (f.w < 470 ? 44 : 26) + Math.round((1 - a) * -6);
  const m = f.measure(c.text, { font: 'title' });
  const w = Math.max(m.w + 40, 120);
  // a soft ink band behind the name keeps it readable over bright ground
  const bandH = m.h + (c.sub ? 22 : 12);
  const ink = rt.game.ui.color('ink.0');
  // publish the card's rect so the guide's where-next lantern and hints keep clear of it (fix-polish)
  try { publishHudRect(rt.game, 'wb.title', { x: Math.round(cx - w / 2 - 12), y: y - 6, w: Math.round(w + 24), h: bandH }); } catch { /* menu optional */ }
  f.draw.rect(Math.round(cx - w / 2 - 12), y - 6, Math.round(w + 24), bandH, withAlpha(ink, 0.32 * a));
  f.draw.rect(Math.round(cx - w / 2), y - 6, Math.round(w), bandH, withAlpha(ink, 0.18 * a));
  f.draw.rect(Math.round(cx - w / 2), y - 3, Math.round(w), 1, withAlpha(rt.game.ui.color('paper.4'), 0.6 * a));
  f.draw.rect(Math.round(cx - w / 2), y + m.h + 3, Math.round(w), 1, withAlpha(rt.game.ui.color('paper.4'), 0.6 * a));
  f.text(c.text, cx, y, { font: 'title', align: 'center', color: 'paper.4', outline: 'ink.0', alpha: a });
  if (c.sub) f.text(c.sub, cx, y + m.h + 6, { font: 'small', align: 'center', color: 'paper.3', shadow: 'ink.0', alpha: a * 0.95 });
}

function withAlpha(c: readonly number[], a: number): readonly [number, number, number, number] {
  return [c[0] ?? 1, c[1] ?? 1, c[2] ?? 1, (c[3] ?? 1) * a];
}
