// Minimal recording stand-in for the Web Audio API, for unit tests only.
function param(value = 0) {
  const calls = [];
  return {
    value, calls,
    setValueAtTime(v, t) { calls.push(['set', v, t]); this.value = v; },
    linearRampToValueAtTime(v, t) { calls.push(['linear', v, t]); this.value = v; },
    exponentialRampToValueAtTime(v, t) { calls.push(['exp', v, t]); this.value = v; },
    setTargetAtTime(v, t, c) { calls.push(['target', v, t, c]); this.value = v; },
    cancelScheduledValues(t) { calls.push(['cancel', t]); },
  };
}

export function createFakeAudioContext() {
  const nodes = [];
  const node = (kind, params = {}) => {
    const n = {
      kind, started: false, stopped: false, connections: [],
      connect(d) { this.connections.push(d); return d; },
      disconnect() { this.connections = []; },
      start(when = 0) { this.started = true; this.startAt = when; },
      stop() { this.stopped = true; },
      ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, param(v)])),
    };
    nodes.push(n);
    return n;
  };
  const ctx = {
    nodes, currentTime: 0, state: 'running', destination: { type: 'destination' },
    suspend: async () => { ctx.state = 'suspended'; ctx.suspendCalls = (ctx.suspendCalls ?? 0) + 1; },
    resume: async () => { ctx.state = 'running'; ctx.resumeCalls = (ctx.resumeCalls ?? 0) + 1; },
    createGain: () => node('gain', { gain: 1 }),
    createOscillator: () => Object.assign(node('oscillator', { frequency: 440, detune: 0 }), { type: 'sine' }),
    createBiquadFilter: () => Object.assign(node('biquad', { frequency: 350, Q: 1, gain: 0 }), { type: 'lowpass' }),
    createWaveShaper: () => Object.assign(node('waveshaper'), { curve: null }),
    createBufferSource: () => Object.assign(node('buffersource', { playbackRate: 1 }), { buffer: null, loop: false }),
    createBuffer: (ch, len, rate) => ({ length: len, sampleRate: rate, getChannelData: () => new Float32Array(len) }),
    decodeAudioData: async (buf) => ({ decoded: buf, duration: buf.duration ?? 1 }),
    sampleRate: 44100,
  };
  return ctx;
}
