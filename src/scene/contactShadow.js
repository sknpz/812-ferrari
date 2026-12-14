import * as THREE from 'three';
import { HorizontalBlurShader } from 'three/examples/jsm/shaders/HorizontalBlurShader.js';
import { VerticalBlurShader } from 'three/examples/jsm/shaders/VerticalBlurShader.js';

/**
 * Soft contact shadow under the car (after three.js' webgl_shadow_contact example).
 * The area key light casts no shadows, so the shadow is rendered once from below into a
 * blurred texture laid on the floor. The car never moves, so bake() runs only when the scene
 * changes: no per-frame cost.
 */
export function createContactShadow(renderer, { width = 7, depth = 3.6, height = 1.3, blur = 3, darkness = 1.6, opacity = 0.92, size = 1024 } = {}) {
  const group = new THREE.Group();
  group.name = 'contact-shadow';
  group.position.y = 0.003;

  const target = new THREE.WebGLRenderTarget(size, size);
  target.texture.generateMipmaps = false;
  const blurTarget = new THREE.WebGLRenderTarget(size, size);
  blurTarget.texture.generateMipmaps = false;

  const geometry = new THREE.PlaneGeometry(width, depth).rotateX(Math.PI / 2);
  const plane = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ map: target.texture, opacity, transparent: true, depthWrite: false }));
  plane.renderOrder = 1;
  plane.scale.y = -1; // the texture is seen from below
  group.add(plane);

  const blurPlane = new THREE.Mesh(geometry);
  blurPlane.visible = false;
  group.add(blurPlane);

  const camera = new THREE.OrthographicCamera(-width / 2, width / 2, depth / 2, -depth / 2, 0, height);
  camera.rotation.x = Math.PI / 2; // looks up
  group.add(camera);

  const depthMaterial = new THREE.MeshDepthMaterial();
  depthMaterial.userData.darkness = { value: darkness };
  depthMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.darkness = depthMaterial.userData.darkness;
    shader.fragmentShader = `uniform float darkness;\n${shader.fragmentShader.replace(
      'gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );',
      'gl_FragColor = vec4( vec3( 0.0 ), ( 1.0 - fragCoordZ ) * darkness );',
    )}`;
  };
  depthMaterial.depthTest = false;
  depthMaterial.depthWrite = false;

  const hBlur = new THREE.ShaderMaterial(HorizontalBlurShader);
  const vBlur = new THREE.ShaderMaterial(VerticalBlurShader);
  hBlur.depthTest = vBlur.depthTest = false;

  function blurPass(amount) {
    blurPlane.visible = true;
    blurPlane.material = hBlur;
    hBlur.uniforms.tDiffuse.value = target.texture;
    hBlur.uniforms.h.value = amount / 256;
    renderer.setRenderTarget(blurTarget);
    renderer.render(blurPlane, camera);
    blurPlane.material = vBlur;
    vBlur.uniforms.tDiffuse.value = blurTarget.texture;
    vBlur.uniforms.v.value = amount / 256;
    renderer.setRenderTarget(target);
    renderer.render(blurPlane, camera);
    blurPlane.visible = false;
  }

  /** Renders the occluders (everything visible except `hide`) from below and blurs the result. */
  function bake(scene, hide = []) {
    const hidden = [plane, ...hide].filter((o) => o.visible);
    hidden.forEach((o) => { o.visible = false; });
    const { background } = scene;
    scene.background = null;
    scene.overrideMaterial = depthMaterial;
    const clearAlpha = renderer.getClearAlpha();
    const toneMapping = renderer.toneMapping;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearAlpha(0);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    blurPass(blur);
    blurPass(blur * 0.4); // a second, finer pass removes the banding of the first
    renderer.setRenderTarget(null);
    renderer.setClearAlpha(clearAlpha);
    renderer.toneMapping = toneMapping;
    scene.background = background;
    hidden.forEach((o) => { o.visible = true; });
  }

  return { group, plane, bake };
}
