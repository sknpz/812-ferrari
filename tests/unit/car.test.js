import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { classifyMeshes, loadCar, prepareGltf } from '../../src/scene/car.js';
import { ASSETS, validateAssets } from '../../src/core/credits.js';

describe('classifyMeshes', () => {
  it("finds headlights by 'Faro' material", () => {
    const r = classifyMeshes([
      { name: 'mesh_12', materialName: 'Faro_Ant' },
      { name: 'wheel', materialName: 'rubber' },
    ]);
    expect(r.headlights).toEqual([0]);
  });

  it("falls back to mesh name 'HeadLight_L' when no material says headlight", () => {
    const r = classifyMeshes([
      { name: 'HeadLight_L', materialName: 'chrome' },
      { name: 'wheel', materialName: 'rubber' },
    ]);
    expect(r.headlights).toEqual([0]);
  });

  it("glass named 'body_glass' is glass not paint", () => {
    const r = classifyMeshes([{ name: 'body_glass', materialName: 'body_glass' }]);
    expect(r.glass).toEqual([0]);
    expect(r.paint).toEqual([]);
  });

  it('headlight material match wins over a housing whose mesh name says headlight', () => {
    const r = classifyMeshes([
      { name: 'headlightl_a_Metal_0', materialName: 'Metal' },
      { name: 'headlightl_a_HeadLight_0', materialName: 'HeadLight' },
    ]);
    expect(r.headlights).toEqual([1]);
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

function fakeGltfScene() {
  // 4 m long along z, headlights at -z: the nose points -z before preparation.
  const scene = new THREE.Group();
  const box = (name, matName, opts, pos, size) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ name: matName, ...opts }));
    m.name = name;
    m.position.set(...pos);
    scene.add(m);
    return m;
  };
  box('body_Paint_0', 'Paint', {}, [0, 0.6, 0], [1.9, 1.2, 4]);
  box('headlightl_HeadLight_0', 'HeadLight', { transparent: true, opacity: 0 }, [0.6, 0.7, -2], [0.3, 0.1, 0.05]);
  box('headlightr_HeadLight_0', 'HeadLight', { transparent: true, opacity: 0 }, [-0.6, 0.7, -2], [0.3, 0.1, 0.05]);
  box('fendersbadge_Badge_0', 'Badge', {}, [0.96, 0.8, -1], [0.02, 0.05, 0.05]);
  return scene;
}

describe('prepareGltf', () => {
  it('turns the car so the headlights face +x and normalises length to 4.7 m on the floor', () => {
    const { root, headlights } = prepareGltf(fakeGltfScene());
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    expect(size.x).toBeCloseTo(4.7, 1);
    expect(box.min.y).toBeCloseTo(0, 3);
    const p = headlights[0].getWorldPosition(new THREE.Vector3());
    expect(p.x).toBeGreaterThan(2);
  });

  it('transparent headlight lenses become visible as they light up', () => {
    const car = prepareGltf(fakeGltfScene());
    const lens = car.headlights[0].material;
    car.setHeadlights(0);
    expect(lens.opacity).toBe(0);
    car.setHeadlights(3);
    expect(lens.opacity).toBe(1);
    expect(lens.emissiveIntensity).toBe(3);
  });

  it('hides badge meshes listed in CAR_CONFIG.hideMeshes', () => {
    const scene = fakeGltfScene();
    prepareGltf(scene);
    expect(scene.getObjectByName('fendersbadge_Badge_0').visible).toBe(false);
  });
});

describe('asset manifest', () => {
  it('validateAssets(ASSETS) returns []', () => {
    expect(validateAssets(ASSETS)).toEqual([]);
  });
});
