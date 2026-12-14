import * as THREE from 'three';

export const CAR_CONFIG = {
  length: 4.7, // metres, after normalisation; nose points +x
  rotationY: 0, // extra correction after auto-orientation (headlights → +x)
  hideMeshes: [/badge/i], // mesh-name patterns to hide (manufacturer badges, plates)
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

/**
 * Index lists of meshes that look like paint, headlights or glass.
 * Headlights match on material name first (a lamp housing is often named "headlight…" too);
 * mesh names are only a fallback when no material matches.
 */
export function classifyMeshes(entries) {
  const out = { paint: [], headlights: [], glass: [] };
  const byMaterial = [];
  const byName = [];
  entries.forEach(({ name = '', materialName = '' }, i) => {
    if (RX.headlights.test(materialName)) byMaterial.push(i);
    else if (RX.headlights.test(name)) byName.push(i);
    if (RX.glass.test(`${name} ${materialName}`)) out.glass.push(i);
    else if (RX.paint.test(materialName)) out.paint.push(i);
  });
  out.headlights = byMaterial.length ? byMaterial : byName;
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

const LENS_FULL_AT = 1.5; // emissive intensity at which a transparent lens is fully opaque

/** Centre of a set of objects in world space. */
function centreOf(objects) {
  const box = new THREE.Box3();
  objects.forEach((o) => box.expandByObject(o));
  return box.getCenter(new THREE.Vector3());
}

/** Turns `pivot` about y so `front` objects point +x, then scales to CAR_CONFIG.length, centres and floors it. */
function normalise(pivot, front) {
  pivot.updateMatrixWorld(true);
  let yaw = CAR_CONFIG.rotationY;
  if (front.length) {
    const d = centreOf(front).sub(new THREE.Box3().setFromObject(pivot).getCenter(new THREE.Vector3()));
    yaw += Math.atan2(d.z, d.x);
  }
  pivot.rotation.y = yaw;
  pivot.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(pivot);
  const size = box.getSize(new THREE.Vector3());
  pivot.scale.multiplyScalar(CAR_CONFIG.length / Math.max(size.x, size.z));
  pivot.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(pivot);
  const c = box.getCenter(new THREE.Vector3());
  pivot.position.set(-c.x, -box.min.y, -c.z);
  pivot.updateMatrixWorld(true);
}

/** Prepares a loaded glTF scene: paint, glowing headlights, hidden badges, orientation and scale. */
export function prepareGltf(scene) {
  const meshes = [];
  scene.traverse((o) => {
    if (!o.isMesh) return;
    if (CAR_CONFIG.hideMeshes.some((rx) => rx.test(o.name))) { o.visible = false; return; }
    o.castShadow = true;
    o.receiveShadow = true;
    meshes.push(o);
  });
  const groups = classifyMeshes(meshes.map((m) => ({ name: m.name, materialName: m.material?.name ?? '' })));

  const paint = new THREE.MeshPhysicalMaterial(PAINT);
  groups.paint.forEach((i) => { meshes[i].material = paint; });

  let headlights = groups.headlights.map((i) => {
    const m = meshes[i];
    const mat = m.material.clone();
    mat.userData.lens = mat.transparent && mat.opacity < 0.5;
    if (mat.userData.lens) { mat.color = new THREE.Color('#000000'); mat.opacity = 0; }
    mat.emissive = new THREE.Color('#ffffff');
    mat.emissiveIntensity = 0;
    m.material = mat;
    return m;
  });

  const pivot = new THREE.Group();
  pivot.add(scene);
  const root = new THREE.Group();
  root.add(pivot);
  normalise(pivot, headlights);
  if (!headlights.length) {
    headlights = fallbackHeadlights();
    root.add(...headlights);
  }
  return finish({ root, paint: [paint], headlights }, false);
}

function finish({ root, paint, headlights }, isPlaceholder) {
  return {
    root, paint, headlights, isPlaceholder,
    setHeadlights(intensity) {
      headlights.forEach((m) => {
        m.material.emissiveIntensity = intensity;
        if (m.material.userData.lens) m.material.opacity = Math.min(1, intensity / LENS_FULL_AT);
      });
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
  return prepareGltf(gltf.scene);
}
