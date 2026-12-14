const MUTE_KEY = 'f812:muted';

const TRANSITIONS = {
  loading: ['gate', 'error'],
  error: ['loading'],
  gate: ['intro'],
  intro: ['scroll'],
  scroll: [],
};

/** @typedef {'loading'|'gate'|'intro'|'scroll'|'error'} Phase */

export function createStore(storage = globalThis.localStorage) {
  let phase = 'loading';
  let muted = storage?.getItem(MUTE_KEY) === '1';
  const subs = new Set();

  const state = () => ({ phase, muted });
  const emit = () => subs.forEach((fn) => fn(state()));

  return {
    getPhase: () => phase,
    setPhase(next) {
      if (!TRANSITIONS[phase]?.includes(next)) throw new Error(`invalid transition ${phase}→${next}`);
      phase = next;
      emit();
    },
    isMuted: () => muted,
    setMuted(m) {
      muted = Boolean(m);
      storage?.setItem(MUTE_KEY, muted ? '1' : '0');
      emit();
    },
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
  };
}
