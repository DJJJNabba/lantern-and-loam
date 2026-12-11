/**
 * Built-in tab 'settings': volumes, reduce motion, graphics/effects quality, text speed, touch options, autosave,
 * keyboard rebinding (letters/digits/space via typed text; reset to defaults) and "Save & quit to title".
 * Other systems may add rows with `menu.addSettings(fn)`.
 */
import type { MenuTab } from '@/core/apis';
import type { InputAction } from '@/core/services';
import type { Json, Rect } from '@/core/types';
import type { UiFrame } from '@/core/ui';
import { kernelOf } from '@/kernel';
import type { MenuCtx } from './ctx';
import { captionFont } from './item-grid';

/** Extra settings rows: draw from (x, y) within width w, return the height used. */
export type SettingsRows = (f: UiFrame, x: number, y: number, w: number) => number;

const REBINDABLE: { action: InputAction; label: string }[] = [
  { action: 'up', label: 'Walk up' }, { action: 'down', label: 'Walk down' }, { action: 'left', label: 'Walk left' },
  { action: 'right', label: 'Walk right' }, { action: 'use', label: 'Use tool' }, { action: 'interact', label: 'Interact' },
  { action: 'menu', label: 'Menu' }, { action: 'journal', label: 'Journal' }, { action: 'map', label: 'Map' },
  { action: 'chat', label: 'Chat' }, { action: 'emote', label: 'Emote' },
];

const CODE_LABEL: Record<string, string> = {
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Space: 'Space',
  Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', BracketLeft: '[', BracketRight: ']', Backquote: '`', WheelUp: 'Wheel↑', WheelDown: 'Wheel↓',
};
export function keyLabel(code: string): string {
  if (CODE_LABEL[code]) return CODE_LABEL[code];
  const m = /^(?:Key|Digit)(.)$/.exec(code);
  if (m) return m[1];
  return code;
}
/** Typed character -> KeyboardEvent.code for rebinding (letters, digits, space). */
export function codeForChar(ch: string): string | null {
  if (/^[a-z]$/i.test(ch)) return `Key${ch.toUpperCase()}`;
  if (/^[0-9]$/.test(ch)) return `Digit${ch}`;
  if (ch === ' ') return 'Space';
  return null;
}

export function settingsTab(c: MenuCtx, extras: SettingsRows[]): MenuTab {
  const game = c.game;
  let rebinding: InputAction | null = null;
  let busy = false;
  let contentH = 400;
  const get = <T extends Json>(k: string, d: T): T => { try { return game.settings.get<T>(k, d); } catch { return d; } };
  const set = (k: string, v: Json): void => { try { game.settings.set(k, v); } catch { /* ignore */ } };

  function heading(f: UiFrame, label: string, x: number, y: number, w: number): number {
    f.text(`{b}${label}{/b}`, x, y + 2, { color: 'vermilion.1' });
    f.draw.rect(x, y + 13, w, 1, c.color('paper.1', 0.8));
    return 17;
  }

  function slider(f: UiFrame, id: string, label: string, x: number, y: number, w: number, key: string, bus?: 'master' | 'music' | 'sfx' | 'ambience'): number {
    const h = f.touch ? 18 : 14;
    const lw = 70;
    f.text(label, x, y + Math.floor(h / 2) - 4, { color: 'ink.0' });
    const v = Number(get<number>(key, 1)) || 0;
    const nv = f.slider(id, { x: x + lw, y, w: w - lw - 34, h }, v, 0, 1, 0.05);
    f.text(`${Math.round(nv * 100)}%`, x + w - 2, y + Math.floor(h / 2) - 4, { color: 'ink.1', align: 'right' });
    if (Math.abs(nv - v) > 0.001) {
      set(key, Math.round(nv * 100) / 100);
      if (bus) { try { game.audio?.volume(bus, nv); } catch { /* audio optional */ } }
      if (bus === 'sfx' || bus === 'master') c.sfx('ui.click', { volume: 0.4, throttle: 90 });
    }
    return h + 4;
  }

  function check(f: UiFrame, id: string, label: string, x: number, y: number, w: number, key: string, def: boolean, note?: string): number {
    const h = f.touch ? 18 : 14;
    const v = !!get<boolean>(key, def);
    const nv = f.checkbox(id, { x, y, w: Math.min(w, f.measure(label).w + 22), h }, label, v);
    if (nv !== v) set(key, nv);
    if (note) { const cf = captionFont(game, f); f.text(`{c:ink.1}${note}{/c}`, x + Math.min(w, f.measure(label).w + 26), y + Math.floor(h / 2) - (cf === 'body' ? 4 : 3), { font: cf }); }
    return h + 3;
  }

  function choice(f: UiFrame, id: string, label: string, x: number, y: number, w: number, key: string, options: [string, string][], def: string): number {
    const h = f.touch ? 20 : 16;
    const lw = 70;
    f.text(label, x, y + Math.floor(h / 2) - 4, { color: 'ink.0' });
    const cur = String(get<string>(key, def));
    const bw = Math.floor((w - lw - (options.length - 1) * 3) / options.length);
    options.forEach(([val, name], i) => {
      const on = cur === val;
      if (f.button(`${id}.${val}`, { x: x + lw + i * (bw + 3), y, w: bw, h }, name, { style: on ? 'button' : 'button.secondary', icon: on ? 'ui.icon.check' : undefined }) && !on) set(key, val);
    });
    return h + 4;
  }

  function controls(f: UiFrame, x: number, y: number, w: number): number {
    let used = 0;
    if (f.touch) {
      const cf = captionFont(game, f);
      const t = '{c:ink.1}Keyboard controls can be changed when a keyboard is connected.{/c}';
      f.text(t, x, y, { wrap: w, font: cf });
      return f.measure(t, { font: cf, wrap: w }).h + 4;
    }
    if (rebinding) {
      const typed = game.input.text();
      for (const ch of typed) {
        const code = codeForChar(ch);
        if (!code) continue;
        try { game.input.rebind(rebinding, [code, ...game.input.bindings()[rebinding].filter((k) => !/^(Key|Digit)|^Space$/.test(k))]); } catch { /* ignore */ }
        c.sfx('ui.confirm', { volume: 0.5 });
        rebinding = null;
        break;
      }
    }
    const binds = (() => { try { return game.input.bindings(); } catch { return null; } })();
    const rowH = 16;
    const col = Math.floor((w - 6) / 2);
    REBINDABLE.forEach((r, i) => {
      const cx = x + (i % 2) * (col + 6), cy = y + Math.floor(i / 2) * rowH;
      const keys = (binds?.[r.action] ?? []).filter((k) => !k.startsWith('Pad') && !k.startsWith('Stick')).slice(0, 2).map(keyLabel).join(' / ');
      f.text(r.label, cx, cy + 4, { color: 'ink.0' });
      const on = rebinding === r.action;
      const lab = on ? 'Type a key…' : keys || '—';
      if (f.button(`bind.${r.action}`, { x: cx + col - 62, y: cy, w: 62, h: 14 }, lab, { style: 'button', tip: on ? 'Type a letter or digit (Esc cancels)' : `Change the key for ${r.label.toLowerCase()}` })) {
        rebinding = on ? null : r.action;
      }
    });
    used += Math.ceil(REBINDABLE.length / 2) * rowH + 2;
    const reset = (game.input as { resetBindings?(): void }).resetBindings;
    if (f.button('bind.reset', { x, y: y + used, w: 96, h: 16 }, 'Reset keys', { disabled: !reset, tip: 'Restore the default keyboard and pad bindings' }) && reset) {
      reset.call(game.input); c.sfx('ui.confirm', { volume: 0.5 });
    }
    // Any key (arrows, Shift, F-keys...) + conflict checks live on the full Controls page of the title system, which
    // captures raw keys (the kernel has no public capture yet - see the integration report).
    if (game.systems.has('title')) {
      if (f.button('bind.all', { x: x + 102, y: y + used, w: 110, h: 16 }, 'All keys…', { tip: 'Every action, any key, with conflict checks' })) {
        try { game.systems.get('title').open('settings', { tab: 2 }); } catch { /* optional */ }
      }
    }
    return used + 20;
  }

  async function saveAndQuit(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      const guest = game.net.mode === 'guest';
      const ok = await game.ui.ask(guest ? 'Leave this farm and return to the title screen?' : 'Save the farm and return to the title screen?', [guest ? 'Leave' : 'Save & quit', 'Stay']);
      if (ok !== 0) return;
      if (!guest && game.save.currentSlot) { await game.save.save(game.save.currentSlot); game.ui.toast('Saved.', { icon: 'ui.icon.save', kind: 'good' }); }
      if (guest) { try { game.net.leave(); } catch { /* ignore */ } }
      const session = (kernelOf(game) as unknown as { session?: { quitToTitle?(): unknown } } | undefined)?.session;
      if (session?.quitToTitle) { game.ui.close('menu'); await session.quitToTitle(); }
      else if (!game.save.currentSlot && !guest) game.ui.toast('This is a practice session — nothing to save.', { kind: 'info' });
      else game.ui.toast('The title screen is not available yet.', { kind: 'info' });
    } catch (e) {
      game.ui.toast(`Could not save: ${e instanceof Error ? e.message : String(e)}`, { kind: 'bad' });
    } finally { busy = false; }
  }

  return {
    id: 'settings', title: 'Settings', icon: 'ui.icon.settings', order: 1000,
    onOpen() { rebinding = null; },
    draw(f, area: Rect) {
      const w = area.w - 8;
      const x = area.x;
      const bottomH = f.touch ? 22 : 20;
      const listH = area.h - bottomH - 4;
      const off = f.scrollBegin('list', { x, y: area.y, w: area.w, h: listH }, contentH);
      let y = area.y + off;
      const half = Math.floor((w - 10) / 2);
      y += heading(f, 'Sound', x, y, w);
      y += slider(f, 'vol.master', 'Master', x, y, w, 'audio.master', 'master');
      y += slider(f, 'vol.music', 'Music', x, y, w, 'audio.music', 'music');
      y += slider(f, 'vol.sfx', 'Sounds', x, y, w, 'audio.sfx', 'sfx');
      y += slider(f, 'vol.amb', 'Ambience', x, y, w, 'audio.ambience', 'ambience');
      y += 4;
      y += heading(f, 'Display', x, y, w);
      y += choice(f, 'gfx', 'Graphics', x, y, w, 'gfx.quality', [['auto', 'Auto'], ['low', 'Low'], ['high', 'High']], 'auto');
      y += choice(f, 'fxq', 'Effects', x, y, w, 'fx.quality', [['low', 'Few'], ['high', 'Lots']], 'high');
      const a = check(f, 'motion', 'Reduce motion', x, y, half, 'reduceMotion', false, 'no shake or flashes');
      y += a;
      const tsH = f.touch ? 18 : 14;
      f.text('Text speed', x, y + Math.floor(tsH / 2) - 4, { color: 'ink.0' });
      const ts = Number(get<number>('ui.textSpeed', 48)) || 48;
      const nts = f.slider('textspeed', { x: x + 70, y, w: w - 104, h: tsH }, ts, 16, 120, 4);
      f.text(nts >= 120 ? 'Fast' : nts <= 20 ? 'Slow' : `${Math.round(nts)}`, x + w - 2, y + Math.floor(tsH / 2) - 4, { color: 'ink.1', align: 'right' });
      if (nts !== ts) set('ui.textSpeed', nts);
      y += tsH + 6;
      y += heading(f, 'Touch & play', x, y, w);
      y += check(f, 'tapmove', 'Tap far ground to walk there', x, y, w, 'touch.tapToMove', true);
      y += choice(f, 'stick', 'Stick side', x, y, w, 'touch.stickSide', [['left', 'Left'], ['right', 'Right']], 'left');
      y += check(f, 'autosave', 'Save every morning', x, y, w, 'autosave', true);
      for (const fn of extras) { try { y += fn(f, x, y, w); } catch (e) { game.debug?.log('menu', 'settings row failed', e); } }
      y += 4;
      y += heading(f, 'Controls', x, y, w);
      y += controls(f, x, y, w);
      f.scrollEnd();
      contentH = y - (area.y + off) + 4; // measured this frame, used next frame
      // pinned footer
      const by = area.y + area.h - bottomH;
      const guest = game.net.mode === 'guest';
      if (f.button('quit', { x: area.x + area.w - 150, y: by, w: 150, h: bottomH }, guest ? 'Leave farm' : 'Save & quit to title', { icon: 'ui.icon.save', disabled: busy })) void saveAndQuit();
      const cf = captionFont(game, f);
      f.text(`{c:ink.1}${game.net.mode === 'solo' ? 'Time stops while this book is open.' : 'Time keeps flowing in co-op.'}{/c}`, area.x, by + Math.floor(bottomH / 2) - (cf === 'body' ? 4 : 3), { font: cf, wrap: area.w - 160 });
    },
  };
}
