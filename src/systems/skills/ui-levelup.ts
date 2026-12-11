/**
 * Local level-up presentation: a springy banner (skill icon, "Farming — Level 3", what the level brings, recipes),
 * a rising chime, UI sparkles; then the perk chooser (screen `skills.perk`) for pending choices at 5 / 10.
 * Driven by the replicated per-player store (`fan.seq`), so it works on guests too. Reads stores, calls actions.
 */
import type { SkillsApi } from '@/core/apis';
import type { Game } from '@/core/game';
import type { PlayerStore } from '@/core/net';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { levelText, perkOptions, splitPerkText } from './logic';
import type { SkillsState } from './index';
import { clip, col, drawSkillIcon, leafSprig, perkIcon, reduceMotion, sfx, skillIcon, SKILL_ACCENT } from './ui-common';

interface Banner { skill: string; level: number; recipes: string[]; t: number }
const BANNER_S = 3.8;
const CHIME = [1, 1.122, 1.26, 1.498];

export function registerLevelUpUi(game: Game, api: SkillsApi, store: PlayerStore<SkillsState>) {
  const queue: Banner[] = [];
  let seen = -1;
  let chimeT = -1;
  const offered = new Set<string>();
  let sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [];

  const local = (): Readonly<SkillsState> | null => { try { return store.local.value; } catch { return null; } };
  const sync = (): void => {
    const s = local();
    if (!s) return;
    const seq = s.fan?.seq ?? 0;
    if (seen < 0) { seen = seq; return; }
    if (seq > seen) {
      seen = seq;
      queue.push({ skill: s.fan.skill, level: s.fan.level, recipes: [...(s.fan.recipes ?? [])], t: 0 });
    }
  };
  store.onChange((pid) => { if (pid === game.net.localId) sync(); });

  // ---------------------------------------------------------------- perk chooser screen
  let pick = -1;
  let args: { skill: string; level: number } | null = null;
  let busy = false;
  game.ui.register({
    id: 'skills.perk', pause: true,
    onOpen(a: { skill: string; level: number }) { args = a; pick = -1; busy = false; sfx(game, 'ui.open'); },
    draw(f: UiFrame) {
      const a = args;
      const def = a ? game.content.skills.find(a.skill) : undefined;
      if (!a || !def) { f.close(); return; }
      const opts = perkOptions(def, a.level);
      const s = f.safe;
      const W = Math.min(s.w - 16, 330), H = Math.min(s.h - 8, 168);
      const P: Rect = { x: Math.round(s.x + (s.w - W) / 2), y: Math.round(s.y + (s.h - H) / 2), w: W, h: H };
      const pop = reduceMotion(game) ? 0 : Math.round(4 * Math.exp(-f.age * 9) * Math.sin(f.age * 22));
      f.panel({ ...P, y: P.y + pop }, 'panel');
      const accent = SKILL_ACCENT[a.skill] ?? 'tea';
      drawSkillIcon(f, game, a.skill, P.x + 10, P.y + 8 + pop);
      f.text(`{b}${def.name} ${a.level}{/b}`, P.x + 28, P.y + 7 + pop, { font: 'title', color: 'ink.0' });
      f.text('Two paths open here. Choose one to walk.', P.x + 28, P.y + 22 + pop, { font: 'small', color: 'ink.1' });
      const gap = 8, cw = Math.floor((P.w - 20 - gap) / 2), ch = P.h - 66;
      opts.slice(0, 2).forEach((o, i) => {
        const r: Rect = { x: P.x + 10 + i * (cw + gap), y: P.y + 36 + pop, w: cw, h: ch };
        const h = f.hit(`perk.${i}`, r, { focusable: true });
        if (h.clicked && !busy) { pick = i; sfx(game, 'ui.click', 1 + i * 0.1); }
        const sel = pick === i;
        const lift = reduceMotion(game) ? 0 : Math.round(f.anim(`perk.lift.${i}`, sel || h.hovered || h.focused ? 1 : 0, 14) * -3);
        const rr = { ...r, y: r.y + lift };
        f.panel(rr, sel ? 'paper' : 'inset');
        if (sel) {
          const c = col(game, `${accent}.2`);
          f.draw.rect(rr.x, rr.y, rr.w, 2, c); f.draw.rect(rr.x, rr.y + rr.h - 2, rr.w, 2, c);
          f.draw.rect(rr.x, rr.y, 2, rr.h, c); f.draw.rect(rr.x + rr.w - 2, rr.y, 2, rr.h, c);
        }
        const [name, body] = splitPerkText(o.text);
        const icon = perkIcon(game, o.perk) ?? skillIcon(game, a.skill);
        const bob = reduceMotion(game) || !sel ? 0 : Math.round(Math.sin(f.age * 4) * 1.5);
        f.draw.rect(rr.x + rr.w / 2 - 20, rr.y + 6, 40, 36, col(game, `${accent}.${sel ? 3 : 4}`, sel ? 0.45 : 0.25));
        if (icon) f.sprite(icon, rr.x + rr.w / 2 - 16, rr.y + 8 + bob, { scale: 2 });
        f.text(`{b}${name}{/b}`, rr.x + rr.w / 2, rr.y + 46, { align: 'center', color: sel ? `${accent}.1` : 'ink.0' });
        f.draw.rect(rr.x + 14, rr.y + 58, rr.w - 28, 1, col(game, 'ink.1', 0.4));
        f.text(body, rr.x + 8, rr.y + 63, { color: 'ink.0', wrap: rr.w - 16 });
      });
      const bh = f.touch ? 20 : 16, by = P.y + P.h - bh - 7 + pop;
      if (f.button('perk.later', { x: P.x + 10, y: by, w: 60, h: bh }, 'Later', { style: 'button.secondary', tip: 'Choose another time (Skills tab)' })) { f.close(); return; }
      const label = pick >= 0 ? `Walk the ${splitPerkText(opts[pick]?.text ?? '')[0]} path` : 'Pick a path';
      if (f.button('perk.take', { x: P.x + P.w - 150, y: by, w: 140, h: bh }, label, { disabled: pick < 0 || busy }) && pick >= 0 && !busy) {
        busy = true;
        const o = opts[pick]!;
        api.choosePerk(a.skill, o.perk).then(() => {
          sfx(game, 'quest.done');
          try { game.ui.toast(`${splitPerkText(o.text)[0]}: ${splitPerkText(o.text)[1]}`, { kind: 'good', ms: 5000 }); } catch { /* */ }
          game.ui.close('skills.perk');
        }).catch((e: unknown) => { busy = false; try { game.ui.toast(String((e as Error)?.message ?? e), { kind: 'bad' }); } catch { /* */ } });
      }
    },
  });

  const openNextPerk = (): boolean => {
    const p = api.pendingPerks(game.net.localId)[0];
    if (!p) return false;
    void game.ui.open('skills.perk', p);
    return true;
  };

  // ---------------------------------------------------------------- banner HUD
  game.ui.hud.add({
    id: 'skills.banner', order: 95, hideInMenus: false,
    // waits (paused, hidden) while a dialogue is open: it sat over the speech box and its choices (qa-ui F-12)
    visible: () => queue.length > 0 && !(game.ui.blocking && !game.ui.top),
    draw(f: UiFrame) {
      const b = queue[0];
      if (!b) return;
      if (b.t === 0) { sfx(game, 'level.up', 1, 0.8); chimeT = 0; spawnSparks(); }
      b.t += f.dt;
      if (chimeT >= 0) {
        const before = chimeT;
        chimeT += f.dt;
        CHIME.forEach((p, i) => { const at = 0.18 + i * 0.12; if (before < at && chimeT >= at) sfx(game, 'chime.gust', p, 0.45); });
        if (chimeT > 1) chimeT = -1;
      }
      const def = game.content.skills.find(b.skill);
      const name = def?.name ?? b.skill;
      const k = Math.min(1, b.t / 0.35), out = Math.max(0, (b.t - (BANNER_S - 0.4)) / 0.4);
      const rm = reduceMotion(game);
      const ease = 1 - Math.pow(1 - k, 3);
      const W = 236, H = 48;
      const x = Math.round(f.w / 2 - W / 2);
      const y = Math.round(f.h * 0.56 + (rm ? 0 : 40 * (1 - ease)) + (rm ? 0 : out * 12));
      const alpha = 1 - out;
      const accent = SKILL_ACCENT[b.skill] ?? 'tea';
      f.draw.rect(x + 3, y + 4, W, H, col(game, 'ink.0', 0.35 * alpha));
      f.panel({ x, y, w: W, h: H }, 'wood');
      f.draw.rect(x + 4, y + 4, 38, H - 8, col(game, `${accent}.1`, alpha));
      const wob = rm ? 0 : Math.sin(b.t * 6) * Math.exp(-b.t * 2) * 2;
      drawSkillIcon(f, game, b.skill, x + 7, Math.round(y + 8 + wob), 2);
      f.text(`{b}${name}{/b}  Level ${b.level}`, x + 48, y + 6, { font: 'title', color: 'paper.4', shadow: 'ink.0', alpha });
      const lt = levelText(def ?? { id: '', name: '', description: '', xp: [], levels: [] }, b.level);
      const line = b.level === 5 || b.level === 10 ? 'A new path opens. Choose a perk!' : lt || 'Your hands remember more.';
      f.text(clip(f, line, W - 54), x + 48, y + 22, { font: 'small', color: 'straw.4', alpha });
      if (b.recipes.length) {
        const names = b.recipes.map((r) => game.content.recipes.find(r)?.output.id).filter(Boolean) as string[];
        names.slice(0, 9).forEach((id, i) => f.item({ id, qty: 1 }, x + 48 + i * 14, y + 31, { scale: 0.75, qty: false, alpha }));
        if (names.length > 9) f.text(`+${names.length - 9}`, x + 48 + 9 * 14 + 2, y + 34, { font: 'small', color: 'paper.4', alpha });
      } else {
        leafSprig(f, game, x + 50, y + 35, b.level, 0, accent, 12);
      }
      // sparkles
      for (const s of sparks) {
        s.life -= f.dt; s.x += s.vx * f.dt; s.y += s.vy * f.dt; s.vy += 30 * f.dt;
        if (s.life <= 0) continue;
        const a = Math.min(1, s.life * 2);
        const c = col(game, s.life > 0.5 ? 'amber.4' : 'amber.2', a);
        f.draw.rect(Math.round(x + W / 2 + s.x), Math.round(y + H / 2 + s.y), 2, 2, c);
        f.draw.rect(Math.round(x + W / 2 + s.x) - 1, Math.round(y + H / 2 + s.y) + 0.5, 4, 1, col(game, 'amber.4', a * 0.5));
      }
      if (b.t >= BANNER_S) { queue.shift(); sparks = []; }
    },
  });

  function spawnSparks(): void {
    if (reduceMotion(game)) { sparks = []; return; }
    sparks = [];
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 90;
      sparks.push({ x: Math.cos(a) * 30, y: Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.45 - 20, life: 0.6 + Math.random() * 0.7 });
    }
  }

  return {
    /** Session start: don't replay old fanfares. */
    reset(): void { queue.length = 0; seen = -1; offered.clear(); sync(); },
    /** Per frame (every client): offer pending perk choices once per session when nothing else is up. */
    tick(): void {
      if (queue.length || !game.ui || game.ui.top || game.ui.blocking) return;
      const p = api.pendingPerks(game.net.localId)[0];
      if (!p) return;
      const key = `${p.skill}:${p.level}`;
      if (offered.has(key)) return;
      offered.add(key);
      openNextPerk();
    },
    /** Open the perk chooser if a choice is pending, else the Skills tab. */
    open(): void {
      if (openNextPerk()) return;
      if (game.systems.has('menu')) game.systems.get('menu').open('skills');
    },
    openPerk: openNextPerk,
  };
}
