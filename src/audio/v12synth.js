// Procedural V12 used when no recording is available.
// A four-stroke V12 fires 6 times per crankshaft revolution: f = rpm / 60 * 6.
const firingHz = (rpm) => (rpm / 60) * 6;
const HARMONICS = [
  { mul: 1, gain: 1 },
  { mul: 0.5, gain: 0.5 },
  { mul: 2, gain: 0.25 },
];

function softClipCurve(amount = 2.5, n = 1024) {
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(amount * x) / Math.tanh(amount);
  }
  return curve;
}

export function createV12Synth(ctx) {
  const output = ctx.createGain();
  output.gain.value = 0.22;

  const mix = ctx.createGain();
  const shaper = ctx.createWaveShaper();
  shaper.curve = softClipCurve();
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.Q.value = 0.8;
  mix.connect(shaper).connect(lowpass).connect(output);

  let oscs = [];
  let noise = null;
  let running = false;

  function buildNoise() {
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 1500;
    const g = ctx.createGain();
    g.gain.value = 0.08;
    src.connect(band).connect(g).connect(output);
    return src;
  }

  return {
    output,
    isRunning: () => running,
    start(rpm) {
      if (running) return;
      const f = firingHz(rpm);
      oscs = HARMONICS.map(({ mul, gain }) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f * mul;
        const g = ctx.createGain();
        g.gain.value = gain;
        o.connect(g).connect(mix);
        o.start();
        return { o, mul };
      });
      lowpass.frequency.value = f * 8;
      noise = buildNoise();
      noise.start();
      running = true;
    },
    /** Ramp to rpm over rampSec, starting `delaySec` from now. */
    setRpm(rpm, rampSec, delaySec = 0) {
      if (!running) return;
      const t0 = ctx.currentTime + delaySec;
      const f = firingHz(rpm);
      for (const { o, mul } of oscs) o.frequency.linearRampToValueAtTime(f * mul, t0 + rampSec);
      lowpass.frequency.linearRampToValueAtTime(f * 8, t0 + rampSec);
    },
    stop() {
      if (!running) return;
      oscs.forEach(({ o }) => o.stop());
      noise?.stop();
      oscs = [];
      noise = null;
      running = false;
    },
  };
}
