import { describe, it, expect } from 'vitest';
import { drawScudetto, createScudettoTexture, SCUDETTO } from '../../src/scene/scudetto.js';

function recordingContext() {
  const calls = [];
  const g = new Proxy({ calls }, {
    get: (t, k) => (k in t ? t[k] : (...a) => calls.push([k, ...a])),
    set: (t, k, v) => { calls.push([`set:${k}`, v]); return true; },
  });
  return { g, calls };
}

describe('scudetto', () => {
  it('draws yellow field, tricolour green-white-red from the top, the horse centred, then S and F', () => {
    const { g, calls } = recordingContext();
    const horse = { id: 'horse' };
    drawScudetto(g, horse, SCUDETTO);
    const fills = calls.filter(([k]) => k === 'set:fillStyle').map(([, v]) => v);
    expect(fills.slice(0, 4)).toEqual([SCUDETTO.colors.yellow, SCUDETTO.colors.green, SCUDETTO.colors.white, SCUDETTO.colors.red]);

    const img = calls.find(([k]) => k === 'drawImage');
    const [, src, x, , w] = img;
    expect(src).toBe(horse);
    expect(x + w / 2).toBeCloseTo(SCUDETTO.width / 2);

    const text = calls.filter(([k]) => k === 'fillText').map(([, s, tx]) => [s, tx < SCUDETTO.width / 2 ? 'left' : 'right']);
    expect(text).toEqual([['S', 'left'], ['F', 'right']]);
  });

  it('with an outline, strokes the border along it (UV v up → canvas y down), after the artwork', () => {
    const { g, calls } = recordingContext();
    drawScudetto(g, null, SCUDETTO, [[0, 1, 1, 1], [1, 1, 0.5, 0], [0.5, 0, 0, 1]]);
    const moves = calls.filter(([k]) => k === 'moveTo');
    expect(moves[0]).toEqual(['moveTo', 0, 0]);
    expect(calls.filter(([k]) => k === 'lineTo')[1]).toEqual(['lineTo', SCUDETTO.width / 2, SCUDETTO.height]);
    expect(calls.findIndex(([k]) => k === 'stroke')).toBeGreaterThan(calls.findIndex(([k]) => k === 'fillText'));
  });

  it('without an outline there is no border', () => {
    const { g, calls } = recordingContext();
    drawScudetto(g, null, SCUDETTO);
    expect(calls.some(([k]) => k === 'stroke')).toBe(false);
  });

  it('createScudettoTexture resolves null without a 2D canvas (tests, old browsers)', async () => {
    const doc = { createElement: () => ({ getContext: () => null }) };
    expect(await createScudettoTexture({ doc })).toBeNull();
  });
});
