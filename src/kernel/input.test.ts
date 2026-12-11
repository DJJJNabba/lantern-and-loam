import { describe, expect, it } from 'vitest';
import { Input } from './input/input';

const mk = () => {
  const inp = new Input();
  inp.mapper = { toUi: (x, y) => ({ x: x / 2, y: y / 2 }), toWorld: (x, y) => ({ x: x / 4 + 100, y: y / 4 }) };
  return inp;
};

describe('Input multi-touch', () => {
  it('tracks every finger with ui/world positions and phases', () => {
    const inp = mk();
    inp.touchStart(7, 100, 200);
    inp.poll(1 / 60);
    expect(inp.mode).toBe('touch');
    expect(inp.touches).toHaveLength(1);
    expect(inp.touches[0]).toMatchObject({ id: 7, phase: 'start', primary: true, claimed: false, ui: { x: 50, y: 100 }, world: { x: 125, y: 50 } });
    expect(inp.pointer.pressed).toBe(true);
    inp.poll(1 / 60);
    expect(inp.touches[0].phase).toBe('hold');
    inp.touchMove(7, 120, 200);
    inp.poll(1 / 60);
    expect(inp.touches[0]).toMatchObject({ phase: 'move', ui: { x: 60, y: 100 }, startUi: { x: 50, y: 100 } });
    expect(inp.touches[0].age).toBeCloseTo(2 / 60);
    inp.touchEnd(7);
    inp.poll(1 / 60);
    expect(inp.touches[0].phase).toBe('end');
    expect(inp.pointer.released).toBe(true);
    inp.poll(1 / 60);
    expect(inp.touches).toHaveLength(0);
  });

  it('a claimed finger (virtual stick) leaves the pointer to another finger tapping the world', () => {
    const inp = mk();
    // left thumb lands on the stick zone; the UI overlay claims it
    inp.touchStart(1, 40, 400);
    expect(inp.claimTouch(1)).toBe(true);
    inp.poll(1 / 60);
    expect(inp.pointer.pressed).toBe(false);
    expect(inp.pointer.down).toBe(false);
    // right thumb taps the world while the stick is held
    inp.touchStart(2, 600, 300);
    inp.poll(1 / 60);
    expect(inp.pointer.pressed).toBe(true);
    expect(inp.pointer.world).toEqual({ x: 250, y: 75 });
    expect(inp.pinch).toBe(1);
    expect(inp.touches.map((t) => [t.id, t.claimed, t.primary])).toEqual([[1, true, false], [2, false, true]]);
    // the stick finger moves: pointer unaffected, no pinch
    inp.touchMove(1, 80, 380);
    inp.touchEnd(2);
    inp.poll(1 / 60);
    expect(inp.pointer.released).toBe(true);
    expect(inp.pinch).toBe(1);
    expect(inp.isClaimed(1)).toBe(true);
  });

  it('claiming the primary finger cancels it without a release (no accidental click)', () => {
    const inp = mk();
    inp.touchStart(3, 10, 10);
    inp.poll(1 / 60);
    expect(inp.pointer.down).toBe(true);
    inp.claimTouch(3);
    inp.poll(1 / 60);
    expect(inp.pointer.down).toBe(false);
    expect(inp.pointer.released).toBe(false);
    expect(inp.claimTouch(99)).toBe(false);
  });

  it('two free fingers pinch; the primary is cancelled; a third (claimed) finger is ignored', () => {
    const inp = mk();
    inp.touchStart(1, 100, 100);
    inp.poll(1 / 60);
    inp.touchStart(2, 200, 100);
    inp.poll(1 / 60);
    expect(inp.pointer.down).toBe(false);
    expect(inp.pointer.released).toBe(false);
    inp.touchMove(2, 300, 100); // 100 -> 200 apart
    inp.poll(1 / 60);
    expect(inp.pinch).toBeCloseTo(2);
    inp.touchStart(9, 500, 500); inp.claimTouch(9);
    inp.touchMove(1, 200, 100); // 200 -> 100 apart
    inp.poll(1 / 60);
    expect(inp.pinch).toBeCloseTo(0.5);
    inp.poll(1 / 60);
    expect(inp.pinch).toBe(1);
    // lifting one pinch finger does not make the other a tap
    inp.touchEnd(1);
    inp.poll(1 / 60);
    expect(inp.pointer.pressed).toBe(false);
    expect(inp.pointer.down).toBe(false);
  });

  it('pointercancel and releaseAll end every finger without taps', () => {
    const inp = mk();
    inp.touchStart(1, 5, 5);
    inp.touchEnd(1, true);
    inp.poll(1 / 60);
    expect(inp.pointer.pressed).toBe(false);
    expect(inp.touches[0].phase).toBe('cancel');
    inp.touchStart(2, 5, 5); inp.touchStart(3, 50, 5);
    inp.releaseAll();
    inp.poll(1 / 60);
    expect(inp.touches.filter((t) => t.phase === 'cancel').map((t) => t.id)).toEqual([2, 3]);
  });

  it('legacy single-touch feed still works (long-press = alt)', () => {
    const inp = mk();
    inp.pointerDown(400, 120, 0, 'touch');
    inp.poll(1 / 60);
    expect(inp.pointer.pressed).toBe(true);
    inp.poll(0.5);
    expect(inp.pointer.altPressed).toBe(true);
    inp.pointerUp(400, 120, 0, 'touch');
    inp.poll(1 / 60);
    expect(inp.pointer.present).toBe(false);
  });
});

describe('Input extras: dodge, capture, held raw, typing', () => {
  it('dodge is bound to Space and pad B by default', () => {
    const inp = mk();
    inp.keyDown('Space', ' ');
    inp.poll(1 / 60);
    expect(inp.pressed('dodge')).toBe(true);
    expect(inp.bindings().dodge).toEqual(['Space', 'Pad1']);
  });
  it('captureNextKey swallows the next key; Escape cancels; pads and opt-in mouse', async () => {
    const inp = mk();
    const p = inp.captureNextKey();
    expect(inp.capturing).toBe(true);
    inp.keyDown('KeyE', 'e');
    inp.poll(1 / 60);
    expect(await p).toBe('KeyE');
    expect(inp.pressed('interact')).toBe(false);
    const q = inp.captureNextKey();
    inp.keyDown('Escape', 'Escape');
    expect(await q).toBeNull();
    const m = inp.captureNextKey();
    inp.pointerDown(0, 0, 0);
    expect(inp.capturing).toBe(true); // mouse not captured by default
    inp.pointerUp(0, 0, 0);
    inp.poll(1 / 60);
    inp.cancelCapture();
    expect(await m).toBeNull();
    let pads = [{ buttons: [0, 0, 0], axes: [0, 0] }];
    inp.readPads = () => pads;
    const pad = inp.captureNextKey();
    pads = [{ buttons: [0, 0, 1], axes: [0, 0] }];
    inp.poll(1 / 60);
    expect(await pad).toBe('Pad2');
    expect(inp.pressed('use')).toBe(false); // swallowed while held
  });
  it('heldRaw counts any raw input regardless of bindings/consume', () => {
    const inp = mk();
    inp.keyDown('KeyQ', 'q');
    for (let i = 0; i < 30; i++) { inp.poll(1 / 60); inp.consume('use'); }
    expect(inp.heldRaw()).toBeCloseTo(29 / 60, 3);
    expect(inp.heldRaw('KeyQ')).toBeCloseTo(29 / 60, 3);
    inp.keyUp('KeyQ');
    inp.poll(1 / 60);
    expect(inp.heldRaw()).toBe(0);
  });
  it('typing: printable keys are text only, Escape still latches', () => {
    const inp = mk();
    inp.setTyping('ui', true);
    inp.keyDown('KeyE', 'e');
    inp.keyDown('Escape', 'Escape');
    inp.poll(1 / 60);
    expect(inp.text()).toBe('e');
    expect(inp.pressed('interact')).toBe(false);
    expect(inp.pressed('cancel')).toBe(true);
    inp.setTyping('ui', false);
    inp.keyUp('KeyE');
    inp.keyDown('KeyE', 'e');
    inp.poll(1 / 60);
    expect(inp.pressed('interact')).toBe(true);
  });
});
