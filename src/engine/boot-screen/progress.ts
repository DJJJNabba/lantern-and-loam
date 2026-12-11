/**
 * Boot progress model (pure). Stages report a 0..1 fraction; the overall value is the weighted sum, never goes
 * backwards, and 'ready' completes everything. Unknown stages are accepted (weight 0) so callers cannot break it.
 */
export interface StageDef { id: string; weight: number; label: string }

/** Weights sum to 1. 'atlas' is reported by the sprites provider, the rest by the kernel boot sequence. */
export const STAGES: readonly StageDef[] = [
  { id: 'boot', weight: 0.04, label: 'Opening the gate' },
  { id: 'content', weight: 0.14, label: 'Reading the almanac' },
  { id: 'providers', weight: 0.14, label: 'Waking the valley' },
  { id: 'atlas', weight: 0.5, label: 'Painting the valley' },
  { id: 'systems', weight: 0.1, label: 'Setting the kettle' },
  { id: 'session', weight: 0.08, label: 'Lighting the lanterns' },
];

export class BootProgress {
  private readonly f = new Map<string, number>();
  private shown = 0;
  /** Stage most recently reported with fraction < 1 (for the status label). */
  current: StageDef | null = null;
  ready = false;

  /** Record a stage's fraction (clamped, monotonic per stage). Returns the overall value. */
  report(stage: string, fraction: number): number {
    if (stage === 'ready') { this.ready = true; this.shown = 1; return 1; }
    const v = Math.max(this.f.get(stage) ?? 0, Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0)));
    this.f.set(stage, v);
    const def = STAGES.find((s) => s.id === stage);
    if (def && v < 1) this.current = def;
    else if (def && this.current?.id === stage) this.current = null;
    return this.overall();
  }

  fraction(stage: string): number { return this.f.get(stage) ?? 0; }

  /** Weighted overall progress 0..1, never lower than any value returned before. */
  overall(): number {
    if (this.ready) return 1;
    let sum = 0;
    for (const s of STAGES) sum += s.weight * (this.f.get(s.id) ?? 0);
    this.shown = Math.max(this.shown, Math.min(0.99, sum));
    return this.shown;
  }
}
