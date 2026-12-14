import { describe, it, expect, vi } from 'vitest';
import { buildIntroTimeline } from '../../src/scene/intro.js';
import { ENV_INTENSITY } from '../../src/scene/stage.js';
import { bindScrollLock } from '../../src/scroll/smooth.js';
import { createStore } from '../../src/core/store.js';

const mem = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

function rig() {
  const store = createStore(mem());
  store.setPhase('gate');
  store.setPhase('intro');
  const stage = {
    scene: { environmentIntensity: 0.15 },
    spot: { intensity: 60 },
    camera: { position: { x: 4.8, y: 1.1, z: 6.2 }, lookAt: vi.fn() },
  };
  const car = { setHeadlights: vi.fn() };
  const audio = { play: vi.fn() };
  const el = () => document.createElement('div');
  const backdrop = { offset: { y: 0 }, material: { opacity: 1 } };
  const overlay = { backdrop, title: el(), line: el() };
  const tl = buildIntroTimeline({ stage, car, audio, overlay, store });
  tl.pause();
  return { store, stage, car, audio, tl, backdrop };
}

describe('intro timeline', () => {
  it('timeline has labels in order dark<ignition<lights<reveal<settled', () => {
    const { tl } = rig();
    const l = tl.labels;
    expect(l.dark).toBeLessThan(l.ignition);
    expect(l.ignition).toBeLessThan(l.lights);
    expect(l.lights).toBeLessThan(l.reveal);
    expect(l.reveal).toBeLessThan(l.settled);
    expect(tl.labels.ignition).toBeCloseTo(0.8);
  });

  it('timeline end sets phase scroll', () => {
    const { tl, store } = rig();
    tl.progress(1);
    expect(store.getPhase()).toBe('scroll');
  });

  it("ignition label triggers audio.play('ignition')", () => {
    const { tl, audio } = rig();
    tl.seek(tl.labels.ignition + 0.05, false);
    expect(audio.play).toHaveBeenCalledWith('ignition');
    tl.seek(tl.labels.settled + 0.05, false);
    expect(audio.play).toHaveBeenCalledWith('idle', { loop: true });
  });

  it('dark starts with spotlight, environment, headlights and backdrop off', () => {
    const { tl, stage, car } = rig();
    tl.seek(0.1, false);
    expect(stage.spot.intensity).toBe(0);
    expect(stage.scene.environmentIntensity).toBe(0);
    expect(car.setHeadlights).toHaveBeenCalledWith(0);
  });

  it('settled restores environment light and shows the backdrop', () => {
    const { tl, stage, backdrop } = rig();
    tl.progress(1);
    expect(stage.scene.environmentIntensity).toBeCloseTo(ENV_INTENSITY);
    expect(backdrop.material.opacity).toBe(1);
    expect(backdrop.offset.y).toBe(0);
  });
});

describe('scroll lock', () => {
  it('smooth scroll is stopped while phase is intro and started on scroll', () => {
    const store = createStore(mem());
    const smooth = { stop: vi.fn(), start: vi.fn() };
    bindScrollLock(store, smooth);
    expect(smooth.stop).toHaveBeenCalled(); // locked from the start (loading)
    store.setPhase('gate');
    store.setPhase('intro');
    expect(smooth.start).not.toHaveBeenCalled();
    store.setPhase('scroll');
    expect(smooth.start).toHaveBeenCalledOnce();
  });
});
