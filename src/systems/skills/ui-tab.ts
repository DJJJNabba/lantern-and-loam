/**
 * Menu tab `skills`: six skills as tea-leaf sprigs (ten leaf pips, the next one filling), xp counters, perk knots at
 * 5 and 10 (chosen / waiting / locked); a detail page with the description, what the next level brings (text +
 * recipe icons), perks taken and a "Choose a path" button for pending choices. Reads stores only.
 */
import type { SkillsApi } from '@/core/apis';
import type { Game } from '@/core/game';
import type { Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { levelText, perkOptions, recipesAt, splitPerkText } from './logic';
import { clip, col, drawSkillIcon, leafSprig, sfx, SKILL_ACCENT } from './ui-common';

const PITCH = 12;

export function registerSkillsTab(game: Game, api: SkillsApi): void {
  let sel = 'farming';
  game.systems.get('menu').registerTab({
    id: 'skills', title: 'Skills', icon: 'ui.icon.skills', order: 20,
    badge: () => api.pendingPerks(game.net.localId).length,
    draw: (f, area) => draw(f, area),
  });

  function draw(f: UiFrame, area: Rect): void {
    const me = game.net.localId;
    const defs = api.defs();
    if (!defs.length) { f.text('No skills are known in this world.', area.x + 8, area.y + 8, { color: 'ink.1' }); return; }
    if (!defs.some((d) => d.id === sel)) sel = defs[0]!.id;
    const listW = Math.min(226, Math.floor(area.w * 0.6));
    const rowH = Math.floor(Math.min(f.touch ? 34 : 32, (area.h - 2) / defs.length));
    const pending = api.pendingPerks(me);
    defs.forEach((d, i) => {
      const r: Rect = { x: area.x, y: area.y + i * rowH, w: listW, h: rowH - 2 };
      const h = f.hit(`skills.row.${d.id}`, r, { focusable: true, tip: `${d.name}: ${d.description}` });
      if (h.clicked && sel !== d.id) { sel = d.id; sfx(game, 'ui.click'); }
      const on = sel === d.id;
      const accent = SKILL_ACCENT[d.id] ?? 'tea';
      if (on || h.focused) f.draw.rect(r.x, r.y, r.w, r.h, col(game, 'amber.3', 0.28));
      f.draw.rect(r.x, r.y + r.h, r.w, 1, col(game, 'ink.1', 0.15));
      const pr = api.progress(me, d.id);
      const eff = api.effectiveLevel(me, d.id);
      drawSkillIcon(f, game, d.id, r.x + 3, r.y + Math.round((r.h - 12) / 2));
      f.text(d.name, r.x + 19, r.y + 2, { color: 'ink.0' });
      f.text(`${pr.level}${eff > pr.level ? `{c:moss.2}+${eff - pr.level}{/c}` : ''}`, r.x + 84, r.y + 2, { color: on ? `${accent}.1` : 'ink.0', align: 'right' });
      const frac = f.anim(`skills.frac.${d.id}`, pr.frac, 6);
      leafSprig(f, game, r.x + 94, r.y + 4, pr.level, frac, accent, PITCH);
      const xpLine = pr.max ? 'mastered' : `${Math.floor(pr.into)} / ${pr.need}`;
      f.text(xpLine, r.x + 19, r.y + 13, { font: 'small', color: 'ink.1' });
      // perk knots at 5 and 10
      [5, 10].forEach((lvl, k) => {
        const kx = r.x + 94 + (lvl - 1) * PITCH + 2, ky = r.y + 13;
        const taken = perkOptions(d, lvl).find((o) => api.hasPerk(me, o.perk));
        const wait = pending.some((p) => p.skill === d.id && p.level === lvl);
        const lbl = taken ? (taken.perk.endsWith('a') ? 'I' : 'II') : wait ? '!' : String(lvl);
        const c = taken ? col(game, `${accent}.2`) : wait ? col(game, (Math.floor(f.age * 3) % 2) ? 'amber.3' : 'vermilion.2') : col(game, 'paper.1', 0.7);
        f.draw.rect(kx - 3, ky, 13, 9, col(game, 'ink.0', taken || wait ? 0.7 : 0.3));
        f.draw.rect(kx - 2, ky + 1, 11, 7, c);
        f.text(lbl, kx + 3, ky, { font: 'small', color: taken || wait ? 'paper.4' : 'ink.1', align: 'center' });
        void k;
      });
    });
    detail(f, { x: area.x + listW + 6, y: area.y, w: area.w - listW - 6, h: area.h }, sel, pending.filter((p) => p.skill === sel));
  }

  function detail(f: UiFrame, r: Rect, skill: string, pend: { skill: string; level: number }[]): void {
    const me = game.net.localId;
    const d = game.content.skills.find(skill);
    if (!d) return;
    const accent = SKILL_ACCENT[skill] ?? 'tea';
    f.panel(r, 'paper');
    const pr = api.progress(me, skill);
    drawSkillIcon(f, game, skill, r.x + 6, r.y + 6);
    f.text(`{b}${d.name}{/b}`, r.x + 22, r.y + 5, { color: `${accent}.1` });
    f.text(`Level ${pr.level}`, r.x + r.w - 6, r.y + 5, { align: 'right', color: 'ink.0', font: 'small' });
    const body: Rect = { x: r.x + 3, y: r.y + 20, w: r.w - 6, h: r.h - 23 - (pend.length ? (f.touch ? 24 : 20) : 0) };
    const ww = body.w - 8;
    const next = pr.max ? null : pr.level + 1;
    const nextText = next ? (perkOptions(d, next).length ? 'Choose one of two perks.' : levelText(d, next)) : '';
    const recipes = next ? recipesAt(d, next).map((id) => game.content.recipes.find(id)?.output.id).filter(Boolean) as string[] : [];
    const perks = [5, 10].map((l) => perkOptions(d, l).find((o) => api.hasPerk(me, o.perk))).filter(Boolean) as { perk: string; text: string }[];
    const descH = f.measure(d.description, { font: 'small', wrap: ww }).h;
    const nextH = next ? 10 + f.measure(nextText || '—', { font: 'small', wrap: ww }).h + (recipes.length ? Math.ceil(recipes.length / Math.max(1, Math.floor(ww / 15))) * 15 : 0) : 12;
    const perkH = perks.reduce((a, p) => a + 10 + f.measure(splitPerkText(p.text)[1], { font: 'small', wrap: ww }).h, 12);
    const off = f.scrollBegin(`skills.detail.${skill}`, body, descH + nextH + perkH + 14);
    let y = body.y + 2 + off;
    f.text(d.description, body.x + 4, y, { font: 'small', color: 'ink.1', wrap: ww }); y += descH + 5;
    if (next) {
      f.text(`{b}Level ${next}{/b}  {c:ink.1}in ${Math.max(0, Math.ceil(pr.need - pr.into))} xp{/c}`, body.x + 4, y, { font: 'small', color: 'ink.0' }); y += 10;
      f.text(nextText || '—', body.x + 4, y, { font: 'small', color: 'ink.0', wrap: ww }); y += f.measure(nextText || '—', { font: 'small', wrap: ww }).h + 1;
      const per = Math.max(1, Math.floor(ww / 15));
      recipes.forEach((id, i) => f.item({ id, qty: 1 }, body.x + 4 + (i % per) * 15, y + Math.floor(i / per) * 15, { qty: false, alpha: 0.55 }));
      if (recipes.length) y += Math.ceil(recipes.length / per) * 15;
    } else {
      f.text('{c:amber.1}Mastered.{/c} Every leaf on this sprig is yours.', body.x + 4, y, { font: 'small', color: 'ink.0', wrap: ww }); y += 12;
    }
    y += 4;
    f.text('{b}Paths taken{/b}', body.x + 4, y, { font: 'small', color: 'ink.0' }); y += 10;
    if (!perks.length) { f.text('None yet — at levels 5 and 10.', body.x + 4, y, { font: 'small', color: 'ink.1' }); }
    for (const p of perks) {
      const [name, txt] = splitPerkText(p.text);
      f.text(`{c:${accent}.1}${name}{/c}`, body.x + 4, y, { font: 'small' }); y += 9;
      f.text(txt, body.x + 4, y, { font: 'small', color: 'ink.0', wrap: ww }); y += f.measure(txt, { font: 'small', wrap: ww }).h + 1;
    }
    f.scrollEnd();
    if (pend.length) {
      const bh = f.touch ? 20 : 16;
      const lbl = clip(f, `Choose your level ${pend[0]!.level} path`, r.w - 20);
      if (f.button('skills.choose', { x: r.x + 6, y: r.y + r.h - bh - 4, w: r.w - 12, h: bh }, lbl, { icon: 'ui.icon.star' })) {
        void game.ui.open('skills.perk', pend[0]);
      }
    }
  }
}
