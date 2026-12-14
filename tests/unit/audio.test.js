import { describe, it, expect, vi } from 'vitest';
import { createAudioEngine } from '../../src/audio/engine.js';
import { createFakeAudioContext } from '../helpers/fakeAudio.js';

function setup({ samples = {}, fetcher } = {}) {
  const ctxs = [];
  const ctxFactory = () => { const c = createFakeAudioContext(); ctxs.push(c); return c; };
  const doc = new EventTarget();
  doc.hidden = false;
  const audio = createAudioEngine({
    samples, ctxFactory, doc,
    fetcher: fetcher ?? (async () => ({ ok: false, status: 404 })),
  });
  return { audio, ctxs, doc };
}
const oscillators = (ctx) => ctx.nodes.filter((n) => n.kind === 'oscillator');

describe('audio engine', () => {
  it('play before unlock is a no-op', () => {
    const { audio, ctxs } = setup();
    expect(() => audio.play('ignition')).not.toThrow();
    expect(ctxs).toHaveLength(0);
  });

  it('unlock creates exactly one context', async () => {
    const { audio, ctxs } = setup();
    await audio.unlock();
    await audio.unlock();
    expect(ctxs).toHaveLength(1);
    expect(audio.isUnlocked()).toBe(true);
  });

  it('missing sample falls back to synth', async () => {
    const { audio, ctxs } = setup({ samples: { ignition: '/audio/missing.mp3' } });
    await audio.unlock();
    audio.play('ignition');
    const oscs = oscillators(ctxs[0]);
    expect(oscs.length).toBeGreaterThanOrEqual(3);
    expect(oscs.every((o) => o.started)).toBe(true);
  });

  it('available sample plays a buffer source instead of synth', async () => {
    const fetcher = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
    const { audio, ctxs } = setup({ samples: { idle: '/audio/idle.mp3' }, fetcher });
    await audio.unlock();
    audio.play('idle', { loop: true });
    const src = ctxs[0].nodes.find((n) => n.kind === 'buffersource' && n.buffer?.decoded);
    expect(src.started).toBe(true);
    expect(src.loop).toBe(true);
    expect(oscillators(ctxs[0])).toHaveLength(0);
  });

  it('setMuted(true) ramps master gain to 0 over 0.3s', async () => {
    const { audio } = setup();
    await audio.unlock();
    audio.setMuted(true);
    expect(audio._master.gain.calls).toContainEqual(['linear', 0, 0.3]);
  });

  it('suspend/resume call ctx.suspend/resume', async () => {
    const { audio, ctxs } = setup();
    await audio.unlock();
    await audio.suspend();
    await audio.resume();
    expect(ctxs[0].suspendCalls).toBe(1);
    expect(ctxs[0].resumeCalls).toBeGreaterThanOrEqual(1);
  });

  it('visibilitychange hidden → suspend, visible → resume (only if unlocked)', async () => {
    const { audio, ctxs, doc } = setup();
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange')); // not unlocked: nothing to do
    await audio.unlock();
    const resumesAfterUnlock = ctxs[0].resumeCalls ?? 0;
    doc.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    expect(ctxs[0].suspendCalls).toBe(1);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    expect(ctxs[0].resumeCalls).toBe(resumesAfterUnlock + 1);
  });
});
