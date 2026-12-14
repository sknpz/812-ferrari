import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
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

  it('lamp cover glass stays clear (lens), tail-light lenses keep their own red, windows are glass', () => {
    const P = 'PaletteMaterial002';
    const r = classifyMeshes([
      { name: 'glasslhl_a.001_Glass_0', materialName: P },
      { name: 'glassrtl_a_Glass_0', materialName: P },
      { name: 'glassrtl_a_TailLight_0', materialName: 'PaletteMaterial003' },
      { name: 'glassfenderssidemarkers_a.001_HDM_06_006_glass_bump_white_bump2_0', materialName: 'PaletteMaterial001' },
      { name: 'glasslf_a_Glass_0', materialName: P },
    ]);
    expect(r.lens).toEqual([0, 1, 3]);
    expect(r.glass).toEqual([4]);
    expect(Object.values(r).flat()).not.toContain(2);
  });

  it('with palette materials, only the lens lights up, not the housing named headlight…', () => {
    const r = classifyMeshes([
      { name: 'headlightl_a_Metal_0', materialName: 'PaletteMaterial001' },
      { name: 'headlightl_a_HeadLight_0', materialName: 'PaletteMaterial003' },
    ]);
    expect(r.headlights).toEqual([1]);
    expect(r.metal).toEqual([0]);
  });

  it("paint by material 'CarPaint_Red'", () => {
    const r = classifyMeshes([{ name: 'shell', materialName: 'CarPaint_Red' }]);
    expect(r.paint).toEqual([0]);
  });

  it('palette materials (gltf-transform optimize) fall back to the material part of the mesh name', () => {
    const P = 'PaletteMaterial001';
    const r = classifyMeshes([
      { name: 'body_a.001_Paint_0', materialName: P },
      { name: 'body_a.001_Carbon_0', materialName: P },
      { name: 'HDM_06_004_brake_caliper_fl002_Paint_0', materialName: 'PaletteMaterial004' },
      { name: 'taillightl_a.001_HDM_06_006_chrome_glossy_0', materialName: P },
      { name: 'wingmirrorl_a_Mirror_0', materialName: P },
      { name: 'exhaust_a.001_Metal_0', materialName: P },
      { name: 'fer_812superfast_18_wheelrf003_Metal_0', materialName: P },
      { name: 'Tire002_Rubber_0', materialName: P },
      { name: 'glassf_a_Glass_0', materialName: 'PaletteMaterial002' },
      { name: 'fendersbadge_a_Badge_0', materialName: P },
      { name: 'dashpad_a.001_Interior_0', materialName: P },
    ]);
    expect(r.paint).toEqual([0]);
    expect(r.carbon).toEqual([1]);
    expect(r.chrome).toEqual([3, 4]);
    expect(r.metal).toEqual([5]);
    expect(r.wheel).toEqual([6]);
    expect(r.rubber).toEqual([7]);
    expect(r.glass).toEqual([8]);
    expect(r.badge).toEqual([9]);
    // brake calipers and the interior keep the model's own colours
    expect(r.headlights).toEqual([]);
    expect(Object.values(r).flat()).not.toContain(2);
    expect(Object.values(r).flat()).not.toContain(10);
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
  // One mesh, three pieces, like the real model: a shield on each fender and a small emblem on the nose.
  const piece = (x, z) => new THREE.BoxGeometry(0.02, 0.1, 0.086).translate(x, 0.8, z);
  const badgeGeo = mergeGeometries([piece(0.96, -1), piece(-0.96, -1), piece(0, -2)]);
  badgeGeo.attributes.uv.array.fill(0.5); // palette UVs: every vertex samples one texel
  const badge = new THREE.Mesh(badgeGeo, new THREE.MeshStandardMaterial({ name: 'PaletteMaterial001' }));
  badge.name = 'fendersbadge_a_Badge_0';
  scene.add(badge);
  box('bumperfbadge_a_Mirror_0', 'PaletteMaterial001', {}, [0, 0.5, -2], [0.2, 0.05, 0.02]);
  return scene;
}

/** World positions of the vertices the index still draws. */
function drawnVertices(mesh) {
  mesh.updateMatrixWorld(true);
  const pos = mesh.geometry.attributes.position;
  const ids = new Set(mesh.geometry.index ? mesh.geometry.index.array : pos.array.keys());
  return [...ids].map((i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld));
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

  it('a lens whose see-through comes from its texture alpha (palette material) still lights up opaque', () => {
    const scene = fakeGltfScene();
    const lensMesh = scene.getObjectByName('headlightl_HeadLight_0');
    lensMesh.material = new THREE.MeshStandardMaterial({ name: 'PaletteMaterial003', transparent: true, opacity: 1, map: new THREE.Texture() });
    const car = prepareGltf(scene);
    const lens = car.headlights.find((m) => m.name === 'headlightl_HeadLight_0').material;
    expect(lens.map).toBeNull();
    car.setHeadlights(0);
    expect(lens.opacity).toBe(0);
    car.setHeadlights(3);
    expect(lens.opacity).toBe(1);
  });

  it('hides the nose emblem (CAR_CONFIG.hideMeshes)', () => {
    const scene = fakeGltfScene();
    prepareGltf(scene, { badgeTexture: new THREE.Texture() });
    expect(scene.getObjectByName('bumperfbadge_a_Mirror_0').visible).toBe(false);
  });

  it('without a shield texture the fender badges stay hidden (empty recess beats a blank shield)', () => {
    const scene = fakeGltfScene();
    prepareGltf(scene);
    expect(scene.getObjectByName('fendersbadge_a_Badge_0').visible).toBe(false);
  });

  it('with a shield texture: both fender shields show it, the nose piece is dropped', () => {
    const scene = fakeGltfScene();
    const tex = new THREE.Texture();
    const { root } = prepareGltf(scene, { badgeTexture: tex });
    root.updateMatrixWorld(true);
    const badge = scene.getObjectByName('fendersbadge_a_Badge_0');
    expect(badge.visible).toBe(true);
    expect(badge.material.map).toBe(tex);
    const pts = drawnVertices(badge);
    expect(pts.every((p) => Math.abs(p.z) > 0.3)).toBe(true); // only the sides remain
    expect(pts.some((p) => p.z > 0) && pts.some((p) => p.z < 0)).toBe(true);
  });

  it("hands the shield's outline (its boundary edges, in UV) to the texture so the border matches the part", () => {
    const scene = fakeGltfScene();
    const tex = new THREE.Texture();
    const setOutline = vi.fn();
    tex.userData.setOutline = setOutline;
    prepareGltf(scene, { badgeTexture: tex });
    expect(setOutline).toHaveBeenCalledOnce();
    const segments = setOutline.mock.calls[0][0];
    expect(segments.length).toBeGreaterThan(3);
    expect(segments.flat().every((c) => c >= -1e-6 && c <= 1 + 1e-6)).toBe(true);
    // a box seen from the side: its outline runs along u = 0, u = 1, v = 0 and v = 1
    const touches = (k, val) => segments.some((s) => Math.abs(s[k] - val) < 1e-6 && Math.abs(s[k + 2] - val) < 1e-6);
    expect(touches(0, 0) && touches(0, 1) && touches(1, 0) && touches(1, 1)).toBe(true);
  });

  it('shield UVs fill 0..1 on each side, upright (v grows with height)', () => {
    const scene = fakeGltfScene();
    const { root } = prepareGltf(scene, { badgeTexture: new THREE.Texture() });
    root.updateMatrixWorld(true);
    const badge = scene.getObjectByName('fendersbadge_a_Badge_0');
    const uv = badge.geometry.attributes.uv;
    const pos = badge.geometry.attributes.position;
    const ids = [...new Set(badge.geometry.index.array)];
    for (const side of [1, -1]) {
      const mine = ids.filter((i) => Math.sign(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(badge.matrixWorld).z) === side);
      const us = mine.map((i) => uv.getX(i));
      const vs = mine.map((i) => uv.getY(i));
      expect(Math.min(...us)).toBeCloseTo(0);
      expect(Math.max(...us)).toBeCloseTo(1);
      expect(Math.min(...vs)).toBeCloseTo(0);
      expect(Math.max(...vs)).toBeCloseTo(1);
      const top = mine.reduce((a, i) => (new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(badge.matrixWorld).y > new THREE.Vector3().fromBufferAttribute(pos, a).applyMatrix4(badge.matrixWorld).y ? i : a));
      expect(uv.getY(top)).toBeCloseTo(1);
    }
  });

  it('body panels get the clear-coated paint', () => {
    const scene = fakeGltfScene();
    const car = prepareGltf(scene);
    const body = scene.getObjectByName('body_Paint_0');
    expect(body.material).toBe(car.paint[0]);
    expect(body.material.clearcoat).toBe(1);
  });
});

describe('asset manifest', () => {
  it('validateAssets(ASSETS) returns []', () => {
    expect(validateAssets(ASSETS)).toEqual([]);
  });
});
