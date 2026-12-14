import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mountGate } from '../../src/ui/gate.js';
import { createStore } from '../../src/core/store.js';
import { createProgress } from '../../src/core/progress.js';

function fixture() {
  document.body.innerHTML = `
    <div id="gate">
      <div class="gate-bar"><div class="gate-bar-fill"></div></div>
      <div id="gate-progress">000</div>
      <div class="gate-actions">
        <button id="gate-sound" disabled>Enter with sound</button>
        <button id="gate-silent" disabled>Enter without sound</button>
      </div>
      <div id="gate-error" hidden></div>
    </div>`;
  return document.getElementById('gate');
}
const mem = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };

let root, store, progress, onRetry;
beforeEach(() => {
  root = fixture();
  store = createStore(mem());
  progress = createProgress({ car: 1 });
  onRetry = vi.fn();
});
const $ = (s) => document.querySelector(s);

describe('gate', () => {
  it('buttons disabled while progress < 1', () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: true });
    progress.update('car', 0.5);
    expect($('#gate-sound').disabled).toBe(true);
    expect($('#gate-silent').disabled).toBe(true);
  });

  it("progress text shows '073' at 0.73", () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: true });
    progress.update('car', 0.73);
    expect($('#gate-progress').textContent).toBe('073');
  });

  it('at value 1 buttons enable and phase goes loading→gate', () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: true });
    progress.update('car', 1);
    expect($('#gate-sound').disabled).toBe(false);
    expect(store.getPhase()).toBe('gate');
  });

  it('click #gate-sound → muted=false, phase intro', () => {
    store.setMuted(true);
    mountGate(root, { store, progress, onRetry, hasWebGL: true });
    progress.update('car', 1);
    $('#gate-sound').click();
    expect(store.isMuted()).toBe(false);
    expect(store.getPhase()).toBe('intro');
  });

  it('click #gate-silent → muted=true, phase intro', () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: true });
    progress.update('car', 1);
    $('#gate-silent').click();
    expect(store.isMuted()).toBe(true);
    expect(store.getPhase()).toBe('intro');
  });

  it("failed asset 'car' shows #gate-error 'Failed to load. Retry' and click calls onRetry", () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: true });
    progress.fail('car', new Error('boom'));
    expect($('#gate-error').hidden).toBe(false);
    expect($('#gate-error').textContent).toBe('Failed to load. Retry');
    expect(store.getPhase()).toBe('error');
    $('#gate-error').click();
    expect(onRetry).toHaveBeenCalledOnce();
    expect(store.getPhase()).toBe('loading');
  });

  it('sound disabled: a single "Enter" button (the silent one), no sound choice', () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: true, sound: false });
    expect($('#gate-sound')).toBeNull();
    expect($('#gate-silent').textContent).toBe('Enter');
    progress.update('car', 1);
    $('#gate-silent').click();
    expect(store.getPhase()).toBe('intro');
  });

  it("hasWebGL=false shows 'This experience needs WebGL. Try a recent desktop Chrome.' and no buttons", () => {
    mountGate(root, { store, progress, onRetry, hasWebGL: false });
    expect($('#gate-error').hidden).toBe(false);
    expect($('#gate-error').textContent).toBe('This experience needs WebGL. Try a recent desktop Chrome.');
    expect(document.querySelectorAll('.gate-actions button')).toHaveLength(0);
  });
});
