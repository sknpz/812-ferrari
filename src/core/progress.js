const clamp01 = (n) => Math.min(1, Math.max(0, Number(n) || 0));

/** Weighted, monotonic load progress across named assets. */
export function createProgress(weights) {
  const ids = Object.keys(weights);
  const total = ids.reduce((s, id) => s + weights[id], 0) || 1;
  const fractions = Object.fromEntries(ids.map((id) => [id, 0]));
  const failed = new Set();
  const subs = new Set();

  const value = () => ids.reduce((s, id) => s + fractions[id] * weights[id], 0) / total;
  const emit = () => {
    const snapshot = { value: value(), failed: [...failed] };
    subs.forEach((fn) => fn(snapshot));
  };

  return {
    update(id, fraction) {
      if (!(id in fractions)) return;
      fractions[id] = Math.max(fractions[id], clamp01(fraction));
      emit();
    },
    fail(id, _err) {
      failed.add(id);
      emit();
    },
    value,
    onChange(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
