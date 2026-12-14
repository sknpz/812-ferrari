import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { createContactShadow } from './contactShadow.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const CAMERA_START = new THREE.Vector3(4.8, 1.1, 6.2);
export const CAMERA_TARGET = new THREE.Vector3(0, 0.5, 0);

/** Key light (overhead area light) once the studio is lit (the intro ramps it from 0). */
export const KEY_INTENSITY = 5;

/** Environment strength once the studio is lit (the intro ramps it from 0). */
export const ENV_INTENSITY = 0.9;

/**
 * A black photo studio with softboxes, used only as the reflection environment. The light panels
 * are what the clear coat mirrors: one big overhead box above the key light, a long strip along each
 * flank (the horizontal highlight lines of studio car shots) and two narrow rim strips. Black walls
 * keep the "noir" look: almost no fill, only reflections.
 */
export function createStudioScene() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#000000');
  const panel = (w, h, strength, [x, y, z], [rx, ry, rz]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(strength), side: THREE.DoubleSide }),
    );
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.name = 'softbox';
    scene.add(m);
    return m;
  };
  // Wide, moderate panels: thin hot strips would trace every imperfection of the model's normals.
  panel(5, 2.4, 3, [0, 5.5, 0], [Math.PI / 2, 0, 0]); // overhead (matches the key light)
  panel(8, 0.9, 3.2, [0, 2.3, 4.5], [0, 0, 0]); // flank strip, camera side
  panel(8, 0.9, 1.8, [0, 2.3, -4.5], [0, 0, 0]); // flank strip, far side
  panel(0.6, 3, 2, [-5.5, 1.8, 2.5], [0, Math.PI / 2, 0]); // rear rim
  panel(0.6, 3, 1.4, [5.5, 1.8, -2.5], [0, Math.PI / 2, 0]); // front rim
  return scene;
}

/** Render scale floor: low-DPR screens are supersampled so small details (the shield) stay crisp. */
export const MIN_RENDER_SCALE = 1.5;

export function computeViewport(w, h, maxDpr = 2, devicePixelRatio = globalThis.devicePixelRatio || 1) {
  const width = Math.max(1, Math.floor(w));
  const height = Math.max(1, Math.floor(h));
  return { width, height, dpr: Math.min(Math.max(devicePixelRatio, MIN_RENDER_SCALE), maxDpr), aspect: width / height };
}

export function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

/** requestAnimationFrame loop that pauses while the tab is hidden. Ticks get (dt, t) in seconds. */
export function createLoop({
  raf = (fn) => requestAnimationFrame(fn),
  caf = (id) => cancelAnimationFrame(id),
  doc = globalThis.document,
} = {}) {
  const ticks = new Set();
  let wanted = false;
  let id = null;
  let last = null;

  const frame = (ms) => {
    const t = ms / 1000;
    const dt = last == null ? 0 : Math.min(0.1, t - last);
    last = t;
    ticks.forEach((fn) => fn(dt, t));
    id = raf(frame);
  };
  const run = () => { if (id == null) { last = null; id = raf(frame); } };
  const halt = () => { if (id != null) { caf(id); id = null; } };

  doc?.addEventListener('visibilitychange', () => {
    if (doc.hidden) halt();
    else if (wanted) run();
  });

  return {
    onTick: (fn) => { ticks.add(fn); return () => ticks.delete(fn); },
    start() { wanted = true; if (!doc?.hidden) run(); },
    stop() { wanted = false; halt(); },
  };
}

const VignetteGrainShader = {
  uniforms: {
    tDiffuse: { value: null },
    uVignette: { value: 0.35 },
    uGrain: { value: 0.06 },
    uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uVignette, uGrain, uTime;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float d = distance(vUv, vec2(0.5));
      c.rgb *= 1.0 - uVignette * smoothstep(0.25, 0.85, d);
      c.rgb += (hash(vUv * 1000.0 + uTime) - 0.5) * uGrain;
      gl_FragColor = c;
    }`,
};

function radialAlphaTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.45, '#fff');
  grad.addColorStop(1, '#000');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createStage(canvas, { preserveDrawingBuffer = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer });
  // Khronos PBR Neutral keeps saturated reds red; ACES shifts them toward orange and flattens them.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070707');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(createStudioScene(), 0.04).texture;
  scene.environmentIntensity = ENV_INTENSITY;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.copy(CAMERA_START);
  camera.lookAt(CAMERA_TARGET);

  // Key light: an overhead softbox (area light), the same panel the clear coat reflects. A point-like
  // spotlight left pin-prick highlights that bloomed into dots and jumped between facets as the
  // camera orbited. Area lights cast no shadow map, hence the baked contact shadow below.
  RectAreaLightUniformsLib.init();
  const key = new THREE.RectAreaLight('#ffffff', KEY_INTENSITY, 5.2, 2.4);
  key.position.set(0, 4.2, 0);
  key.lookAt(0, 0, 0);
  scene.add(key);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 96),
    new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.35, metalness: 0, alphaMap: radialAlphaTexture(), transparent: true }),
  );
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const shadow = createContactShadow(renderer);
  scene.add(shadow.group);
  let shadowDirty = false;

  // 4× MSAA on the composer's buffers: without it the post-processing chain renders aliased,
  // whatever the canvas' own antialias flag says (jagged edges, crawling badge outline).
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  // Restrained: only the headlights should bloom, without washing over the nose.
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.3, 0.92);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(VignetteGrainShader);
  composer.addPass(finish);

  const loop = createLoop();
  loop.onTick((dt, t) => {
    finish.uniforms.uTime.value = t;
    if (shadowDirty) { shadow.bake(scene, [floor]); shadowDirty = false; }
    composer.render(dt);
  });

  function resize(w = window.innerWidth, h = window.innerHeight) {
    const v = computeViewport(w, h);
    renderer.setPixelRatio(v.dpr);
    renderer.setSize(v.width, v.height, false);
    composer.setPixelRatio(v.dpr);
    composer.setSize(v.width, v.height);
    camera.aspect = v.aspect;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', () => resize());
  resize();

  return {
    scene, camera, renderer, composer, key, bloom,
    add: (obj) => { scene.add(obj); shadowDirty = true; },
    /** Re-bakes the contact shadow on the next frame (call after moving the car). */
    refreshShadows: () => { shadowDirty = true; },
    /** Compiles every material for the current scene so nothing stalls on first sight. */
    warmUp: () => renderer.compileAsync(scene, camera),
    onTick: loop.onTick,
    start: loop.start,
    stop: loop.stop,
    resize,
  };
}
