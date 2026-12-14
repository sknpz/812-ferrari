import * as THREE from 'three';

export const CAR_CONFIG = {
  length: 4.7, // metres, after normalisation; nose points +x
  rotationY: 0, // per-model correction so the nose faces +x
  hideMeshes: [], // mesh names to hide (badges, plates)
  headlightFallback: [
    { x: 2.43, y: 0.6, z: 0.62 },
    { x: 2.43, y: 0.6, z: -0.62 },
  ],
};

const PAINT = { color: '#B3000C', metalness: 0.6, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 };

const RX = {
  headlights: /(head.?light|headlamp|front.?light|faro)/i,
  glass: /(glass|window|vetro)/i,
  paint: /(paint|body|carpaint|vernice)/i,
};

/** Index lists of meshes that look like paint, headlights or glass, by mesh/material name. */
export function classifyMeshes(entries) {
  const out = { paint: [], headlights: [], glass: [] };
  entries.forEach(({ name = '', materialName = '' }, i) => {
    const both = `${name} ${materialName}`;
    if (RX.headlights.test(both)) out.headlights.push(i);
    if (RX.glass.test(both)) out.glass.push(i);
    else if (RX.paint.test(materialName)) out.paint.push(i);
  });
  return out;
}

function headlightMaterial() {
  return new THREE.MeshStandardMaterial({ color: '#111111', emissive: '#ffffff', emissiveIntensity: 0, roughness: 0.2 });
}

function fallbackHeadlights() {
  return CAR_CONFIG.headlightFallback.map(({ x, y, z }) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.07), headlightMaterial());
    m.position.set(x, y, z);
    m.rotation.y = Math.PI / 2;
    m.rotation.z = -0.12;
    m.name = 'headlight-fallback';
    return m;
  });
}

/** Low-poly front-engine GT silhouette, so work never waits on the real model. */
export function createPlaceholderCar() {
  const root = new THREE.Group();
  root.name = 'placeholder-car';
  const paint = new THREE.MeshPhysicalMaterial(PAINT);

  // Side profile (x forward, y up), extruded across the width.
  const p = new THREE.Shape();
  [[-2.33, 0.32], [-2.36, 0.72], [-2.1, 0.95], [-1.2, 1.1], [-0.55, 1.28], [0.25, 1.24], [0.75, 0.95],
   [1.9, 0.82], [2.33, 0.62], [2.33, 0.32]].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(p, { depth: 1.9, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.12, bevelSegments: 4 });
  bodyGeo.translate(0, 0, -0.95);
  const body = new THREE.Mesh(bodyGeo, paint);
  body.castShadow = true;
  root.add(body);

  const tyre = new THREE.MeshStandardMaterial({ color: '#0c0c0c', roughness: 0.85 });
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.3, 40);
  wheelGeo.rotateX(Math.PI / 2);
  for (const [x, z] of [[1.5, 0.92], [1.5, -0.92], [-1.4, 0.92], [-1.4, -0.92]]) {
    const w = new THREE.Mesh(wheelGeo, tyre);
    w.position.set(x, 0.36, z);
    w.castShadow = true;
    root.add(w);
  }

  const headlights = fallbackHeadlights();
  root.add(...headlights);
  return { root, paint: [paint], headlights };
}

function normalise(root) {
  root.rotation.y = CAR_CONFIG.rotationY;
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.multiplyScalar(CAR_CONFIG.length / Math.max(size.x, size.z));
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  const c = box.getCenter(new THREE.Vector3());
  root.position.set(-c.x, -box.min.y, -c.z);
}

function prepareGltf(scene) {
  const meshes = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (CAR_CONFIG.hideMeshes.includes(o.name)) { o.visible = false; return; }
    o.castShadow = true;
    meshes.push(o);
  });
  const groups = classifyMeshes(meshes.map((m) => ({ name: m.name, materialName: m.material?.name ?? '' })));

  const paint = new THREE.MeshPhysicalMaterial(PAINT);
  groups.paint.forEach((i) => { meshes[i].material = paint; });

  let headlights = groups.headlights.map((i) => {
    const m = meshes[i];
    m.material = m.material.clone();
    m.material.emissive = new THREE.Color('#ffffff');
    m.material.emissiveIntensity = 0;
    return m;
  });

  const root = new THREE.Group();
  root.add(scene);
  normalise(scene);
  if (!headlights.length) {
    headlights = fallbackHeadlights();
    root.add(...headlights);
  }
  return { root, paint: [paint], headlights };
}

function finish({ root, paint, headlights }, isPlaceholder) {
  return {
    root, paint, headlights, isPlaceholder,
    setHeadlights(intensity) {
      headlights.forEach((m) => { m.material.emissiveIntensity = intensity; });
    },
  };
}

/**
 * Loads the car. A missing file (404, or the dev server's HTML fallback) yields the placeholder;
 * any other failure rejects.
 */
export async function loadCar(url, { onProgress = () => {}, dracoPath = '/draco/', fetcher = (u) => fetch(u, { method: 'HEAD' }) } = {}) {
  const head = await fetcher(url);
  const type = head.headers?.get('content-type') ?? '';
  if (head.status === 404 || type.includes('text/html')) {
    onProgress(1);
    return finish(createPlaceholderCar(), true);
  }
  if (!head.ok) throw new Error(`${url}: HTTP ${head.status}`);

  const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('three/examples/jsm/loaders/DRACOLoader.js'),
  ]);
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(dracoPath));
  const gltf = await loader.loadAsync(url, (e) => { if (e.total) onProgress(Math.min(0.99, e.loaded / e.total)); });
  onProgress(1);
  return finish(prepareGltf(gltf.scene), false);
}
