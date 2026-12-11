/**
 * Per-pass GPU timing (debug / perf probes): EXT_disjoint_timer_query_webgl2 TIME_ELAPSED queries around each pass,
 * read back a few frames later, smoothed (EMA) into `ms` by label. Off unless `enabled`; without the extension it
 * stays empty. Queries are pooled; at most one is active at a time (TIME_ELAPSED queries cannot nest).
 *   renderer.gpuTiming = true;  ...  renderer.stats.gpu  // { world: 0.41, lights: 0.05, composite: 1.2, ... } ms
 */
interface Pending { q: WebGLQuery; label: string }

export class GpuTimer {
  enabled = false;
  /** Smoothed milliseconds per label. */
  readonly ms: Record<string, number> = {};
  private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null | undefined;
  private pool: WebGLQuery[] = [];
  private pending: Pending[] = [];
  private active: Pending | null = null;

  constructor(private gl: WebGL2RenderingContext) {}

  private ok(): boolean {
    if (!this.enabled) return false;
    if (this.ext === undefined) this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2') as never;
    return !!this.ext;
  }

  begin(label: string): void {
    if (!this.ok()) return;
    this.end();
    const gl = this.gl;
    const q = this.pool.pop() ?? gl.createQuery();
    if (!q) return;
    gl.beginQuery(this.ext!.TIME_ELAPSED_EXT, q);
    this.active = { q, label };
  }

  end(): void {
    if (!this.active) return;
    this.gl.endQuery(this.ext!.TIME_ELAPSED_EXT);
    this.pending.push(this.active);
    this.active = null;
  }

  /** Collect finished queries (call once per frame, outside any begin/end). */
  poll(): void {
    if (!this.ok() || !this.pending.length) return;
    const gl = this.gl;
    const disjoint = gl.getParameter(this.ext!.GPU_DISJOINT_EXT) as boolean;
    let keep = 0;
    for (let i = 0; i < this.pending.length; i++) {
      const p = this.pending[i];
      if (!gl.getQueryParameter(p.q, gl.QUERY_RESULT_AVAILABLE)) { this.pending[keep++] = p; continue; }
      if (!disjoint) {
        const ms = (gl.getQueryParameter(p.q, gl.QUERY_RESULT) as number) / 1e6;
        const prev = this.ms[p.label];
        this.ms[p.label] = prev === undefined ? ms : prev * 0.9 + ms * 0.1;
      }
      this.pool.push(p.q);
    }
    this.pending.length = keep;
    if (this.pending.length > 64) { for (const p of this.pending) gl.deleteQuery(p.q); this.pending.length = 0; }
  }

  /** Forget GL objects (context loss). */
  reset(): void { this.pool = []; this.pending = []; this.active = null; this.ext = undefined; }
}
