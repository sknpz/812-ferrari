import * as THREE from 'three';

/**
 * The fender shield (scudetto): Modena yellow, the Italian tricolour across the top, the black
 * Prancing Horse, "S F" at the foot and a black border on the shield's edge. Proportions follow
 * the model's shield (about 1.19 : 1). On screen it is only ~20–30 px tall, so everything is drawn
 * bold enough to survive that reduction. The horse is Ferrari's mark (see TRADEMARK_NOTICE).
 */
export const SCUDETTO = {
  width: 1024,
  height: 1220,
  horseUrl: '/textures/prancing-horse.svg',
  horseAspect: 162 / 224, // the SVG's viewBox
  colors: { yellow: '#f8d000', green: '#009246', white: '#f4f5f0', red: '#ce2b37', ink: '#080808' },
  font: 'Anton',
};

/**
 * Draws the shield on a 2D context. `outline` is the part's silhouette as UV segments
 * [u1, v1, u2, v2] (v up); without it the border is skipped. Pure drawing, testable with a
 * recording context.
 */
export function drawScudetto(g, horse, { width, height, colors, horseAspect, font } = SCUDETTO, outline = null) {
  g.fillStyle = colors.yellow;
  g.fillRect(0, 0, width, height);

  const band = height * 0.05;
  [colors.green, colors.white, colors.red].forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, i * band, width, band);
  });

  const horseH = height * 0.57;
  const horseW = horseH * horseAspect;
  if (horse) g.drawImage(horse, (width - horseW) / 2, height * 0.185, horseW, horseH);

  g.fillStyle = colors.ink;
  g.font = `400 ${Math.round(height * 0.17)}px ${font}, Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  // High and inward enough to clear the shield's pointed foot.
  g.fillText('S', width * 0.33, height * 0.85);
  g.fillText('F', width * 0.67, height * 0.85);

  if (outline?.length) {
    // Centred on the edge, so half the stroke lands outside the part and is never seen.
    g.strokeStyle = colors.ink;
    g.lineWidth = width * 0.075;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    g.beginPath();
    for (const [u1, v1, u2, v2] of outline) {
      g.moveTo(u1 * width, (1 - v1) * height);
      g.lineTo(u2 * width, (1 - v2) * height);
    }
    g.stroke();
  }
}

/**
 * Builds the shield texture in the browser. Resolves to null where there is no 2D canvas.
 * texture.userData.setOutline(segments) redraws it with the border once the part is known.
 */
export async function createScudettoTexture({ doc = globalThis.document, spec = SCUDETTO } = {}) {
  const canvas = doc?.createElement('canvas');
  const g = canvas?.getContext?.('2d');
  if (!g) return null;
  canvas.width = spec.width;
  canvas.height = spec.height;

  const horse = new Image();
  horse.src = spec.horseUrl;
  await Promise.all([
    horse.decode(),
    doc.fonts?.load(`400 ${Math.round(spec.height * 0.17)}px ${spec.font}`).catch(() => {}),
  ]);
  drawScudetto(g, horse, spec);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 16; // clamped by the GPU; the shield is seen at a slant
  texture.userData.setOutline = (outline) => {
    drawScudetto(g, horse, spec, outline);
    texture.needsUpdate = true;
  };
  return texture;
}
