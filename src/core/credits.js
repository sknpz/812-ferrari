// Sonniss-GDC-2.0: royalty-free use in published projects, no attribution required; the raw files
// may not be redistributed as sound effects, so only trimmed, lossy-encoded clips ship.
const ALLOWED = ['CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'CC-BY-NC-4.0', 'Sonniss-GDC-2.0'];
const SONNISS_812 = 'https://sonniss.com/product/ferrari-812-superfast-2018/';
const FONT_ONLY = ['OFL-1.1'];

/** Every third-party asset shipped with the site. Licenses are checked by validateAssets. */
export const ASSETS = [
  { id: 'model-812', label: '"2017 Cavallo 812 Superfast" 3D model', path: '/models/812.glb', author: 'DisneyCars (sketchfab.com/supercarmodels)', sourceUrl: 'https://sketchfab.com/3d-models/2017-cavallo-812-superfast-78af4b539c7e46e5b19fe7e5a7c33902', license: 'CC-BY-4.0', optional: false },
  { id: 'audio-ignition', label: 'Ferrari 812 Superfast 2018 engine start (trimmed)', path: '/audio/ignition.ogg', author: 'Pole Position Production, Sonniss GDC 2020 Game Audio Bundle', sourceUrl: SONNISS_812, license: 'Sonniss-GDC-2.0', optional: true },
  { id: 'audio-idle', label: 'Ferrari 812 Superfast 2018 idle (trimmed loop)', path: '/audio/idle.ogg', author: 'Pole Position Production, Sonniss GDC 2020 Game Audio Bundle', sourceUrl: SONNISS_812, license: 'Sonniss-GDC-2.0', optional: true },
  { id: 'font-anton', label: 'Anton typeface', path: '@fontsource/anton', author: 'Vernon Adams', sourceUrl: 'https://fonts.google.com/specimen/Anton', license: 'OFL-1.1', optional: false },
  { id: 'font-inter', label: 'Inter typeface', path: '@fontsource/inter', author: 'Rasmus Andersson', sourceUrl: 'https://rsms.me/inter/', license: 'OFL-1.1', optional: false },
];

/**
 * The fender shield (Prancing Horse on the Scuderia shield) is not a licensed asset: it is
 * Ferrari's trademark, shown on the car only to depict it accurately. It is kept out of
 * ASSETS on purpose, so the license check stays strict, and credited here instead.
 */
export const TRADEMARK_NOTICE = 'The Prancing Horse and the shield on the fenders are trademarks of Ferrari S.p.A., shown on the car for identification only.';

export function validateAssets(list) {
  const errors = [];
  for (const a of list) {
    const allowed = a.id.startsWith('font-') ? [...ALLOWED, ...FONT_ONLY] : ALLOWED;
    if (!allowed.includes(a.license)) errors.push(`${a.id}: license "${a.license}" not allowed`);
    if (!a.author) errors.push(`${a.id}: missing author`);
  }
  return errors;
}

export function creditsText(list) {
  return [...list.map((a) => `${a.label ?? a.id} — ${a.author} (${a.license})`), TRADEMARK_NOTICE].join('\n');
}
