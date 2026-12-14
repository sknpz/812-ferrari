import { describe, it, expect } from 'vitest';
import { backdropWidth } from '../../src/scene/backdrop.js';

describe('backdrop', () => {
  it('backdropWidth gives the world width covering a fraction of the view at a distance', () => {
    // fov 28°, aspect 16/9, 10 units away: visible width = 2*10*tan(14°)*16/9 ≈ 8.865
    expect(backdropWidth(10, 28, 16 / 9, 0.6)).toBeCloseTo(8.865 * 0.6, 2);
  });
});
