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
import { loadCar } from './scene/car.js';

const MODEL_URL = '/models/812.glb';
const SAMPLES = { ignition: '/audio/ignition.mp3', idle: '/audio/idle.mp3' };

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

let car = null;
if (stage) {
  loadCar(MODEL_URL, { onProgress: (f) => progress.update('car', f) })
    .then((c) => {
      car = c;
      stage.add(c.root);
      if (isTest) window.__car = c;
    })
    .catch((err) => progress.fail('car', err));
}
