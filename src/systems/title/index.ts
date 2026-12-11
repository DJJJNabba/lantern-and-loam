/**
 * System `title`: the title screen and everything around starting / joining / leaving a session.
 *  - drives session start at boot when no debug params are present (the kernel hands over to a system with id 'title')
 *  - the living diorama (diorama.ts) drawn with the real renderer while no session runs
 *  - screens: main menu, character creator, grandmother's letter, load, play together, settings
 *  - in-game: co-op page (menu tab + screen), emotes + quick chat, player look sync (coop.ts)
 * See README.md.
 */
import { defineSystem, type Game } from '@/core/game';
import type { AtmosphereState, CameraState } from '@/core/render';
import { kernelOf } from '@/kernel';
import { SCREENS, TitleCtx } from './ctx';
import { PHASES } from './cycle';
import { Diorama } from './diorama';
import { installCoop, type CoopApi } from './coop';
import { installFarewell, type Farewell, type Notice } from './farewell';
import { installOpening } from './opening';
import { mainScreen, runContinue } from './screens/main';
import { createScreen } from './screens/create';
import { letterScreen } from './screens/letter';
import { loadScreen } from './screens/load';
import { togetherScreen } from './screens/together';
import { settingsScreen, applySettings } from './screens/settings';
import { sessionActive, sessionOf } from './session';
import { setColourResolver } from './ui-kit';

export interface TitleApi extends CoopApi {
  /** True while the title (diorama + menus) is showing. */
  readonly showing: boolean;
  /** Open the title menu (only when no session runs). */
  show(): void;
  /** Open a title screen by key; 'settings' also works in-game (e.g. from a pause menu). */
  open(screen: keyof typeof SCREENS, args?: unknown): void;
  /** The diorama (time-of-day controls for screenshots/tests). */
  readonly diorama: Diorama;
  /** Persistent message after a co-op room ended under this guest (null when none); `farewell.cancel()` dismisses. */
  readonly notice: Notice | null;
  /** Rejoin / dismiss controls for that notice, and the in-game reconnect line. */
  readonly farewell: Farewell;
}

declare module '@/core/game' {
  interface SystemApis { title: TitleApi }
}

interface LoopSources { cameraSource: (() => CameraState) | null; atmosphereSource: (() => AtmosphereState) | null }
interface Runtime { update(dt: number): void; draw(): void }
const runtimes = new WeakMap<object, Runtime>();

export default defineSystem<TitleApi>({
  id: 'title',
  deps: ['players', 'menu'],
  init(game) {
    const k = kernelOf(game);
    const dio = new Diorama(game);
    const ctx = new TitleCtx(game, dio);
    const params = game.debug.params;
    if (params.titletime) {
      const p = PHASES[params.titletime] ?? Number(params.titletime);
      if (Number.isFinite(p)) { dio.phase0 = p; dio.frozen = params.titlefreeze === '1'; }
    }
    // The kernel skips the title when a debug/session param is present: stay out of the way until a session ends.
    let armed = !(k?.debug.hasSessionParams ?? false);
    // Invite link: the first title shown is Play Together > Join with the code filled in (consumed once).
    let invite: string | null = k?.debug.isInvite ? params.room ?? null : null;
    let showing = false;
    let hudHidden = false;
    let musicOn = false;

    // Route camera + atmosphere to the diorama while the title shows; otherwise defer to whoever set them before us.
    if (k) {
      const src = k.loop as unknown as LoopSources;
      const prevCam = src.cameraSource, prevAtmo = src.atmosphereSource;
      k.setCameraSource(() => (showing ? dio.camera() : prevCam ? prevCam() : { x: game.camera?.x ?? 0, y: game.camera?.y ?? 0 }));
      k.setAtmosphereSource(() => (showing ? dio.atmosphere() : prevAtmo ? prevAtmo() : dio.atmosphere()));
    }

    const coop = installCoop(game, ctx);
    const farewell = installFarewell(game, ctx);
    const opening = installOpening(game, ctx);
    const startLoaded = (slot: string) => runContinue(ctx, slot).catch(() => { /* banner shown */ });
    const ui = game.ui as Game['ui'] | undefined;
    if (ui) {
      setColourResolver((n) => ui.color(n));
      ui.register(mainScreen(ctx, startLoaded, farewell));
      ui.register(createScreen(ctx));
      ui.register(letterScreen(ctx, coop, opening));
      ui.register(loadScreen(ctx, startLoaded));
      ui.register(togetherScreen(ctx, coop, opening));
      ui.register(settingsScreen(ctx));
    }
    applySettings(game);
    game.events.on('settings:change', (e) => { if (/^(audio\.|gfx\.|ui\.scale)/.test(e.key)) applySettings(game); });

    const session = sessionOf(game);
    const anyTitleScreen = () => !!ui && Object.values(SCREENS).some((id) => ui.isOpen(id) && id !== SCREENS.settings);
    game.events.on('session:start', () => {
      ctx.busy = null;
      if (ui) for (const id of Object.values(SCREENS)) if (id !== SCREENS.letter && ui.isOpen(id)) ui.close(id);
    });
    game.events.on('session:state', (e) => {
      if (e.state === 'title' && e.previous === 'ending') {
        armed = true; ctx.busy = null; dio.t = 0; void ctx.refreshSaves();
        // a session quit mid-night (summary up, the clock's fade-out still black) must not leave the title black
        try { void game.fx?.fade('clear', 0.4); } catch { /* no fx */ }
      }
    });

    const api: TitleApi = {
      ...coop,
      get showing() { return showing; },
      get diorama() { return dio; },
      get notice() { return ctx.notice; },
      farewell,
      show() { if (!sessionActive(game) && ui && !anyTitleScreen()) void ui.open(SCREENS.main); },
      open(screen, args) {
        if (!ui) return;
        if (sessionActive(game)) { if (screen === 'settings') void ui.open(SCREENS.settings, args); return; }
        ctx.go(SCREENS[screen], args);
      },
    };
    if (import.meta.env?.DEV) (globalThis as { __title?: unknown }).__title = { api, ctx, dio, game, screens: SCREENS };

    runtimes.set(game, {
      update(dt) {
        const st = session?.state;
        const active = armed && (st ? st === 'title' || st === 'starting' : !sessionActive(game));
        showing = active;
        if (active) {
          if (ui && invite !== null && st === 'title' && !anyTitleScreen()) {
            ctx.go(SCREENS.together, { tab: 1, code: invite });
            invite = null;
            clearInviteFromUrl();
          }
          if (ui && st !== 'starting' && !anyTitleScreen() && !ui.isOpen(SCREENS.settings)) void ui.open(SCREENS.main);
          if (ui && ui.hud.visible) { ui.hud.visible = false; hudHidden = true; }
          if (!musicOn) { try { game.audio?.music('title', { fade: 1.5 }); } catch { /* no audio */ } musicOn = true; }
          dio.update(dt);
        } else {
          if (hudHidden && ui) { ui.hud.visible = params.hud !== '0'; hudHidden = false; }
          musicOn = false;
          (coop as unknown as { tick(dt: number): void }).tick(dt);
          opening.tick();
        }
      },
      draw() { if (showing) dio.draw(); },
    });
    return api;
  },
  update(dt, game) { runtimes.get(game)?.update(dt); },
  draw(game) { runtimes.get(game)?.draw(); },
});

/** Remove `net` / `room` from the address bar once an invite was used, so a reload or a later quit does not reuse it. */
function clearInviteFromUrl(): void {
  try {
    const u = new URL(location.href);
    u.searchParams.delete('net'); u.searchParams.delete('room');
    history.replaceState(history.state, '', `${u.pathname}${u.search}${u.hash}`);
  } catch { /* no history API (tests) */ }
}
