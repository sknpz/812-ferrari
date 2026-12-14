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
import { FEATURES } from './core/features.js';
import { createStage, hasWebGL, CAMERA_TARGET } from './scene/stage.js';
import { createBackdrop } from './scene/backdrop.js';
import { loadCar } from './scene/car.js';
import { buildIntroTimeline, bindChapterOneScroll } from './scene/intro.js';
import { createSmoothScroll, bindScrollLock } from './scroll/smooth.js';
import { mountChapterIndicator } from './ui/chapter-indicator.js';

const MODEL_URL = '/models/812.glb';
// Ogg Opus, not MP3: MP3 pads the start with silence, which would break the gapless ignition → idle
// handoff and the idle loop (Opus records its padding and decoders trim it).
const SAMPLES = { ignition: '/audio/ignition.ogg', idle: '/audio/idle.ogg' };

const store = createStore();
const webgl = hasWebGL();
const isTest = new URLSearchParams(location.search).has('test');
const stage = webgl ? createStage(document.getElementById('stage'), { preserveDrawingBuffer: isTest }) : null;
stage?.start();
if (isTest) window.__stage = stage;
const progress = createProgress({ car: 3, warmup: 1 });
if (!webgl) progress.update('warmup', 1);

// With sound switched off (FEATURES.sound) nothing is created: a silent stand-in takes the intro's cues.
const SILENT = { play() {}, setMuted() {}, isUnlocked: () => false, unlock: async () => {} };
const audio = FEATURES.sound ? createAudioEngine({ samples: SAMPLES }) : SILENT;
const muteButton = document.getElementById('mute');
if (FEATURES.sound) {
  audio.setMuted(store.isMuted());
  mountMute(muteButton, { store, audio });

  // Runs inside the gate's click handler, so the AudioContext is created in a user gesture.
  store.subscribe(({ phase }) => {
    if (phase !== 'intro' || store.isMuted() || audio.isUnlocked()) return;
    audio.unlock().then(() => {
      audio.setMuted(false);
    });
  });
} else {
  muteButton.hidden = true;
}

document.querySelector('#disclaimer .credits').textContent = creditsText(ASSETS);

mountGate(document.getElementById('gate'), {
  store,
  progress,
  hasWebGL: webgl,
  sound: FEATURES.sound,
  onRetry: () => location.reload(),
});

const smooth = createSmoothScroll();
bindScrollLock(store, smooth);
const indicator = mountChapterIndicator(document.getElementById('chapter-indicator'));
const overlay = {
  backdrop: stage ? createBackdrop(stage, CAMERA_TARGET) : null,
  title: document.querySelector('.ch1-title'),
  line: document.querySelector('.ch1-line'),
};

if (stage) {
  const carReady = loadCar(MODEL_URL, { onProgress: (f) => progress.update('car', f) })
    .then(async (car) => {
      stage.add(car.root);
      if (isTest) window.__car = car;
      await stage.warmUp();
      progress.update('warmup', 1);
      return car;
    });
  carReady.catch((err) => progress.fail('car', err));

  store.subscribe(({ phase }) => {
    if (phase === 'intro') carReady.then((car) => buildIntroTimeline({ stage, car, audio, overlay, store }));
    if (phase === 'scroll') bindChapterOneScroll({ stage, overlay, indicator });
  });
}
