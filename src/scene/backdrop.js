import * as THREE from 'three';

const DISTANCE_BEHIND = 7; // world units behind the car, along the view direction
const VIEW_FRACTION = 0.6; // "812" spans ~60% of the viewport width
const COLOR = '#1A1A1A';

/** World width that covers `frac` of the view width at `distance` from a perspective camera. */
export function backdropWidth(distance, fovDeg, aspect, frac) {
  return 2 * distance * Math.tan(THREE.MathUtils.degToRad(fovDeg) / 2) * aspect * frac;
}

function drawText(canvas) {
  const g = canvas.getContext('2d');
  g.clearRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = '#fff';
  g.font = `400 ${canvas.height * 0.92}px Anton`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('812', canvas.width / 2, canvas.height * 0.54);
}

/**
 * The giant dim "812" behind the car, rendered in the scene so it sits behind the car,
 * under the same vignette and grain. Billboarded to the camera every frame.
 * Animate `mesh.position.y` via `offset.y` (world units) and `material.opacity`.
 */
export function createBackdrop(stage, target) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  drawText(canvas);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  document.fonts?.load('400 200px Anton').then(() => { drawText(canvas); texture.needsUpdate = true; });

  const material = new THREE.MeshBasicMaterial({
    map: texture, color: COLOR, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), material);
  mesh.renderOrder = -1;
  stage.add(mesh);

  const offset = { y: 0 };
  const dir = new THREE.Vector3();
  stage.onTick(() => {
    const cam = stage.camera;
    dir.subVectors(target, cam.position).normalize();
    const dist = cam.position.distanceTo(target) + DISTANCE_BEHIND;
    mesh.position.copy(cam.position).addScaledVector(dir, dist);
    mesh.position.y += offset.y;
    mesh.quaternion.copy(cam.quaternion);
    const w = backdropWidth(dist, cam.fov, cam.aspect, VIEW_FRACTION);
    mesh.scale.set(w / 2, w / 2, 1);
  });

  return { mesh, material, offset };
}
