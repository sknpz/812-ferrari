import { describe, it, expect, vi } from 'vitest';
import { computeViewport, createLoop } from '../../src/scene/stage.js';

function fakeRaf() {
  let queue = [];
  let id = 0;
  return {
    raf: (fn) => { queue.push({ id: ++id, fn }); return id; },
    caf: (cid) => { queue = queue.filter((q) => q.id !== cid); },
    frame(t) { const q = queue; queue = []; q.forEach(({ fn }) => fn(t)); },
    pending: () => queue.length,
  };
}

describe('computeViewport', () => {
  it('computeViewport(1920,1080) → aspect 1.777…, dpr = min(devicePixelRatio, 2)', () => {
    const v = computeViewport(1920, 1080, 2, 3);
    expect(v.aspect).toBeCloseTo(16 / 9);
    expect(v.dpr).toBe(2);
    expect(computeViewport(1920, 1080, 2, 2).dpr).toBe(2);
  });

  it('DPR-1 screens render at 1.5× (supersampling: small details such as the shield stay crisp)', () => {
    expect(computeViewport(1920, 1080, 2, 1).dpr).toBe(1.5);
    expect(computeViewport(1920, 1080, 2, 1.25).dpr).toBe(1.5);
  });

  it('computeViewport(0,0) returns width/height ≥ 1', () => {
    const v = computeViewport(0, 0);
    expect(v.width).toBeGreaterThanOrEqual(1);
    expect(v.height).toBeGreaterThanOrEqual(1);
    expect(Number.isFinite(v.aspect)).toBe(true);
  });
});

describe('render loop', () => {
  it('stop() prevents onTick calls; start() resumes', () => {
    const r = fakeRaf();
    const doc = Object.assign(new EventTarget(), { hidden: false });
    const tick = vi.fn();
    const loop = createLoop({ raf: r.raf, caf: r.caf, doc });
    loop.onTick(tick);
    loop.start();
    r.frame(16);
    r.frame(32);
    expect(tick).toHaveBeenCalledTimes(2);
    loop.stop();
    r.frame(48);
    expect(tick).toHaveBeenCalledTimes(2);
    loop.start();
    r.frame(64);
    expect(tick).toHaveBeenCalledTimes(3);
  });

  it('document hidden → loop paused', () => {
    const r = fakeRaf();
    const doc = Object.assign(new EventTarget(), { hidden: false });
    const tick = vi.fn();
    const loop = createLoop({ raf: r.raf, caf: r.caf, doc });
    loop.onTick(tick);
    loop.start();
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    r.frame(16);
    expect(tick).not.toHaveBeenCalled();
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    r.frame(32);
    expect(tick).toHaveBeenCalledTimes(1);
  });
});
