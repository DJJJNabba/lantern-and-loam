/**
 * Dialogue box: queued `say()` / `ask()` calls, typewriter reveal with punctuation pauses and voice blips,
 * speaker nameplate, 48x48 portrait with emotions (`{e:happy}` marks switch it mid-text), long pages split into
 * boxes of 4 lines, choices (keyboard/pad/touch), `{player}` / `{farm}` tokens. Never overlaps: calls queue.
 */
import type { Frame, ISpriteStore } from '@/core/art';
import type { SayOpts } from '@/core/ui';
import { layoutText, type TextLayout } from '@/engine/ui/font';
import { easeInCubic, easeOutBack } from './anim';
import type { UiInput } from './input-snap';
import { Layer } from './layer';
import type { UiRuntime } from './runtime';
import type { UiFrameImpl } from './widgets';

export interface DialogueHost {
  rt: UiRuntime;
  sprites(): ISpriteStore | undefined;
  voice(id: string, pitch: number): void;
  /** Characters per second (setting). */
  speed(): number;
}

interface Entry {
  pages: string[];
  speaker?: string;
  portrait?: string;
  emotion: string;
  choices?: string[];
  voice?: string;
  resolve: (n: number) => void;
}

const LINES = 4;
/** Seconds after a box finishes typing during which a press does not advance it (feel: no mis-skips). */
export const ADVANCE_GRACE = 0.25;
const PAUSES: Record<string, number> = { '.': 0.2, '!': 0.2, '?': 0.22, ',': 0.08, ';': 0.1, ':': 0.1, '…': 0.3, '—': 0.12 };

export class Dialogue {
  readonly layer = new Layer('dlg', 'dialogue');
  private readonly queue: Entry[] = [];
  private cur: Entry | null = null;
  private page = 0;
  private box = 0;
  private reveal = 0;
  private pause = 0;
  private blip = 0;
  private lay: TextLayout | null = null;
  private chars: string[] = [];
  private lineStart: number[] = [];
  private emotion = 'neutral';
  private startFrame = -1;
  private closing = -1;
  private lastEntry: Entry | null = null;
  private wrap = 300;
  /** layer.age when the current box finished revealing (-1 = still typing). */
  private doneAt = -1;

  constructor(private readonly host: DialogueHost) {}

  get active(): boolean { return this.cur !== null || this.queue.length > 0; }
  /** Visible (including the close animation). */
  get visible(): boolean { return this.active || this.closing >= 0; }

  enqueue(opts: SayOpts | string | string[], choicesOverride?: string[]): Promise<number> {
    return new Promise<number>((resolve) => {
      let o: SayOpts;
      if (typeof opts === 'string' || Array.isArray(opts)) o = { text: opts };
      else o = opts ?? { text: '' };
      const raw = Array.isArray(o.text) ? o.text : [o.text ?? ''];
      const pages = raw.map((p) => String(p ?? '')).filter((p, i, a) => p.length > 0 || a.length === 1);
      const choices = choicesOverride ?? o.choices;
      this.queue.push({
        pages: pages.length ? pages : [''], speaker: o.speaker, portrait: o.portrait, emotion: o.emotion ?? 'neutral',
        choices: choices && choices.length ? choices.slice() : undefined, voice: o.voice, resolve,
      });
    });
  }

  /** Resolve everything (e.g. on session end). */
  clear(): void {
    for (const e of this.queue) e.resolve(-1);
    this.queue.length = 0;
    if (this.cur) { this.cur.resolve(-1); this.cur = null; }
  }

  update(dt: number): void {
    if (!this.cur && this.queue.length) this.start(this.queue.shift()!, this.closing >= 0);
    if (this.closing >= 0) { this.closing += dt; if (this.closing > 0.14) { this.closing = -1; this.lastEntry = null; } }
    if (!this.cur || !this.lay) return;
    this.layer.age += dt;
    const end = this.boxEnd();
    if (this.reveal >= end) { if (this.doneAt < 0) this.doneAt = this.layer.age; return; }
    if (this.pause > 0) { this.pause -= dt; return; }
    let budget = dt * this.host.speed();
    while (budget > 0 && this.reveal < end) {
      const step = Math.min(1, budget, end - this.reveal);
      const before = Math.floor(this.reveal);
      this.reveal += step;
      budget -= step;
      const after = Math.floor(this.reveal);
      if (after > before) {
        const ch = this.chars[after - 1] ?? ' ';
        if (ch !== ' ') {
          this.blip++;
          if (this.blip % 3 === 1) this.host.voice(this.cur.voice ?? 'ui.voice', 0.95 + ((ch.charCodeAt(0) * 7) % 11) / 100);
        }
        const p = PAUSES[ch];
        if (p && (this.chars[after] === ' ' || after >= this.lay.total)) { this.pause = p; break; }
      }
    }
  }

  private start(e: Entry, keepBox: boolean): void {
    this.cur = e;
    this.lastEntry = e;
    this.closing = -1;
    if (!keepBox) this.layer.age = 0;
    this.page = 0;
    this.emotion = e.emotion;
    this.layer.focusId = null;
    this.startFrame = this.host.rt.frameNo;
    this.preparePage();
  }

  private preparePage(): void {
    const e = this.cur!;
    const text = e.pages[this.page] ?? '';
    const wrap = this.wrapFor(e);
    this.lay = layoutText(text, { wrap, resolve: this.host.rt.resolveToken });
    this.wrap = wrap;
    const total = this.lay.total;
    this.chars = new Array<string>(total).fill(' ');
    this.lineStart = [];
    for (const it of this.lay.items) {
      if (it.kind === 'glyph') this.chars[it.index] = it.ch;
      const ls = this.lineStart[it.line];
      if (ls === undefined || it.index < ls) this.lineStart[it.line] = it.index;
    }
    for (let l = 0; l < this.lay.lines.length; l++) if (this.lineStart[l] === undefined) this.lineStart[l] = l > 0 ? this.lineStart[l - 1] : 0;
    this.box = 0;
    this.reveal = 0;
    this.pause = 0;
    this.blip = 0;
    this.doneAt = -1;
  }

  private wrapFor(e: Entry): number {
    const s = this.host.rt.safe;
    const bw = Math.min(s.w - 8, 400);
    return bw - (e.portrait ? 84 : 24);
  }

  private boxes(): number { return Math.max(1, Math.ceil((this.lay?.lines.length ?? 1) / LINES)); }
  private boxStart(): number { return this.lineStart[this.box * LINES] ?? 0; }
  private boxEnd(): number {
    const next = this.lineStart[(this.box + 1) * LINES];
    return next !== undefined ? next : this.lay?.total ?? 0;
  }
  private boxDone(): boolean { return this.reveal >= this.boxEnd(); }
  private isLast(): boolean { return this.page >= (this.cur?.pages.length ?? 1) - 1 && this.box >= this.boxes() - 1; }
  private showChoices(): boolean { return !!this.cur?.choices && this.isLast() && this.boxDone(); }

  private advance(): void {
    if (!this.cur) return;
    // a press while typing only completes the text; the grace starts now
    if (!this.boxDone()) { this.reveal = this.boxEnd(); this.pause = 0; this.doneAt = this.layer.age; return; }
    if (this.inGrace()) return;
    if (this.box < this.boxes() - 1) { this.box++; this.reveal = this.boxStart(); this.doneAt = -1; return; }
    if (this.page < this.cur.pages.length - 1) { this.page++; this.preparePage(); this.host.rt.sfx('ui.advance', 0.5); return; }
    if (!this.cur.choices) this.finish(-1);
  }

  /** The box finished typing less than ADVANCE_GRACE ago. */
  private inGrace(): boolean { return this.doneAt < 0 || this.layer.age - this.doneAt < ADVANCE_GRACE; }

  private finish(n: number): void {
    const e = this.cur;
    this.cur = null;
    this.lay = null;
    if (!this.queue.length) this.closing = 0;
    else this.start(this.queue.shift()!, true);
    e?.resolve(n);
  }

  /** Input + draw. The frame must already be bound to `this.layer`. */
  draw(f: UiFrameImpl, inp: UiInput): void {
    const e = this.cur ?? this.lastEntry;
    if (!e) return;
    const rt = this.host.rt;
    const acceptInput = this.cur !== null && rt.frameNo > this.startFrame;
    const choices = this.showChoices();
    if (acceptInput && !choices) {
      if (inp.confirm || inp.cancel || inp.pressed) {
        this.advance();
        // the press is spent: it must not also pick a choice that appears this frame
        inp.confirm = inp.confirmClick = inp.cancel = false;
        this.host.rt.activeKey = null;
        this.host.rt.suppressClick = true;
      }
    } else if (acceptInput && choices && this.inGrace() && (inp.confirm || inp.cancel || inp.pressed)) {
      // choices just appeared: a press landing in the grace window must not pick one unread
      inp.confirm = inp.confirmClick = inp.cancel = false;
      this.host.rt.activeKey = null;
      this.host.rt.suppressClick = true;
    } else if (acceptInput && choices && inp.cancel) { this.finish(-1); return; }

    // envelope
    const s = rt.safe;
    const t = this.closing >= 0 ? 1 - easeInCubic(this.closing / 0.14) : easeOutBack(Math.min(1, this.layer.age / 0.22));
    const bw = Math.min(s.w - 8, 400);
    const bh = LINES * 10 + 18;
    const bx = s.x + Math.floor((s.w - bw) / 2);
    const by = s.y + s.h - bh - 4 + Math.round((1 - t) * 24);
    const alpha = Math.max(0, Math.min(1, t * 1.5));
    const td = f.draw as unknown as { alpha: number };
    const baseAlpha = td.alpha;
    td.alpha = baseAlpha * alpha;

    f.panel({ x: bx, y: by, w: bw, h: bh }, 'dialogue');
    let tx = bx + 12;
    if (e.portrait) {
      const px = bx + 7, py = by + Math.floor((bh - 54) / 2);
      if (rt.skin.isArt('dialogue.portrait')) rt.skin.panel(f.draw, px, py, 54, 54, 'dialogue.portrait');
      else f.panel({ x: px, y: py, w: 54, h: 54 }, 'inset');
      this.drawPortrait(f, e, px + 3, py + 3);
      tx = px + 54 + 9;
    }
    if (e.speaker) {
      const nw = f.measure(e.speaker).w + 14;
      const nx = e.portrait ? bx + 8 : bx + 10;
      f.panel({ x: nx, y: by - 9, w: Math.max(40, nw), h: 14 }, 'nameplate');
      f.text(e.speaker, nx + Math.floor(Math.max(40, nw) / 2), by - 6, { color: 'paper.4', align: 'center' });
    }
    // text
    if (this.lay && this.cur) {
      const lh = this.lay.lineHeight;
      const reveal = Math.floor(this.reveal);
      for (const m of this.lay.marks) if (m.name === 'e' && m.arg && m.index <= reveal) this.emotion = m.arg;
      const ty = by + 9;
      f.draw.pushClip(tx - 2, ty - 1, bw - (tx - bx) - 6, LINES * lh + 2);
      // one layout per page; the typewriter only moves the reveal limit (no re-layout per frame)
      f.drawLayout(this.lay, tx, ty - this.box * LINES * lh, reveal >= this.lay.total ? undefined : { reveal });
      f.draw.popClip();
      if (this.boxDone() && !choices) {
        const bob = Math.round(Math.sin(this.layer.age * 7) * 1.5);
        rt.skin.nextArrow(f.draw, bx + bw - 16, by + bh - 11 + bob);
      }
    }
    td.alpha = baseAlpha;
    if (choices && this.cur?.choices) this.drawChoices(f, this.cur.choices, bx, by, bw);
  }

  private drawChoices(f: UiFrameImpl, choices: string[], bx: number, by: number, bw: number): void {
    const rowH = f.touch ? 18 : 14;
    let cw = 60;
    for (const c of choices) cw = Math.max(cw, f.measure(c).w + 26);
    cw = Math.min(cw, bw - 20);
    const ch = choices.length * rowH + 10;
    const cx = bx + bw - cw - 6;
    const cy = by - ch - (this.cur?.speaker ? 4 : 3);
    f.panel({ x: cx, y: cy, w: cw, h: ch }, 'paper');
    const L = this.layer;
    // F-08: the row that Enter / A would pick is always shown (focused row, default the first), unless the pointer
    // is over another row; unselected rows use the `ui.choice` art when it exists.
    let hot = -1, focusedRow = 0, clicked = -1;
    const rows = this.rowScratch;
    rows.length = 0;
    for (let i = 0; i < choices.length; i++) {
      const id = L.subId('choice', i);
      if (i === 0) f.focus(id);
      if (L.focusId === id) focusedRow = i;
      const r = { x: cx + 4, y: cy + 5 + i * rowH, w: cw - 8, h: rowH };
      const h = f.hit(id, r);
      if (h.hovered || (f.touch && h.down)) hot = i;
      if (h.clicked && clicked < 0) clicked = i;
      rows.push(r);
    }
    const selIdx = hot >= 0 ? hot : focusedRow;
    for (let i = 0; i < choices.length; i++) {
      const r = rows[i]!;
      const sel = i === selIdx;
      // drawn straight through the skin: a panel() would register a hit over the row and swallow its click
      const sk = this.host.rt.skin;
      if (sel) {
        sk.panel(f.draw, r.x, r.y, r.w, r.h, 'choice.selected');
        sk.choiceMarker(f.draw, r.x + 2, r.y + Math.floor(rowH / 2), this.layer.age);
      } else sk.panel(f.draw, r.x, r.y, r.w, r.h, 'choice');
      f.text(choices[i]!, r.x + 12, r.y + Math.floor((rowH - 10) / 2) + 1, { color: sel ? 'ink.0' : 'wood.1' });
    }
    if (clicked >= 0) { this.host.rt.sfx('ui.choice.confirm'); this.finish(clicked); }
  }
  private readonly rowScratch: { x: number; y: number; w: number; h: number }[] = [];

  private drawPortrait(f: UiFrameImpl, e: Entry, x: number, y: number): void {
    const sp = this.host.sprites();
    const id = e.portrait!;
    let frame: Frame | null = null;
    try {
      if (sp && sp.has(id)) {
        const em = sp.anim(id, this.emotion) ? this.emotion : sp.anim(id, 'neutral') ? 'neutral' : null;
        frame = em ? sp.animFrame(id, em, this.layer.age) : sp.frame(id, 0);
      }
    } catch { frame = null; }
    if (frame) { f.draw.sprite(frame, x, y); return; }
    // placeholder: soft paper card with the speaker's initial
    const sk = this.host.rt.skin;
    f.draw.rect(x, y, 48, 48, sk.c('paper.2'));
    f.draw.rect(x, y + 30, 48, 18, sk.c('paper.1'));
    const initial = (e.speaker ?? '?').charAt(0).toUpperCase();
    f.text(initial, x + 24, y + 12, { font: 'title', color: 'wood.1', align: 'center' });
    f.text(this.emotion, x + 24, y + 38, { font: 'small', color: 'paper.4', align: 'center' });
  }
}
