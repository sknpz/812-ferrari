import * as THREE from 'three';

/**
 * The fender shield (scudetto): Modena yellow, the Italian tricolour across the top, the black
 * Prancing Horse and "S F" at the foot. Proportions follow the model's shield (about 1.19 : 1).
 * The horse is Ferrari's mark (see TRADEMARK_NOTICE in core/credits.js).
 */
export const SCUDETTO = {
  width: 512,
  height: 610,
  horseUrl: '/textures/prancing-horse.svg',
  horseAspect: 162 / 224, // the SVG's viewBox
  colors: { yellow: '#f6cf0f', green: '#009246', white: '#f4f5f0', red: '#ce2b37', ink: '#0a0a0a' },
  font: 'Anton',
};

/** Draws the shield on a 2D context. Pure drawing, so it can be tested with a recording context. */
export function drawScudetto(g, horse, { width, height, colors, horseAspect, font } = SCUDETTO) {
  g.fillStyle = colors.yellow;
  g.fillRect(0, 0, width, height);

  const band = height * 0.045;
  [colors.green, colors.white, colors.red].forEach((c, i) => {
    g.fillStyle = c;
    g.fillRect(0, i * band, width, band);
  });

  const horseH = height * 0.52;
  const horseW = horseH * horseAspect;
  if (horse) g.drawImage(horse, (width - horseW) / 2, height * 0.17, horseW, horseH);

  g.fillStyle = colors.ink;
  g.font = `400 ${Math.round(height * 0.15)}px ${font}, Impact, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  // High and inward enough to clear the shield's pointed foot.
  g.fillText('S', width * 0.34, height * 0.83);
  g.fillText('F', width * 0.66, height * 0.83);
}

/** Builds the shield texture in the browser. Resolves to null where there is no 2D canvas. */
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
    doc.fonts?.load(`400 ${Math.round(spec.height * 0.15)}px ${spec.font}`).catch(() => {}),
  ]);
  drawScudetto(g, horse, spec);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
