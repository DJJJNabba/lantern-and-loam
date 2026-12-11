/** F3 overlay: fps, frame ms, renderer stats, map, player tile + terrain, thing under the pointer, clock, net, errors. */
import type { Game } from '@/core/game';
import type { IMap } from '@/core/world';
import { el, panelStyle, short, isolate } from './dom';

interface ErrorRow { path: string; message: string; count?: number; kind?: string }

export class Overlay {
  readonly box: HTMLDivElement;
  private visible = false;
  private times: number[] = [];
  private acc = 0;

  constructor(private readonly game: Game) {
    this.box = el('div', { ...panelStyle, left: '8px', top: '8px', maxWidth: 'min(560px, calc(100vw - 16px))', maxHeight: 'calc(100vh - 16px)', overflow: 'hidden', display: 'none', pointerEvents: 'none', whiteSpace: 'pre-wrap' });
    this.box.setAttribute('data-devtools', 'overlay');
    isolate(this.box);
    document.body.appendChild(this.box);
  }

  get shown(): boolean { return this.visible; }
  toggle(on = !this.visible): void { this.visible = on; this.box.style.display = on ? 'block' : 'none'; if (on) this.render(); }

  /** Smoothed frame interval in ms (own measurement; renderer.stats.frameMs preferred when present). */
  get frameMs(): number { return this.times.length ? this.times.reduce((a, b) => a + b, 0) / this.times.length : 0; }

  update(dt: number): void {
    this.times.push(dt * 1000); if (this.times.length > 60) this.times.shift();
    if (!this.visible) return;
    this.acc += dt;
    if (this.acc < 0.25) return;
    this.acc = 0;
    this.render();
  }

  private render(): void {
    const g = this.game as Partial<Game>;
    const L: string[] = [];
    const safe = (f: () => string | undefined) => { try { const s = f(); if (s) L.push(s); } catch (e) { L.push(`(${(e as Error).message})`); } };
    safe(() => {
      const st = g.renderer?.stats;
      const ms = st?.frameMs || this.frameMs;
      return `${(1000 / Math.max(1, ms)).toFixed(0).padStart(3)} fps  ${ms.toFixed(1)} ms` + (st ? `  cpu ${st.cpuMs?.toFixed(1) ?? '?'} ms  draws ${st.drawCalls}  sprites ${st.sprites}  lights ${st.lights}` : '  (no renderer)');
    });
    safe(() => `${g.clock?.format()}  ${g.clock?.season} ${g.clock?.day} y${g.clock?.year}  ${g.clock?.weather} → ${g.clock?.tomorrow}${g.clock?.paused ? '  [paused]' : ''}`);
    safe(() => { const n = g.net; return n ? `net ${n.mode}${n.peers.length ? `  peers ${n.peers.map((p) => `${p.name}(${p.ping}ms)`).join(' ')}` : ''}  local ${n.localId}` : undefined; });
    let map: IMap | undefined;
    safe(() => { map = g.world?.current; return map ? `map ${map.id}  ${map.width}×${map.height}  objects ${map.objectsIn({ x: 0, y: 0, w: map.width, h: map.height }).length}  entities ${map.entities.length}` : 'no world'; });
    safe(() => {
      const p = g.player; if (!p?.entity) return 'no player';
      const e = p.entity; const tx = Math.floor(e.x / 16); const ty = Math.floor(e.y / 16);
      const t = map?.terrainAt(tx, ty);
      return `player ${e.x.toFixed(0)},${e.y.toFixed(0)}  tile ${tx},${ty}  ${t ?? ''}  facing ${e.facing}  target ${p.target ? `${p.target.tx},${p.target.ty}` : '-'}`;
    });
    safe(() => {
      if (!map) return undefined;
      const ptr = g.input?.pointer;
      const usePtr = !!ptr?.present;
      const tx = usePtr ? Math.floor(ptr!.world.x / 16) : g.player?.target?.tx;
      const ty = usePtr ? Math.floor(ptr!.world.y / 16) : g.player?.target?.ty;
      if (tx === undefined || ty === undefined || !map.inBounds(tx, ty)) return undefined;
      const lines = [`${usePtr ? 'pointer' : 'target'} tile ${tx},${ty}  ${map.terrainAt(tx, ty)}${map.isFree(tx, ty) ? '' : '  [blocked]'}`];
      const o = map.objectAt(tx, ty);
      if (o) lines.push(`  obj #${o.uid} ${o.type} @${o.tx},${o.ty}  ${short(o.state, 300)}`);
      const zs = map.zonesAt(tx, ty); if (zs.length) lines.push(`  zones ${zs.map((z) => z.id).join(', ')}`);
      const near = g.world?.entitiesNear(map.id, tx * 16 + 8, ty * 16 + 12, 14) ?? [];
      for (const en of near.slice(0, 2)) lines.push(`  ent #${en.id} ${en.kind} ${en.sprite}:${en.anim}  ${short(en.data, 300)}`);
      for (const layer of ['soil']) { const v = map.getTile(layer, tx, ty); if (v !== undefined) lines.push(`  tile.${layer} ${short(v, 200)}`); }
      return lines.join('\n');
    });
    safe(() => {
      const errs = ((window as unknown as { __errors?: ErrorRow[] }).__errors ?? []);
      if (!errs.length) return undefined;
      return `errors (${errs.length}):\n` + errs.slice(-6).map((e) => `  ${e.kind ?? ''} ${e.path}: ${e.message}${(e.count ?? 1) > 1 ? ` ×${e.count}` : ''}`).join('\n');
    });
    this.box.textContent = L.join('\n');
  }

  destroy(): void { this.box.remove(); }
}
