import '@fontsource/anton';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import './styles/main.css';

import { createStore } from './core/store.js';
import { createProgress } from './core/progress.js';
import { ASSETS, creditsText } from './core/credits.js';
import { mountGate } from './ui/gate.js';
import { mountMute } from './ui/mute.js';
import { createAudioEngine } from './audio/engine.js';
import { createStage, hasWebGL } from './scene/stage.js';

const MODEL_URL = '/models/812.glb';
const SAMPLES = { ignition: '/audio/ignition.mp3', idle: '/audio/idle.mp3' };

/** Streams a file and reports 0..1. A 404 counts as done (the car falls back to a placeholder). */
async function fetchWithProgress(url, onProgress) {
  const res = await fetch(url);
  if (res.status === 404) { onProgress(1); return null; }
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || 0;
  const reader = res.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.length;
    if (total) onProgress(Math.min(0.99, received / total));
  }
  onProgress(1);
  return new Blob(chunks).arrayBuffer();
}

const store = createStore();
const webgl = hasWebGL();
const isTest = new URLSearchParams(location.search).has('test');
const stage = webgl ? createStage(document.getElementById('stage'), { preserveDrawingBuffer: isTest }) : null;
stage?.start();
if (isTest) window.__stage = stage;
const progress = createProgress({ car: 3 });

const audio = createAudioEngine({ samples: SAMPLES });
audio.setMuted(store.isMuted());
mountMute(document.getElementById('mute'), { store, audio });

// Runs inside the gate's click handler, so the AudioContext is created in a user gesture.
store.subscribe(({ phase }) => {
  if (phase !== 'intro' || store.isMuted() || audio.isUnlocked()) return;
  audio.unlock().then(() => {
    audio.setMuted(false);
    audio.play('ignition'); // Task 8 moves this into the intro timeline
    setTimeout(() => audio.play('idle', { loop: true }), 1600);
  });
});

document.querySelector('#disclaimer .credits').textContent = creditsText(ASSETS);

mountGate(document.getElementById('gate'), {
  store,
  progress,
  hasWebGL: webgl,
  onRetry: () => location.reload(),
});

fetchWithProgress(MODEL_URL, (f) => progress.update('car', f)).catch((err) => progress.fail('car', err));
