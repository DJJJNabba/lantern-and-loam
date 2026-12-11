/**
 * Play Together. Host: pick a save (or a new farm) -> it opens -> a room is created and the in-game co-op panel shows
 * the 4-letter code large, an invite link, the LAN hint and the players who joined. Join: your name and look, the
 * room code (typed or tapped on a big letter keypad), connection status and readable errors.
 */
import type { UiFrame, UiScreen } from '@/core/ui';
import { SCREENS, type TitleCtx } from '../ctx';
import type { CoopApi } from '../coop';
import { CODE_ALPHABET, CODE_LENGTH, checkCode, cleanName, farmTitle, formatDate, readableNetError, sanitizeCode } from '../format';
import { LookPreview } from '../preview';
import { joinRoom } from '../session';
import { R, card, colour } from '../ui-kit';
import { busyBanner, errorBanner, runContinue } from './main';
import type { Opening } from '../opening';

export function togetherScreen(ctx: TitleCtx, coop: CoopApi, opening?: Opening): UiScreen {
  const game = ctx.game;
  const preview = new LookPreview(game);
  let tab = 0;
  let code = '';
  let status: string | null = null;
  let err: string | null = null;
  let joining = false;
  let name = '';
  const hot = new Set<string>();

  game.net.onStatus((s) => {
    if (!joining) return;
    if (s.error) err = readableNetError(s.error);
    else if (s.connected) status = 'Connected! Walking up to the farm…';
  });

  async function hostSave(slot: string): Promise<void> {
    ctx.hostAfterStart = true;
    try { await runContinue(ctx, slot); }
    catch { ctx.hostAfterStart = false; }
  }

  async function join(): Promise<void> {
    const c = checkCode(code);
    if (!c.ok) { err = c.reason; ctx.sfx('ui.error'); return; }
    const prof = ctx.loadProfile();
    const nm = cleanName(name, prof.name || 'Farmer');
    ctx.saveProfile({ ...prof, name: nm });
    joining = true; err = null; status = `Knocking on room ${c.code}…`;
    if (opening) opening.armed = true;
    try {
      await joinRoom(game, c.code, nm);
      status = null;
    } catch (e) {
      if (opening) opening.armed = false;
      err = readableNetError(e);
      status = null;
    } finally { joining = false; }
  }

  return {
    id: SCREENS.together, modal: true, dim: true,
    onOpen(args) {
      const a = args as { tab?: number; code?: string } | undefined;
      tab = a?.tab ?? tab;
      if (a?.code) code = sanitizeCode(a.code);
      err = null; status = null;
      const p = ctx.loadProfile();
      name = p.name;
      void ctx.refreshSaves();
    },
    onBack() { if (joining) return true; ctx.go(SCREENS.main); return true; },
    update(dt) { preview.update(dt); },
    draw(f: UiFrame) {
      const s = f.safe;
      const W = Math.min(s.w - 8, 392), H = Math.min(s.h - 6, 210);
      const box = R(s.x + (s.w - W) / 2, s.y + (s.h - H) / 2, W, H);
      f.panel(box, 'panel');
      f.text('{b}Play Together{/b}', box.x + 10, box.y + 8, { font: 'title', color: 'ink.0' });
      // typed room code (read before any widget so Enter cannot activate something else first)
      const typed = tab === 1 && game.ui.top === SCREENS.together && !joining && !f.focused('j.name') ? game.input.text() : '';
      let enter = false;
      for (const ch of typed) {
        if (ch === '\b') code = code.slice(0, -1);
        else if (ch === '\n') enter = true;
        else if (ch !== ' ') code = sanitizeCode(code + ch);
      }
      if (typed) { err = null; if (checkCode(code).ok) f.focus('t.join'); }
      if (enter && checkCode(code).ok) { void join(); return; }
      const nt = f.tabs('t.tabs', R(box.x + box.w - 8 - 150, box.y + 6, 150, 16), ['Host', 'Join'], tab);
      if (nt !== tab) { tab = nt; err = null; }
      const area = R(box.x + 8, box.y + 24, box.w - 16, box.h - 24 - (f.touch ? 30 : 26));
      f.panel(area, 'paper');
      const inner = R(area.x + 6, area.y + 5, area.w - 12, area.h - 10);
      if (tab === 0) drawHost(f, inner); else drawJoin(f, inner);

      const bh = f.touch ? 20 : 16, by = box.y + box.h - bh - 6;
      if (f.button('t.back', R(box.x + 8, by, 60, bh), 'Back', { icon: 'ui.arrow.left', disabled: joining })) ctx.go(SCREENS.main);
      const msg = err ?? status;
      if (msg) f.text(msg, box.x + 76, by + Math.floor(bh / 2) - 4, { color: err ? 'vermilion.2' : 'ink.0', wrap: box.w - 180 });
      else if (!joining) {
        // Direct connections (src/net/direct.ts) are the player's choice, made where they host or join.
        const on = game.settings.get<boolean>('net.direct', true) !== false;
        const now = f.checkbox('t.direct', R(box.x + 74, by, 116, bh), 'Direct connection', on);
        if (now !== on) game.settings.set('net.direct', now);
        f.text(now ? 'faster; shows your address to the room' : 'everything goes through the relay', box.x + 194, by + (bh > 16 ? 3 : 1),
          { font: 'small', color: 'ink.1', wrap: box.w - 194 - (tab === 1 ? 104 : 10) });
      }
      const jr = ctx.rects['t.join'] = R(box.x + box.w - 8 - 92, by, 92, bh);
      if (tab === 1 && f.button('t.join', jr, joining ? 'Joining…' : 'Join', { icon: 'ui.icon.players', disabled: joining || !checkCode(code).ok })) void join();
      if (ctx.busy) busyBanner(f, ctx.busy);
      if (ctx.error) errorBanner(f, ctx.error, () => { ctx.error = null; });
    },
  };

  function drawHost(f: UiFrame, r: { x: number; y: number; w: number; h: number }): void {
    f.text('Open one of your farms to up to three friends. You get a 4-letter room code to share.', r.x, r.y, { color: 'ink.1', wrap: r.w });
    const top = r.y + 24;
    const bh = f.touch ? 20 : 16;
    if (f.button('h.new', R(r.x, top, 130, bh), 'Host a new farm', { icon: 'ui.icon.leaf' })) ctx.go(SCREENS.create, { mode: 'host' });
    const list = R(r.x, top + bh + 6, r.w, r.h - (bh + 30));
    const saves = ctx.saves.filter((e) => !e.damaged);
    const rowH = 30;
    const off = f.scrollBegin('h.list', list, saves.length * (rowH + 3));
    if (!saves.length) f.text(ctx.savesLoaded ? 'No saved farms yet: host a new one.' : 'Reading saves…', list.x + 4, list.y + 6, { color: 'ink.1' });
    saves.forEach((e, i) => {
      const y = list.y + off + i * (rowH + 3);
      const rr = R(list.x, y, list.w - 8, rowH);
      // panel first (it registers a blocking rect), then the hit on top; the highlight uses last frame's state
      const hk = `h.save.${i}`;
      f.panel(rr, hot.has(hk) ? 'slot.selected' : 'slot');
      const h = f.hit(hk, rr, { focusable: true });
      if (h.hovered || h.focused) hot.add(hk); else hot.delete(hk);
      if (e.portrait && game.sprites?.has(e.portrait)) {
        f.draw.pushClip(rr.x + 2, rr.y + 2, 26, 26);
        f.draw.sprite(game.sprites.frame(e.portrait, 0), rr.x - 8, rr.y - 4, { topLeft: true });
        f.draw.popClip();
      }
      f.text(`{b}${e.meta.name}{/b} • ${farmTitle(e.meta.farm)}`, rr.x + 32, rr.y + 5, { color: 'ink.0' });
      f.text(formatDate(e.meta.date), rr.x + 32, rr.y + 17, { font: 'small', color: 'ink.1' });
      if (h.clicked) void hostSave(e.meta.slot);
    });
    f.scrollEnd();
  }

  function drawJoin(f: UiFrame, r: { x: number; y: number; w: number; h: number }): void {
    const prof = ctx.loadProfile();
    preview.request(prof.look);
    const bh = f.touch ? 20 : 16;
    // left: who you are
    const lw = 120;
    const pc = R(r.x, r.y, lw, 62);
    card(f, pc, null);
    preview.drawWalker(f, pc.x + 4, pc.y - 2, 2);
    preview.drawPortrait(f, pc.x + pc.w - 52, pc.y + 7);
    f.text('Name', r.x, r.y + 68, { font: 'small', color: 'ink.1' });
    name = f.textInput('j.name', R(r.x, r.y + 76, lw, bh), name, { placeholder: 'your name', max: 16 });
    if (f.button('j.look', R(r.x, r.y + 80 + bh, lw, bh), 'Change look', { icon: 'ui.icon.star' })) {
      ctx.saveProfile({ ...prof, name: cleanName(name, prof.name) });
      ctx.go(SCREENS.create, { mode: 'join' });
    }
    // right: the code + keypad
    const kx = r.x + lw + 10, kw = r.x + r.w - kx;
    f.text('Room code', kx, r.y, { color: 'ink.1' });
    const bw = 22, gap = 4;
    for (let i = 0; i < CODE_LENGTH; i++) {
      const b = R(kx + 62 + i * (bw + gap), r.y - 3, bw, 22);
      f.panel(b, i === code.length && Math.floor(f.age * 2) % 2 === 0 ? 'slot.selected' : 'slot');
      if (code[i]) f.text(code[i], b.x + b.w / 2, b.y + 4, { font: 'title', color: 'ink.0', align: 'center' });
    }
    const cols = 8, keyH = f.touch ? 21 : 18;
    const keyW = Math.floor((kw - (cols - 1) * 2) / cols);
    const letters = CODE_ALPHABET.split('');
    letters.forEach((ch, i) => {
      const b = R(kx + (i % cols) * (keyW + 2), r.y + 24 + Math.floor(i / cols) * (keyH + 2), keyW, keyH);
      if (f.button(`k.${ch}`, b, ch, { disabled: joining || code.length >= CODE_LENGTH })) { code = sanitizeCode(code + ch); err = null; }
    });
    const ry = r.y + 24 + 3 * (keyH + 2);
    if (f.button('k.del', R(kx, ry, Math.floor(kw / 2) - 1, keyH), 'Erase', { icon: 'ui.arrow.left', disabled: joining || !code.length })) code = code.slice(0, -1);
    if (f.button('k.clr', R(kx + Math.floor(kw / 2) + 1, ry, Math.floor(kw / 2) - 1, keyH), 'Clear', { disabled: joining || !code.length })) code = '';
    const chk = checkCode(code);
    if (!err && !status && code.length) f.text(chk.ok ? 'Ready to join.' : chk.reason, kx, ry + keyH + 4, { font: 'small', color: chk.ok ? 'moss.1' : 'ink.1' });
    f.draw.rect(kx - 6, r.y, 1, r.h, colour(f, 'paper.1', 0.8));
  }
}
