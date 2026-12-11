/**
 * Character creator: name, farm name (with suggestions), pronouns, and a look editor over the character rig's
 * vocabulary (build, skin, hair, face, clothes + colours, hat, accessory) with the six presets and Randomise.
 * A live 4x walking sprite turns through every direction beside the portrait. "Begin" goes to the letter.
 */
import type { UiFrame, UiScreen } from '@/core/ui';
import { PLAYER_PRESETS } from '@/art/characters/player-looks';
import { SCREENS, type Profile, type TitleCtx } from '../ctx';
import { FARM_MAX, FARM_SUGGESTIONS, NAME_MAX, PRONOUNS, PRONOUN_SETS, cleanName } from '../format';
import { FIELDS, optionLabel, presetIndex, presetState, randomLook, step, type FieldSpec } from '../look-editor';
import { LookPreview } from '../preview';
import { R, colour, stepRow, swatchFor } from '../ui-kit';

const TABS = ['You', 'Body', 'Clothes', 'Extras'] as const;
export type CreateMode = 'new' | 'host' | 'join';
const GROUP: Record<number, FieldSpec['group']> = { 1: 'body', 2: 'clothes', 3: 'extras' };

export function createScreen(ctx: TitleCtx): UiScreen {
  const game = ctx.game;
  const preview = new LookPreview(game);
  let p: Profile = ctx.loadProfile();
  let tab = 0;
  let sugg = 0;
  let warn: string | null = null;
  let warnT = 0;

  let mode: CreateMode = 'new';
  const begin = () => {
    const name = cleanName(p.name, '');
    if (!name) { warn = 'What should the village call you?'; warnT = 0; tab = 0; ctx.sfx('ui.error'); return; }
    p = { ...p, name, farm: cleanName(p.farm, 'Ninth Step', FARM_MAX) };
    ctx.saveProfile(p);
    if (mode === 'join') { ctx.go(SCREENS.together, { tab: 1 }); return; }
    ctx.hostAfterStart = mode === 'host';
    ctx.go(SCREENS.letter, p);
  };
  const back = () => { ctx.saveProfile(p); if (mode === 'new') ctx.go(SCREENS.main); else ctx.go(SCREENS.together, { tab: mode === 'join' ? 1 : 0 }); };

  return {
    id: SCREENS.create, modal: true, dim: true,
    onOpen(args) {
      const a = args as (Partial<Profile> & { mode?: CreateMode }) | undefined;
      mode = a?.mode ?? 'new';
      const { mode: _m, ...rest } = a ?? {};
      void _m;
      p = { ...ctx.loadProfile(), ...rest };
      if (!p.farm) p.farm = 'Ninth Step';
      tab = 0; warn = null;
      preview.request(p.look);
    },
    onBack() { back(); return true; },
    update(dt) { preview.update(dt); warnT += dt; },
    draw(f: UiFrame) {
      preview.request(p.look);
      const s = f.safe;
      const W = Math.min(s.w - 8, 392), H = Math.min(s.h - 6, 210);
      const box = R(s.x + (s.w - W) / 2, s.y + (s.h - H) / 2, W, H);
      f.panel(box, 'panel');
      f.text(mode === 'join' ? '{b}Your Look{/b}' : '{b}A New Life{/b}', box.x + 10, box.y + 8, { font: 'title', color: 'ink.0' });

      // -------------------------------------------------------------- left: preview column
      const scale = H >= 200 ? 4 : 3;
      const pw = 24 * scale + 8, ph = 32 * scale + 8;
      const pv = R(box.x + 8, box.y + 24, pw, ph);
      f.panel(pv, 'slot');
      f.draw.pushClip(pv.x + 2, pv.y + 2, pv.w - 4, pv.h - 4);
      const dir = preview.drawWalker(f, pv.x + 4, pv.y + 4, scale);
      f.draw.popClip();
      f.text(dir, pv.x + pv.w - 4, pv.y + pv.h - 10, { font: 'small', color: 'ink.1', align: 'right' });

      const rr = R(pv.x, pv.y + pv.h + 4, pw, f.touch ? 20 : 16);
      if (f.button('c.random', rr, 'Randomise', { icon: 'ui.icon.star' })) { p = { ...p, look: randomLook() }; ctx.sfx('ui.confirm', 0.5); }

      // -------------------------------------------------------------- right: tabs + editor
      const ex = pv.x + pw + 8, ew = box.x + box.w - 8 - ex;
      tab = f.tabs('c.tabs', R(ex, box.y + 6, Math.min(ew, 200), 16), [...TABS], tab);
      const area = R(ex, box.y + 24, ew, box.h - 24 - (f.touch ? 32 : 30));
      f.panel(area, 'paper');
      const inner = R(area.x + 6, area.y + 6, area.w - 12, area.h - 12);
      if (tab === 0) drawYou(f, inner);
      else drawFields(f, inner, GROUP[tab]);

      // -------------------------------------------------------------- bottom bar: back, the six presets, begin
      const bh = f.touch ? 20 : 18;
      const by = box.y + box.h - bh - 6;
      if (f.button('c.back', R(ex, by, 48, bh), 'Back')) back();
      const cur = presetIndex(p.look);
      const ps = f.touch ? 22 : 20;
      const px0 = ex + 54;
      PLAYER_PRESETS.forEach((pr, i) => {
        const r = R(px0 + i * (ps + 2), by + bh - ps, ps, ps);
        // the panel registers a blocking hit rect: draw it BEFORE the hit, or it swallows mouse clicks (QA-COOP-10)
        f.panel(r, cur === i ? 'slot.selected' : 'slot');
        const h = f.hit(`pre.${i}`, r, { focusable: true, tip: pr.name });
        if (h.hovered || h.focused) f.draw.rect(r.x + 1, r.y + 1, r.w - 2, r.h - 2, colour(f, 'amber.4', 0.4));
        const id = `char.preset.${pr.id}`;
        if (game.sprites?.has(id)) {
          f.draw.pushClip(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
          f.draw.sprite(game.sprites.frame(id, 0), r.x + Math.floor((r.w - 24) / 2), r.y + 1, { topLeft: true });
          f.draw.popClip();
        } else f.text(String(i + 1), r.x + r.w / 2, r.y + 5, { align: 'center', color: 'ink.0' });
        if (h.clicked) { p = { ...p, look: presetState(i) }; ctx.sfx('ui.confirm', 0.6); }
      });
      const bw2 = box.x + box.w - 8 - (px0 + 6 * (ps + 2) + 4);
      if (f.button('c.begin', R(box.x + box.w - 8 - bw2, by, bw2, bh), mode === 'join' ? 'Done' : 'Begin', { icon: mode === 'join' ? 'ui.icon.check' : 'ui.icon.lantern' })) begin();
      if (warn && warnT < 4) f.text(warn, area.x + 8, area.y + area.h - 14, { color: 'vermilion.2' });
    },
  };

  function drawYou(f: UiFrame, r: { x: number; y: number; w: number; h: number }): void {
    const lw = 56;
    const rowH = f.touch ? 20 : 16;
    const portrait = R(r.x + r.w - 54, r.y, 54, 54);
    const fw = r.w - lw - 60;
    let y = r.y + 1;
    f.text('Name', r.x, y + 4, { color: 'ink.1' });
    p = { ...p, name: f.textInput('c.name', R(r.x + lw, y, fw, rowH), p.name, { placeholder: 'your name', max: NAME_MAX }) };
    y += rowH + 6;
    f.text('Farm', r.x, y + 4, { color: 'ink.1' });
    p = { ...p, farm: f.textInput('c.farm', R(r.x + lw, y, fw, rowH), p.farm, { placeholder: 'Ninth Step', max: FARM_MAX }) };
    y += rowH + 3;
    if (f.button('c.suggest', R(r.x + lw, y, fw, rowH), 'Suggest a name', { icon: 'ui.icon.leaf' })) {
      sugg = (sugg + 1 + Math.floor(Math.random() * 3)) % FARM_SUGGESTIONS.length;
      p = { ...p, farm: FARM_SUGGESTIONS[sugg] };
    }
    y += rowH + 8;
    f.text('Call me', r.x, y + 4, { color: 'ink.1' });
    const bw = Math.floor((r.w - lw - 4) / 3) - 2;
    PRONOUNS.forEach((pr, i) => {
      const b = R(r.x + lw + i * (bw + 3), y, bw, rowH);
      const sel = p.pronoun === pr;
      if (sel) f.draw.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4, colour(f, 'amber.3'));
      if (f.button(`c.pro.${pr}`, b, PRONOUN_SETS[pr].label, { style: sel ? 'button' : 'button' })) p = { ...p, pronoun: pr };
    });
    y += rowH + 8;
    f.text(`The village will say: “${cap(PRONOUN_SETS[p.pronoun].subj)} ${p.pronoun === 'they' ? 'are' : 'is'} new here, and the farm is ${PRONOUN_SETS[p.pronoun].possPro} now.”`, r.x, y, { color: 'ink.1', wrap: r.w - 4, font: 'small' });
    f.panel(portrait, 'dialogue.portrait');
    preview.drawPortrait(f, portrait.x + 3, portrait.y + 3);
  }

  function drawFields(f: UiFrame, r: { x: number; y: number; w: number; h: number }, group: FieldSpec['group']): void {
    const fields = FIELDS.filter((x) => x.group === group);
    const rowH = f.touch ? 20 : 16;
    const gap = Math.max(2, Math.min(8, Math.floor((r.h - fields.length * rowH) / Math.max(1, fields.length))));
    fields.forEach((fs, i) => {
      const v = p.look[fs.key];
      const sw = fs.color ? swatchFor(f, 'cloth', v) : fs.key === 'hairColor' ? swatchFor(f, 'hair', v) : fs.key === 'skin' ? swatchFor(f, 'skin', v) : null;
      const d = stepRow(f, `c.${fs.key}`, R(r.x, r.y + i * (rowH + gap), r.w, rowH), fs.label, optionLabel(v), { swatch: sw, labelW: 70 });
      if (d) { p = { ...p, look: step(p.look, fs.key, d) }; ctx.sfx('ui.tab', 0.4); }
    });
  }
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
