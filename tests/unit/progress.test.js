import { describe, it, expect, vi } from 'vitest';
import { createProgress } from '../../src/core/progress.js';

describe('progress', () => {
  it('value is weighted: {car:3, audio:1}, update car 1 → 0.75', () => {
    const p = createProgress({ car: 3, audio: 1 });
    p.update('car', 1);
    expect(p.value()).toBeCloseTo(0.75);
  });

  it('fraction clamped to [0,1]', () => {
    const p = createProgress({ car: 1 });
    p.update('car', 4);
    expect(p.value()).toBe(1);
    const q = createProgress({ car: 1 });
    q.update('car', -2);
    expect(q.value()).toBe(0);
  });

  it('value never decreases when an update reports a lower fraction', () => {
    const p = createProgress({ car: 1 });
    p.update('car', 0.6);
    p.update('car', 0.2);
    expect(p.value()).toBeCloseTo(0.6);
  });

  it("fail('car') lists 'car' in failed", () => {
    const p = createProgress({ car: 1, audio: 1 });
    const fn = vi.fn();
    p.onChange(fn);
    p.fail('car', new Error('404'));
    expect(fn).toHaveBeenLastCalledWith({ value: 0, failed: ['car'] });
  });

  it('onChange fires with value on update', () => {
    const p = createProgress({ car: 1 });
    const fn = vi.fn();
    p.onChange(fn);
    p.update('car', 0.5);
    expect(fn).toHaveBeenLastCalledWith({ value: 0.5, failed: [] });
  });
});
