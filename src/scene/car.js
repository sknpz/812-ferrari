import * as THREE from 'three';

export const CAR_CONFIG = {
  length: 4.7, // metres, after normalisation; nose points +x
  rotationY: 0, // extra correction after auto-orientation (headlights → +x)
  hideMeshes: [/bumperfbadge/i, /plate/i], // mesh-name patterns to hide (nose emblem, plates)
  headlightFallback: [
    { x: 2.43, y: 0.6, z: 0.62 },
    { x: 2.43, y: 0.6, z: -0.62 },
  ],
  badgeSideMin: 0.3, // metres off the centre line: badge pieces closer than this (the nose emblem) are dropped
};

// Rosso Corsa as a solid (non-metallic) paint under a thick clear coat: the base stays a deep,
// slightly soft red and every sharp reflection comes from the clear coat, as on a real car.
// clearcoatRoughness 0.05, not mirror-sharp: the model's normals (low-poly, Draco-quantised) make
// a perfect mirror show wavy, zig-zag reflections. Recomputing normals made it worse (tested).
const PAINT = { color: '#a8000b', metalness: 0, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.05 };

const FINISHES = {
  carbon: () => new THREE.MeshPhysicalMaterial({ name: 'finish-carbon', color: '#09090a', metalness: 0.15, roughness: 0.42, clearcoat: 0.8, clearcoatRoughness: 0.06 }),
  chrome: () => new THREE.MeshStandardMaterial({ name: 'finish-chrome', color: '#dcdcdc', metalness: 1, roughness: 0.06 }),
  metal: () => new THREE.MeshStandardMaterial({ name: 'finish-metal', color: '#7e8186', metalness: 1, roughness: 0.32 }),
  wheel: () => new THREE.MeshStandardMaterial({ name: 'finish-wheel', color: '#161719', metalness: 0.9, roughness: 0.3 }),
  rubber: () => new THREE.MeshStandardMaterial({ name: 'finish-rubber', color: '#0b0b0b', metalness: 0, roughness: 0.9 }),
  glass: () => new THREE.MeshPhysicalMaterial({ name: 'finish-glass', color: '#050608', metalness: 0, roughness: 0.05, transparent: true, opacity: 0.72 }),
  // Clear covers over the lamps: they must not hide the headlights glowing behind them.
  lens: () => new THREE.MeshPhysicalMaterial({ name: 'finish-lens', color: '#ffffff', metalness: 0, roughness: 0.03, transparent: true, opacity: 0.12, depthWrite: false }),
};

const RX = {
  headlights: /(head.?light|headlamp|front.?light|faro)/i,
  tailLightLens: /tail.?light/i, // red lens: keeps the model's own colour
  lens: /glass[lr]?(hl|tl)|sidemarker|chmsl/i, // mesh-name patterns for lamp covers
  glass: /(glass|window|vetro)/i,
  badge: /badge/i,
  carbon: /carbon/i,
  chrome: /(mirror|chrome)/i,
  rubber: /(rubber|tyre)/i,
  metal: /(metal|alumin)/i,
  wheelPart: /(tire|tyre|wheel|rim)/i,
  paint: /(paint|body|carpaint|vernice)/i,
  keepOwnColour: /caliper/i,
};

// gltf-transform's optimize merges materials into "PaletteMaterialNNN", losing their names. The
// Sketchfab export names every mesh "<part>_<material>_<n>", so the mesh name stands in for them.
const isPalette = (materialName) => /^PaletteMaterial/i.test(materialName);

/** "body_a.001_Paint_0" → "Paint", "taillightl_a.001_HDM_06_006_chrome_glossy_0" → "HDM_06_006_chrome_glossy", "Tire002_Rubber_0" → "Rubber". */
export function materialFromMeshName(name) {
  const lod = /^.*?_a(?:\.\d+)?(?:__slod(?:\.\d+)?)?_(.+)_\d+$/.exec(name);
  if (lod) return lod[1];
  const last = /_([^_]+)_\d+$/.exec(name);
  return last ? last[1] : '';
}

/**
 * Index lists of meshes by finish: paint, headlights, glass, carbon, chrome, metal, wheel, rubber, badge.
 * Headlights match on material name first (a lamp housing is often named "headlight…" too);
 * mesh names are only a fallback when no material matches. Meshes that match nothing (interior,
 * brake calipers) keep the model's own material.
 */
export function classifyMeshes(entries) {
  const out = { paint: [], headlights: [], glass: [], lens: [], carbon: [], chrome: [], metal: [], wheel: [], rubber: [], badge: [] };
  const byMaterial = [];
  const byName = [];
  entries.forEach(({ name = '', materialName = '' }, i) => {
    const label = materialName && !isPalette(materialName) ? materialName : materialFromMeshName(name);
    if (RX.headlights.test(label)) byMaterial.push(i);
    else if (RX.headlights.test(name)) byName.push(i);
    if (RX.headlights.test(label) || RX.tailLightLens.test(label)) return;
    if (RX.lens.test(name) && RX.glass.test(`${name} ${label}`)) out.lens.push(i);
    else if (RX.glass.test(`${name} ${label}`)) out.glass.push(i);
    else if (RX.badge.test(label)) out.badge.push(i);
    else if (RX.carbon.test(label)) out.carbon.push(i);
    else if (RX.chrome.test(label)) out.chrome.push(i);
    else if (RX.rubber.test(label)) out.rubber.push(i);
    else if (RX.metal.test(label)) out[RX.wheelPart.test(name) ? 'wheel' : 'metal'].push(i);
    else if (RX.paint.test(label) && !RX.keepOwnColour.test(name)) out.paint.push(i);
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

/** Convex hull of 2D points, counter-clockwise (Andrew's monotone chain). */
function convexHull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 3) return p;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (pts) => pts.reduce((h, q) => {
    while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop();
    h.push(q);
    return h;
  }, []);
  const lower = half(p);
  const upper = half(p.reverse());
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

/**
 * Turns the badge mesh into the two fender shields: drops the pieces near the centre line (the nose
 * emblem) and projects `texture` flat onto each side, upright and never mirrored. Needs the car
 * normalised first (nose +x, up +y, sides ±z). The model's own UVs only address a palette texel.
 */
function dressBadge(mesh, texture, root) {
  root.updateMatrixWorld(true);
  const geo = mesh.geometry.clone();
  const pos = geo.attributes.position;
  const world = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld));
  const tris = geo.index ? Array.from(geo.index.array) : world.map((_, i) => i);
  const kept = [];
  for (let t = 0; t < tris.length; t += 3) {
    const tri = tris.slice(t, t + 3);
    if (tri.every((i) => Math.abs(world[i].z) > CAR_CONFIG.badgeSideMin)) kept.push(...tri);
  }

  const used = [...new Set(kept)];
  const box = { 1: new THREE.Box3(), [-1]: new THREE.Box3() };
  used.forEach((i) => box[Math.sign(world[i].z)].expandByPoint(world[i]));
  const uv = new Float32Array(pos.count * 2);
  used.forEach((i) => {
    const p = world[i];
    const side = Math.sign(p.z);
    const { min, max } = box[side];
    const along = (p.x - min.x) / (max.x - min.x || 1); // 0 = rear edge, 1 = front edge
    // Seen from outside, the front is on the right on the +z side and on the left on the −z side.
    uv[i * 2] = side > 0 ? along : 1 - along;
    uv[i * 2 + 1] = (p.y - min.y) / (max.y - min.y || 1);
  });
  geo.setIndex(kept);
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  mesh.geometry = geo;

  // The shield's outline as seen from outside, so the texture can draw its border exactly on the
  // part's edge. The part is closed (it has a back), so there are no open edges to follow; its
  // projected convex hull is the visible silhouette. Both sides share it (they are mirror images).
  const hull = convexHull(used.filter((i) => world[i].z > 0).map((i) => [uv[i * 2], uv[i * 2 + 1]]));
  texture.userData.setOutline?.(hull.map((p, k) => [...p, ...hull[(k + 1) % hull.length]]));
  // Enamel shield under lacquer.
  mesh.material = new THREE.MeshPhysicalMaterial({ name: 'finish-badge', map: texture, metalness: 0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
  mesh.castShadow = false;
}

/** Prepares a loaded glTF scene: finishes, glowing headlights, fender shields, orientation and scale. */
export function prepareGltf(scene, { badgeTexture = null } = {}) {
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
  for (const [finish, make] of Object.entries(FINISHES)) {
    if (!groups[finish].length) continue;
    const material = make();
    groups[finish].forEach((i) => { meshes[i].material = material; });
  }
  [...groups.glass, ...groups.lens].forEach((i) => { meshes[i].castShadow = false; });
  const badges = groups.badge.map((i) => meshes[i]);

  let headlights = groups.headlights.map((i) => {
    const m = meshes[i];
    const mat = m.material.clone();
    // A lens is see-through either by its opacity or by its texture's alpha (gltf-transform's
    // palette keeps alpha in the map). Either way the lit lamp must read as an opaque glow, so the
    // map goes and opacity follows the intensity instead (see setHeadlights).
    mat.userData.lens = mat.transparent && (mat.opacity < 0.5 || Boolean(mat.map));
    if (mat.userData.lens) { mat.map = null; mat.color = new THREE.Color('#000000'); mat.opacity = 0; }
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
  // Without the shield texture an empty recess reads better than a blank shield.
  badges.forEach((m) => { if (badgeTexture) dressBadge(m, badgeTexture, root); else m.visible = false; });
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
export async function loadCar(url, {
  onProgress = () => {},
  dracoPath = '/draco/',
  fetcher = (u) => fetch(u, { method: 'HEAD' }),
  badge = () => import('./scudetto.js').then((m) => m.createScudettoTexture()),
} = {}) {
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
  const [gltf, badgeTexture] = await Promise.all([
    loader.loadAsync(url, (e) => { if (e.total) onProgress(Math.min(0.99, e.loaded / e.total)); }),
    Promise.resolve().then(badge).catch(() => null), // a missing shield only leaves the recess empty
  ]);
  onProgress(1);
  return prepareGltf(gltf.scene, { badgeTexture });
}
