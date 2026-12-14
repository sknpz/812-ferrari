import { describe, it, expect } from 'vitest';
import { ASSETS, TRADEMARK_NOTICE, validateAssets, creditsText } from '../../src/core/credits.js';

const base = { path: '/x', author: 'Someone', sourceUrl: 'https://example.com', optional: false };

describe('credits', () => {
  it("validateAssets rejects license 'CC-BY-SA-4.0' and missing author", () => {
    const errs = validateAssets([
      { ...base, id: 'model', license: 'CC-BY-SA-4.0' },
      { ...base, id: 'snd', license: 'CC0-1.0', author: '' },
    ]);
    expect(errs).toHaveLength(2);
    expect(errs[0]).toMatch(/model/);
    expect(errs[1]).toMatch(/snd/);
  });

  it('validateAssets accepts CC0-1.0, CC-BY-3.0, CC-BY-4.0, CC-BY-NC-4.0', () => {
    expect(validateAssets(['CC0-1.0', 'CC-BY-3.0', 'CC-BY-4.0', 'CC-BY-NC-4.0'].map((license, i) => ({ ...base, id: `a${i}`, license })))).toEqual([]);
  });

  it('every shipped recording is credited', () => {
    const audio = ASSETS.filter((a) => a.path.startsWith('/audio/'));
    expect(audio.map((a) => a.path).sort()).toEqual(['/audio/idle.flac', '/audio/ignition.flac']);
    expect(validateAssets(audio)).toEqual([]);
  });

  it('creditsText ends with the trademark notice for the badge', () => {
    const t = creditsText(ASSETS);
    expect(t).toContain(TRADEMARK_NOTICE);
    expect(TRADEMARK_NOTICE).toMatch(/Ferrari S\.p\.A\./);
  });

  it('OFL-1.1 accepted only for font-*', () => {
    expect(validateAssets([{ ...base, id: 'font-anton', license: 'OFL-1.1' }])).toEqual([]);
    expect(validateAssets([{ ...base, id: 'model', license: 'OFL-1.1' }])).toHaveLength(1);
  });

  it('creditsText includes author and license of each asset', () => {
    const t = creditsText([{ ...base, id: 'model', label: '3D model', author: 'Jane', license: 'CC-BY-4.0' }]);
    expect(t).toContain('Jane');
    expect(t).toContain('CC-BY-4.0');
  });
});
