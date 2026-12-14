const EXIT_MS = 900;
const NO_WEBGL = 'This experience needs WebGL. Try a recent desktop Chrome.';
const FAILED = 'Failed to load. Retry';

/**
 * Entry screen: real load progress, sound choice, error/retry.
 * Leaves with a clip-path wipe once the phase becomes 'intro'.
 */
export function mountGate(root, { store, progress, onRetry, hasWebGL, sound = true }) {
  const $ = (s) => root.querySelector(s);
  if (!sound) {
    // No sound to offer: one plain "Enter" (it keeps the silent button's id and behaviour).
    $('#gate-sound')?.remove();
    $('#gate-silent').textContent = 'Enter';
  }
  const soundBtn = $('#gate-sound') ?? { disabled: true, addEventListener() {}, removeEventListener() {} };
  const silentBtn = $('#gate-silent');
  const counter = $('#gate-progress');
  const fill = $('.gate-bar-fill');
  const error = $('#gate-error');

  const showError = (text) => {
    error.textContent = text;
    error.hidden = false;
  };

  if (!hasWebGL) {
    root.querySelector('.gate-actions')?.remove();
    showError(NO_WEBGL);
    return { destroy() {} };
  }

  const render = ({ value, failed }) => {
    counter.textContent = String(Math.floor(value * 100)).padStart(3, '0');
    if (fill) fill.style.transform = `scaleX(${value})`;

    if (failed.length) {
      if (store.getPhase() === 'loading') store.setPhase('error');
      showError(FAILED);
      return;
    }
    const ready = value >= 1;
    soundBtn.disabled = silentBtn.disabled = !ready;
    if (ready && store.getPhase() === 'loading') store.setPhase('gate');
  };

  const enter = (muted) => {
    if (store.getPhase() !== 'gate') return;
    store.setMuted(muted);
    store.setPhase('intro');
  };
  const onSound = () => enter(false);
  const onSilent = () => enter(true);
  const onErrorClick = () => {
    if (store.getPhase() !== 'error') return;
    error.hidden = true;
    store.setPhase('loading');
    onRetry();
  };

  soundBtn.addEventListener('click', onSound);
  silentBtn.addEventListener('click', onSilent);
  error.addEventListener('click', onErrorClick);
  const offProgress = progress.onChange(render);

  const offStore = store.subscribe(({ phase }) => {
    if (phase !== 'intro') return;
    offStore();
    if (typeof root.animate === 'function') {
      root
        .animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 100% 0)' }], {
          duration: EXIT_MS,
          easing: 'cubic-bezier(0.76, 0, 0.24, 1)',
          fill: 'forwards',
        })
        .finished.then(() => { root.hidden = true; });
    } else {
      root.hidden = true;
    }
  });

  render({ value: progress.value(), failed: [] });

  return {
    destroy() {
      soundBtn.removeEventListener('click', onSound);
      silentBtn.removeEventListener('click', onSilent);
      error.removeEventListener('click', onErrorClick);
      offProgress();
      offStore();
    },
  };
}
