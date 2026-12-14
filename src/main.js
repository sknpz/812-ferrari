import '@fontsource/anton';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import './styles/main.css';

import { createStore } from './core/store.js';
import { createProgress } from './core/progress.js';
import { ASSETS, creditsText } from './core/credits.js';
import { mountGate } from './ui/gate.js';

const MODEL_URL = '/models/812.glb';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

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
const progress = createProgress({ car: 3 });

document.querySelector('#disclaimer .credits').textContent = creditsText(ASSETS);

mountGate(document.getElementById('gate'), {
  store,
  progress,
  hasWebGL: hasWebGL(),
  onRetry: () => location.reload(),
});

fetchWithProgress(MODEL_URL, (f) => progress.update('car', f)).catch((err) => progress.fail('car', err));
