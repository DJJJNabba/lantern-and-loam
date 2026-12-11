/**
 * Settings (reachable from the title, and in-game via `game.systems.get('title').open('settings')`):
 * Sound (volumes + test blips), Display (quality, reduce motion, UI scale, fullscreen / home-screen hint, language),
 * Controls (key rebinding with conflict detection), Touch (tap-to-move, stick side), About (credits).
 * `applySettings(game)` pushes stored settings into the audio engine and renderer (boot + every change).
 */
import type { Game } from '@/core/game';
import type { InputAction } from '@/core/services';
import type { Json, Rect } from '@/core/types';
import type { UiFrame, UiScreen } from '@/core/ui';
import { DEFAULT_BINDINGS, kernelOf } from '@/kernel';
import { SCREENS, type TitleCtx } from '../ctx';
import { REBINDABLE, findConflicts, keyName, withKey, isKeyCode } from '../keys';
import { canFullscreen, isFullscreen, isIos, isStandalone, setFullscreen } from '../platform';
import { sessionActive } from '../session';
import { R, colour, stepRow } from '../ui-kit';

const TABS = ['Sound', 'Display', 'Controls', 'Touch', 'About'];
const BUSES = [
  { key: 'audio.master', bus: 'master', label: 'Master', test: 'ui.coin' },
  { key: 'audio.music', bus: 'music', label: 'Music', test: 'ui.toast' },
  { key: 'audio.sfx', bus: 'sfx', label: 'Sounds', test: 'ui.confirm' }, // same word as the in-game book ("Effects" there = particles)
  { key: 'audio.ambience', bus: 'ambience', label: 'Ambience', test: 'ui.page' },
] as const;
const SCALES: readonly Json[] = ['auto', 2, 3, 4, 5, 6];
const QUALITY = ['auto', 'low', 'high'] as const;

/** Default bindings that intentionally share a key (Esc = cancel + pause...). */
const ALLOWED = new Set<string>(['cancel+pause']);

let applying = false;
export function applySettings(game: Game): void {
  // Re-entrancy guard (qa-ui blocker F-01): `audio.volume()` writes the setting back, which emits settings:change, which
  // called this again for every bus -> unbounded recursion that froze the page on any volume change.
  if (applying) return;
  applying = true;
  try { applyNow(game); } finally { applying = false; }
}

function applyNow(game: Game): void {
  const g = (k: string, d: Json): Json => { try { return game.settings.get(k, d); } catch { return d; } };
  try {
    for (const b of BUSES) {
      const v = Number(g(b.key, 1));
      if (!Number.isFinite(v)) continue;
      const want = Math.max(0, Math.min(1, v));
      const cur = game.audio?.volume(b.bus);
      if (cur === undefined || Math.abs(cur - want) > 1e-4) game.audio?.volume(b.bus, want);
    }
  } catch { /* no audio */ }
  const r = game.renderer;
  if (r && !game.debug.params.quality) {
    const q = String(g('gfx.quality', 'auto'));
    if (q === 'low') r.setQuality({ auto: false, bloom: false, clouds: false, fog: false, shadows: false, water: true });
    else if (q === 'high') r.setQuality({ auto: false, bloom: true, clouds: true, fog: true, shadows: true, water: true });
    else r.setQuality({ auto: true });
  }
  if (r) {
    const sc = g('ui.scale', 'auto');
    try { r.setScale('auto', typeof sc === 'number' && sc >= 1 ? sc : 'auto'); } catch { /* bad scale */ }
  }
}

export function settingsScreen(ctx: TitleCtx): UiScreen {
  const game = ctx.game;
  let tab = 0;
  let capture: InputAction | null = null;
  let note: string | null = null;
  let scrollH = 300;
  const get = <T extends Json>(k: string, d: T): T => { try { return game.settings.get<T>(k, d); } catch { return d; } };
  const set = (k: string, v: Json): void => { try { game.settings.set(k, v); } catch { /* */ } };

  // Capture the next physical key for rebinding (wraps the kernel's raw key feed once).
  const inp = kernelOf(game)?.input as unknown as { keyDown(code: string, key?: string, rep?: boolean): void } | undefined;
  if (inp) {
    const orig = inp.keyDown.bind(inp);
    inp.keyDown = (code, key, rep) => {
      if (capture && !rep) {
        const a = capture;
        capture = null;
        if (code !== 'Escape') {
          const cur = game.input.bindings()[a];
          game.input.rebind(a, withKey(cur, code));
          const clash = findConflicts(game.input.bindings(), REBINDABLE.map((r) => r.action), ALLOWED).get(code);
          note = clash ? `${keyName(code)} is also ${clash.filter((x) => x !== a).map(label).join(', ')} — change one of them.` : `${label(a)}: ${keyName(code)}`;
          ctx.sfx(clash ? 'ui.error' : 'ui.confirm', 0.6);
        } else note = 'Cancelled.';
        return;
      }
      orig(code, key, rep);
    };
  }

  const close = () => {
    capture = null;
    if (sessionActive(game)) game.ui.close(SCREENS.settings); else ctx.go(SCREENS.main);
  };

  return {
    id: SCREENS.settings, modal: true, dim: true, pause: true,
    onOpen(args) { const a = args as { tab?: number } | undefined; if (a?.tab !== undefined) tab = a.tab; note = null; capture = null; },
    onBack() { if (capture) { capture = null; return true; } close(); return true; },
    draw(f: UiFrame) {
      const s = f.safe;
      const W = Math.min(s.w - 8, 392), H = Math.min(s.h - 6, 210);
      const box = R(s.x + (s.w - W) / 2, s.y + (s.h - H) / 2, W, H);
      f.panel(box, 'panel');
      f.text('{b}Settings{/b}', box.x + 10, box.y + 8, { font: 'title', color: 'ink.0' });
      const nt = f.tabs('s.tabs', R(box.x + 92, box.y + 6, box.w - 100, 16), TABS, tab);
      if (nt !== tab) { tab = nt; capture = null; note = null; }
      const area = R(box.x + 8, box.y + 24, box.w - 16, box.h - 24 - (f.touch ? 30 : 26));
      f.panel(area, 'paper');
      const inner = R(area.x + 8, area.y + 6, area.w - 16, area.h - 12);
      if (tab === 0) sound(f, inner);
      else if (tab === 1) display(f, inner);
      else if (tab === 2) controls(f, inner);
      else if (tab === 3) touch(f, inner);
      else about(f, inner);
      const bh = f.touch ? 20 : 16, by = box.y + box.h - bh - 6;
      if (f.button('s.done', R(box.x + box.w - 8 - 70, by, 70, bh), 'Done', { icon: 'ui.icon.check' })) close();
      if (note) f.text(note, box.x + 10, by + Math.floor(bh / 2) - 4, { color: note.includes('also') ? 'vermilion.2' : 'ink.1', wrap: box.w - 100 });
    },
  };

  function rowH(f: UiFrame): number { return f.touch ? 20 : 16; }

  function sound(f: UiFrame, r: Rect): void {
    const h = rowH(f);
    BUSES.forEach((b, i) => {
      const y = r.y + i * (h + 8);
      f.text(b.label, r.x, y + Math.floor(h / 2) - 4, { color: 'ink.0' });
      const v = Number(get<number>(b.key, 1));
      const nv = f.slider(`s.${b.bus}`, R(r.x + 64, y, r.w - 64 - 100, h), Number.isFinite(v) ? v : 1, 0, 1, 0.05);
      if (Math.abs(nv - v) > 0.001) { set(b.key, Math.round(nv * 100) / 100); try { game.audio?.volume(b.bus, nv); } catch { /* */ } }
      f.text(`${Math.round(nv * 100)}%`, r.x + r.w - 64, y + Math.floor(h / 2) - 4, { color: 'ink.1', align: 'right' });
      if (f.button(`s.t.${b.bus}`, R(r.x + r.w - 56, y, 56, h), 'Test', { icon: 'ui.icon.chat', tip: `Play a ${b.label.toLowerCase()} blip` })) {
        try { game.audio?.unlock(); game.audio?.sfx(b.test, { local: true }); } catch { /* */ }
      }
    });
    f.text('Sound starts after your first tap or key press (browsers require it).', r.x, r.y + 4 * (h + 8) + 4, { font: 'small', color: 'ink.1', wrap: r.w });
  }

  function display(f: UiFrame, r: Rect): void {
    const h = rowH(f);
    let y = r.y;
    const q = String(get<string>('gfx.quality', 'auto'));
    const qd = stepRow(f, 's.q', R(r.x, y, r.w, h), 'Graphics', q === 'auto' ? 'Auto (adapts to your device)' : q === 'low' ? 'Low (fast)' : 'High (bloom, fog, shadows)', { labelW: 84 });
    if (qd) { const i = QUALITY.indexOf(q as (typeof QUALITY)[number]); set('gfx.quality', QUALITY[(i + qd + QUALITY.length) % QUALITY.length]); }
    y += h + 6;
    const sc = get<Json>('ui.scale', 'auto');
    const sd = stepRow(f, 's.ui', R(r.x, y, r.w, h), 'Interface size', sc === 'auto' ? 'Auto' : `${sc}×`, { labelW: 84 });
    if (sd) { const i = Math.max(0, SCALES.indexOf(sc)); set('ui.scale', SCALES[(i + sd + SCALES.length) % SCALES.length]); }
    y += h + 6;
    const rm = f.checkbox('s.rm', R(r.x, y, r.w / 2 - 4, h), 'Reduce motion', !!get('reduceMotion', false));
    if (rm !== !!get('reduceMotion', false)) set('reduceMotion', rm);
    const fs = isFullscreen();
    if (canFullscreen()) {
      const nf = f.checkbox('s.fs', R(r.x + r.w / 2, y, r.w / 2, h), 'Fullscreen', fs);
      if (nf !== fs) void setFullscreen(nf);
    }
    y += h + 6;
    if (!isStandalone() && (f.touch || isIos() || !canFullscreen())) {
      f.text(isIos() ? 'Tip: tap Share, then “Add to Home Screen” to play full-screen like an app.' : 'Tip: use your browser menu’s “Install app” / “Add to Home screen” to play full-screen.', r.x, y, { font: 'small', color: 'ink.1', wrap: r.w });
      y += 18;
    }
    stepRow(f, 's.lang', R(r.x, y, r.w, h), 'Language', 'English', { labelW: 84 });
    f.text('More languages may come later.', r.x + 84, y + h + 3, { font: 'small', color: 'ink.1' });
  }

  function controls(f: UiFrame, r: Rect): void {
    const binds = game.input.bindings();
    const conflicts = findConflicts(binds, REBINDABLE.map((x) => x.action), ALLOWED);
    const bad = new Set<string>();
    for (const l of conflicts.values()) for (const a of l) bad.add(a);
    const h = f.touch ? 20 : 15;
    const listR = R(r.x, r.y, r.w, r.h - h - 4);
    const off = f.scrollBegin('s.keys', listR, scrollH);
    const colW = Math.floor((r.w - 12) / 2);
    REBINDABLE.forEach((b, i) => {
      const x = r.x + (i % 2) * (colW + 8), y = r.y + off + Math.floor(i / 2) * (h + 3);
      const keys = (binds[b.action].filter(isKeyCode).length ? binds[b.action].filter(isKeyCode) : binds[b.action].filter((c) => /^(Mouse|Wheel)/.test(c))).map(keyName).join(' / ') || '—';
      f.text(b.label, x, y + Math.floor(h / 2) - 4, { color: bad.has(b.action) ? 'vermilion.2' : 'ink.0' });
      const lab = capture === b.action ? 'press a key…' : keys;
      if (f.button(`s.k.${b.action}`, R(x + colW - 70, y, 70, h), lab, { tip: `Change ${b.label}` })) { capture = b.action; note = `Press a key for ${b.label} (Esc cancels).`; }
    });
    scrollH = Math.ceil(REBINDABLE.length / 2) * (h + 3);
    f.scrollEnd();
    const by = r.y + r.h - h;
    if (f.button('s.k.reset', R(r.x, by, 110, h), 'Reset to defaults')) {
      for (const b of REBINDABLE) game.input.rebind(b.action, [...DEFAULT_BINDINGS[b.action]]);
      note = 'Keys reset.';
    }
    f.text(conflicts.size ? `${conflicts.size} key${conflicts.size > 1 ? 's are' : ' is'} used twice` : 'Gamepads use the standard layout.', r.x + 118, by + Math.floor(h / 2) - 4, { font: 'small', color: conflicts.size ? 'vermilion.2' : 'ink.1' });
  }

  function touch(f: UiFrame, r: Rect): void {
    const h = rowH(f);
    let y = r.y;
    const tm = f.checkbox('s.tap', R(r.x, y, r.w, h), 'Tap far ground to walk there', !!get('touch.tapToMove', true));
    if (tm !== !!get('touch.tapToMove', true)) set('touch.tapToMove', tm);
    y += h + 8;
    const side = String(get<string>('touch.stickSide', 'left'));
    const d = stepRow(f, 's.stick', R(r.x, y, r.w, h), 'Stick side', side === 'right' ? 'Right thumb' : 'Left thumb', { labelW: 84 });
    if (d) set('touch.stickSide', side === 'right' ? 'left' : 'right');
    y += h + 10;
    f.text('Tap a tile in reach to use your tool there. Tap a person or thing to talk or pick it up. Long-press for details. Pinch to zoom.', r.x, y, { color: 'ink.1', wrap: r.w });
  }

  function about(f: UiFrame, r: Rect): void {
    const off = f.scrollBegin('s.about', r, 260);
    const lines = [
      '{b}Lantern & Loam{/b}',
      'Made by a team of AI agents orchestrated by Claude.',
      '',
      '{c:vermilion.1}With thanks to{/c}',
      'The Kettlewick Tea Guild, for the first flush.',
      'Posy, who knows everything nobody wrote down.',
      'The stone toad by the farmhouse door, for keeping a secret.',
      'Every keeper who ever climbed to Cloudgate at dusk.',
      'The Wardens, who are not angry. Only waiting.',
      'And you, for leaving the ninth furrow.',
      '',
      'Art, music and sound are generated from code. All places and people are invented.',
    ];
    let y = r.y + off;
    for (const l of lines) { const m = f.text(l, r.x, y, { color: 'ink.0', wrap: r.w - 8 }); y += Math.max(10, m.h) + 1; }
    f.scrollEnd();
    f.draw.rect(r.x, r.y + r.h - 1, r.w, 1, colour(f, 'paper.1'));
  }
}

function label(a: string): string { return REBINDABLE.find((r) => r.action === a)?.label ?? a; }
