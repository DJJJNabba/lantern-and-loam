/**
 * The Social page: met villagers with portrait, role, bonds as knotted cords, talked/gifted-today marks; a detail
 * pane with birthday, where they usually are, discovered gift tastes and (once befriended) their bio. Drawn as a menu
 * tab when the `menu` system exists, else as the standalone screen `npc.social`. Reads stores only.
 */
import type { Game } from '@/core/game';
import type { NpcDef } from '@/core/schema';
import type { Rect, RGBA } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { bondsOf, statusOf } from './friendship';
import { humanSpot, usualStop } from './schedule';
import { FRIEND_BONDS, MAX_BONDS, type Friend, type NpcShared, type Taste } from './types';

const SEASON = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' } as const;
const STATUS_LABEL = { stranger: 'Stranger', acquainted: 'Acquaintance', friend: 'Friend', courting: 'Courting', partner: 'Partner' } as const;

export interface SocialModel {
  defs(): readonly NpcDef[];
  friend(npc: string): Friend | undefined;
  shared(): Readonly<NpcShared>;
}

export class SocialPage {
  private sel: string | null = null;

  constructor(private readonly game: Game, private readonly model: SocialModel) {}

  draw(f: UiFrame, area: Rect): void {
    const met = this.model.defs().filter((d) => this.model.friend(d.id)?.met)
      .sort((a, b) => (this.model.friend(b.id)!.pts - this.model.friend(a.id)!.pts) || a.name.localeCompare(b.name));
    if (!met.length) {
      f.text("You haven't met anyone yet.\nSay hello to the people of Kettlewick.", area.x + area.w / 2, area.y + area.h / 2 - 10, { align: 'center', color: 'ink.1' });
      return;
    }
    if (!this.sel || !met.some((d) => d.id === this.sel)) this.sel = met[0]!.id;
    const listW = Math.min(200, Math.floor(area.w * 0.52));
    const rowH = f.touch ? 30 : 28;
    const list: Rect = { x: area.x, y: area.y, w: listW, h: area.h };
    f.panel(list, 'inset');
    const off = f.scrollBegin('social.list', { x: list.x + 2, y: list.y + 2, w: list.w - 4, h: list.h - 4 }, met.length * rowH);
    met.forEach((d, i) => {
      const r: Rect = { x: list.x + 3, y: list.y + 3 + off + i * rowH, w: list.w - 12, h: rowH - 2 };
      if (r.y + r.h < list.y || r.y > list.y + list.h) return;
      const hit = f.hit(`social.row.${d.id}`, r, { focusable: true, tip: `${d.name} — ${d.role}` });
      if (hit.clicked) { this.sel = d.id; try { this.game.audio.sfx('ui.click', { local: true }); } catch { /* */ } }
      this.row(f, r, d, this.sel === d.id || hit.focused);
    });
    f.scrollEnd();
    const sel = met.find((d) => d.id === this.sel)!;
    this.detail(f, { x: area.x + listW + 6, y: area.y, w: area.w - listW - 6, h: area.h }, sel);
  }

  private row(f: UiFrame, r: Rect, d: NpcDef, selected: boolean): void {
    const fr = this.model.friend(d.id)!;
    if (selected) f.draw.rect(r.x, r.y, r.w, r.h, this.col('amber.3', 0.35));
    this.face(f, d, r.x + 1, r.y + 1, 24);
    const today = this.game.clock.dayIndex;
    f.text(d.name, r.x + 29, r.y + 3, { color: 'ink.0' });
    this.cords(f, r.x + r.w - 72, r.y + 4, bondsOf(fr.pts), fr.pts, 7);
    f.text(this.clip(f, d.role, r.w - 29 - 30), r.x + 29, r.y + 15, { font: 'small', color: 'ink.1' });
    // talked / gifted today
    const ix = r.x + r.w - 24;
    this.mark(f, 'ui.icon.chat', ix, r.y + 13, fr.talkDay === today, 'T');
    this.mark(f, 'ui.icon.gift', ix + 12, r.y + 13, fr.giftDay === today, 'G');
  }

  private detail(f: UiFrame, r: Rect, d: NpcDef): void {
    f.panel(r, 'paper');
    const fr = this.model.friend(d.id)!;
    const bonds = bondsOf(fr.pts);
    const x = r.x + 6;
    // portrait
    const pid = d.portrait ?? `portrait.${d.id}`;
    if (this.game.sprites?.has(pid)) f.sprite(pid, x, r.y + 6);
    else this.face(f, d, x, r.y + 6, 48);
    const tx = x + 54;
    f.text(`{b}${d.fullName ?? d.name}{/b}`, tx, r.y + 6, { color: 'ink.0', wrap: r.w - 62 });
    f.text(this.clip(f, d.role, r.w - 62), tx, r.y + 18, { font: 'small', color: 'ink.1' });
    f.text(`${STATUS_LABEL[statusOf(fr)]}  ${bonds}/${MAX_BONDS}`, tx, r.y + 28, { font: 'small', color: 'ink.1' });
    this.cords(f, tx + 2, r.y + 40, bonds, fr.pts, Math.min(12, Math.floor((r.w - 66) / MAX_BONDS)));
    const bd = d.birthday ? `${SEASON[d.birthday.season]} ${d.birthday.day}` : '—';
    // scrolling body: birthday, whereabouts, tastes, bio
    const body: Rect = { x: r.x + 3, y: r.y + 58, w: r.w - 6, h: r.h - 61 };
    const where = this.usually(d.id);
    const tastes = this.tastes(fr);
    const bio = bonds >= FRIEND_BONDS ? d.bio : '{c:ink.1}Become friends to learn more about them.{/c}';
    const wrapW = body.w - 10;
    const bioH = f.measure(bio, { font: 'small', wrap: wrapW }).h;
    const tasteRows = (['love', 'like', 'dislike', 'hate'] as Taste[]).filter((t) => tastes[t].length);
    const contentH = 24 + (tasteRows.length ? tasteRows.length * 18 + 12 : 12) + bioH + 8;
    const off = f.scrollBegin(`social.detail.${d.id}`, body, contentH);
    let y = body.y + 2 + off;
    f.text(`Birthday: ${bd}`, body.x + 4, y, { font: 'small', color: 'ink.0' }); y += 9;
    f.text(this.clip(f, `Usually: ${where}`, wrapW), body.x + 4, y, { font: 'small', color: 'ink.0' }); y += 13;
    if (!tasteRows.length) { f.text('Gift tastes: none discovered yet.', body.x + 4, y, { font: 'small', color: 'ink.1' }); y += 12; }
    else {
      f.text('Gift tastes', body.x + 4, y, { font: 'small', color: 'ink.1' }); y += 10;
      for (const t of tasteRows) {
        f.text(t[0]!.toUpperCase() + t.slice(1), body.x + 4, y + 5, { font: 'small', color: t === 'love' || t === 'like' ? 'moss.1' : 'vermilion.1' });
        tastes[t].slice(0, Math.max(1, Math.floor((wrapW - 40) / 17))).forEach((id, i) => f.item({ id, qty: 1 }, body.x + 40 + i * 17, y, { qty: false }));
        y += 18;
      }
      y += 2;
    }
    f.text(bio, body.x + 4, y, { font: 'small', color: 'ink.0', wrap: wrapW });
    f.scrollEnd();
  }

  private usually(id: string): string {
    const a = this.model.shared().agents[id];
    if (!a || !a.stops.length) return 'out of the valley';
    const s = usualStop(a.stops);
    if (!s) return '—';
    if (s.map === 'offstage') return 'out of the valley';
    const m = this.game.content.maps.find(s.map);
    const place = m?.name ?? s.map.replace(/^int\./, '').replace(/_/g, ' ');
    return `${place}, ${humanSpot(s.spot)}`;
  }

  private tastes(fr: Friend): Record<Taste, string[]> {
    const out: Record<Taste, string[]> = { love: [], like: [], neutral: [], dislike: [], hate: [] };
    for (const [item, t] of Object.entries(fr.tastes)) out[t].push(item);
    return out;
  }

  /** Bonds as a cord with knots: full knot per bond, half knot for progress into the next. */
  private cords(f: UiFrame, x: number, y: number, bonds: number, pts: number, pitch: number): void {
    const has = this.game.sprites?.has('ui.bond.full');
    const half = pts % 250 >= 125 && bonds < MAX_BONDS;
    f.draw.rect(x - 2, y + 3, pitch * MAX_BONDS + 2, 1, this.col('vermilion.1', 0.7));
    for (let i = 0; i < MAX_BONDS; i++) {
      const kind = i < bonds ? 'full' : i === bonds && half ? 'half' : 'empty';
      const kx = x + i * pitch;
      if (has && pitch >= 11) { f.draw.sprite(`ui.bond.${kind}`, kx - 3, y - 2, { topLeft: true }); continue; }
      const c = kind === 'full' ? this.col('vermilion.3') : kind === 'half' ? this.col('vermilion.2', 0.8) : this.col('paper.2');
      f.draw.rect(kx, y + 1, 5, 5, this.col('ink.0', 0.85));
      f.draw.rect(kx + 1, y + 2, 3, 3, c);
    }
  }

  private mark(f: UiFrame, icon: string, x: number, y: number, on: boolean, letter: string): void {
    if (this.game.sprites?.has(icon)) { f.draw.sprite(icon, x, y, { topLeft: true, alpha: on ? 1 : 0.22 }); return; }
    f.text(letter, x + 3, y + 2, { font: 'small', color: on ? 'moss.1' : 'paper.2' });
  }

  /** A square crop of the portrait (head), or of the walk sheet, or a lettered chip. */
  private face(f: UiFrame, d: NpcDef, x: number, y: number, size: number): void {
    const pid = d.portrait ?? `portrait.${d.id}`;
    f.draw.rect(x, y, size, size, this.col('paper.2'));
    if (this.game.sprites?.has(pid)) {
      f.draw.pushClip(x, y, size, size);
      const s = size >= 48 ? 0 : 12;
      f.draw.sprite(pid, x - s, y - (size >= 48 ? 0 : 4), { topLeft: true });
      f.draw.popClip();
      return;
    }
    f.text(d.name[0] ?? '?', x + size / 2, y + size / 2 - 5, { align: 'center', color: 'ink.0' });
  }

  private clip(f: UiFrame, s: string, w: number): string {
    if (f.measure(s, { font: 'small' }).w <= w) return s;
    let t = s;
    while (t.length > 1 && f.measure(`${t}…`, { font: 'small' }).w > w) t = t.slice(0, -1);
    return `${t.trimEnd()}…`;
  }

  private col(name: string, alpha = 1): RGBA {
    try { const c = this.game.ui.color(name); return [c[0], c[1], c[2], c[3] * alpha]; } catch { return [0.5, 0.5, 0.5, alpha]; }
  }
}
