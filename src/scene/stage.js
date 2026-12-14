import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const CAMERA_START = new THREE.Vector3(4.8, 1.1, 6.2);
export const CAMERA_TARGET = new THREE.Vector3(0, 0.5, 0);

export function computeViewport(w, h, maxDpr = 2, devicePixelRatio = globalThis.devicePixelRatio || 1) {
  const width = Math.max(1, Math.floor(w));
  const height = Math.max(1, Math.floor(h));
  return { width, height, dpr: Math.min(devicePixelRatio, maxDpr), aspect: width / height };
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
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // car and key light are static: re-render shadows only on demand

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#070707');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.15;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.copy(CAMERA_START);
  camera.lookAt(CAMERA_TARGET);

  const spot = new THREE.SpotLight('#ffffff', 60, 20, 0.45, 0.8, 1.6);
  spot.position.set(0, 7, 0);
  spot.target.position.set(0, 0, 0);
  spot.castShadow = true;
  spot.shadow.mapSize.set(2048, 2048);
  spot.shadow.bias = -0.0002;
  scene.add(spot, spot.target);

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(14, 96),
    new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.35, metalness: 0, alphaMap: radialAlphaTexture(), transparent: true }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.6, 0.4, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(VignetteGrainShader);
  composer.addPass(finish);

  const loop = createLoop();
  loop.onTick((dt, t) => {
    finish.uniforms.uTime.value = t;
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
    scene, camera, renderer, composer, spot, bloom,
    add: (obj) => { scene.add(obj); renderer.shadowMap.needsUpdate = true; },
    refreshShadows: () => { renderer.shadowMap.needsUpdate = true; },
    /** Compiles every material for the current scene so nothing stalls on first sight. */
    warmUp: () => renderer.compileAsync(scene, camera),
    onTick: loop.onTick,
    start: loop.start,
    stop: loop.stop,
    resize,
  };
}
