import { describe, it, expect, vi } from 'vitest';
import { createStore } from '../../src/core/store.js';

function fakeStorage(init = {}) {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}

describe('store', () => {
  it('starts in loading, muted=false when storage empty', () => {
    const s = createStore(fakeStorage());
    expect(s.getPhase()).toBe('loading');
    expect(s.isMuted()).toBe(false);
  });

  it('muted reads "1" from f812:muted', () => {
    expect(createStore(fakeStorage({ 'f812:muted': '1' })).isMuted()).toBe(true);
  });

  it('setMuted(true) writes "1"', () => {
    const st = fakeStorage();
    createStore(st).setMuted(true);
    expect(st.data['f812:muted']).toBe('1');
  });

  it("gate→intro allowed, gate→scroll throws 'invalid transition gate→scroll'", () => {
    const s = createStore(fakeStorage());
    s.setPhase('gate');
    expect(() => s.setPhase('scroll')).toThrow('invalid transition gate→scroll');
    s.setPhase('intro');
    expect(s.getPhase()).toBe('intro');
  });

  it('error→loading allowed for retry', () => {
    const s = createStore(fakeStorage());
    s.setPhase('error');
    s.setPhase('loading');
    expect(s.getPhase()).toBe('loading');
  });

  it('subscribe is called on setPhase and setMuted; unsubscribe stops calls', () => {
    const s = createStore(fakeStorage());
    const fn = vi.fn();
    const off = s.subscribe(fn);
    s.setPhase('gate');
    s.setMuted(true);
    expect(fn).toHaveBeenCalledTimes(2);
    expect(fn).toHaveBeenLastCalledWith({ phase: 'gate', muted: true });
    off();
    s.setMuted(false);
    expect(fn).toHaveBeenCalledTimes(2);
  });
});
