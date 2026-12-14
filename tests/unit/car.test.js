import { describe, it, expect } from 'vitest';
import { classifyMeshes, loadCar } from '../../src/scene/car.js';
import { ASSETS, validateAssets } from '../../src/core/credits.js';

describe('classifyMeshes', () => {
  it("finds headlights by 'HeadLight_L' mesh name and 'Faro' material", () => {
    const r = classifyMeshes([
      { name: 'HeadLight_L', materialName: 'chrome' },
      { name: 'mesh_12', materialName: 'Faro_Ant' },
      { name: 'wheel', materialName: 'rubber' },
    ]);
    expect(r.headlights).toEqual([0, 1]);
  });

  it("glass named 'body_glass' is glass not paint", () => {
    const r = classifyMeshes([{ name: 'body_glass', materialName: 'body_glass' }]);
    expect(r.glass).toEqual([0]);
    expect(r.paint).toEqual([]);
  });

  it("paint by material 'CarPaint_Red'", () => {
    const r = classifyMeshes([{ name: 'shell', materialName: 'CarPaint_Red' }]);
    expect(r.paint).toEqual([0]);
  });
});

describe('loadCar', () => {
  const missing = async () => ({ ok: false, status: 404, headers: new Headers() });
  const html = async () => ({ ok: true, status: 200, headers: new Headers({ 'content-type': 'text/html' }) });

  it('loadCar 404 → placeholder with isPlaceholder=true', async () => {
    let last = 0;
    const car = await loadCar('/models/812.glb', { fetcher: missing, onProgress: (f) => { last = f; } });
    expect(car.isPlaceholder).toBe(true);
    expect(car.paint.length).toBeGreaterThan(0);
    expect(car.headlights.length).toBe(2);
    expect(last).toBe(1);
  });

  it('dev-server HTML fallback → placeholder', async () => {
    const car = await loadCar('/models/812.glb', { fetcher: html });
    expect(car.isPlaceholder).toBe(true);
  });

  it('setHeadlights drives emissive intensity', async () => {
    const car = await loadCar('/models/812.glb', { fetcher: missing });
    car.setHeadlights(3);
    expect(car.headlights.every((m) => m.material.emissiveIntensity === 3)).toBe(true);
  });

  it('other load errors reject', async () => {
    const boom = async () => { throw new Error('network down'); };
    await expect(loadCar('/models/812.glb', { fetcher: boom })).rejects.toThrow('network down');
  });
});

describe('asset manifest', () => {
  it('validateAssets(ASSETS) returns []', () => {
    expect(validateAssets(ASSETS)).toEqual([]);
  });
});
