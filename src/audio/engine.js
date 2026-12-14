import { createV12Synth } from './v12synth.js';

const MUTE_FADE = 0.3;

/**
 * Web Audio playback. Uses recordings when they load, otherwise the V12 synth.
 * unlock() must be called from a user gesture.
 */
export function createAudioEngine({
  samples = {},
  ctxFactory = () => new AudioContext(),
  doc = globalThis.document,
  fetcher = (url) => fetch(url),
} = {}) {
  let ctx = null;
  let master = null;
  let synth = null;
  let muted = false;
  const buffers = {};
  const sources = {};

  async function loadSamples() {
    await Promise.all(
      Object.entries(samples).map(async ([name, url]) => {
        try {
          const res = await fetcher(url);
          if (!res.ok) return;
          buffers[name] = await ctx.decodeAudioData(await res.arrayBuffer());
        } catch {
          // missing or undecodable: the synth covers it
        }
      }),
    );
  }

  function playSynth(name) {
    if (!synth) {
      synth = createV12Synth(ctx);
      synth.output.connect(master);
    }
    if (name === 'ignition') {
      synth.stop();
      synth.start(900);
      synth.setRpm(3000, 0.6);
      synth.setRpm(1000, 1.0, 0.6);
    } else if (name === 'idle') {
      if (synth.isRunning()) synth.setRpm(1000, 0.5);
      else synth.start(1000);
    }
  }

  // Audio-clock time at which the ignition recording ends. The idle recording continues
  // the same take, so it is scheduled there sample-accurately instead of on the intro's
  // (main-thread) timing, which would leave a gap or an overlap.
  let ignitionEnd = 0;

  function playBuffer(name, loop) {
    sources[name]?.stop();
    const src = ctx.createBufferSource();
    src.buffer = buffers[name];
    src.loop = loop;
    src.connect(master);
    const at = name === 'idle' ? Math.max(ctx.currentTime, ignitionEnd) : ctx.currentTime;
    src.start(at);
    if (name === 'ignition') ignitionEnd = at + buffers.ignition.duration;
    sources[name] = src;
    if (name === 'idle') synth?.stop();
  }

  const onVisibility = () => {
    if (!ctx) return;
    if (doc.hidden) engine.suspend();
    else engine.resume();
  };
  doc?.addEventListener('visibilitychange', onVisibility);

  const engine = {
    get _master() { return master; },
    isUnlocked: () => Boolean(ctx),
    async unlock() {
      if (ctx) return;
      ctx = ctxFactory();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ctx.destination);
      const loading = loadSamples();
      await ctx.resume();
      await loading;
    },
    play(name, { loop = false } = {}) {
      if (!ctx) return;
      if (buffers[name]) playBuffer(name, loop);
      else playSynth(name);
    },
    setMuted(m) {
      muted = Boolean(m);
      if (!master) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(muted ? 0 : 1, now + MUTE_FADE);
    },
    suspend: async () => { if (ctx) await ctx.suspend(); },
    resume: async () => { if (ctx) await ctx.resume(); },
  };
  return engine;
}
