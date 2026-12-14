import { describe, it, expect, vi } from 'vitest';
import { mountMute } from '../../src/ui/mute.js';
import { createStore } from '../../src/core/store.js';

const mem = () => { const d = {}; return { getItem: (k) => d[k] ?? null, setItem: (k, v) => { d[k] = v; } }; };
function fakeAudio(unlocked = false) {
  return {
    unlocked,
    unlock: vi.fn(async function () { this.unlocked = true; }),
    isUnlocked() { return this.unlocked; },
    setMuted: vi.fn(),
    play: vi.fn(),
  };
}

describe('mute button', () => {
  it('entered silent, click → unlock + setMuted(false) + store muted=false + idle starts', async () => {
    const store = createStore(mem());
    store.setMuted(true);
    const audio = fakeAudio(false);
    const btn = document.createElement('button');
    mountMute(btn, { store, audio });
    btn.click();
    await vi.waitFor(() => expect(store.isMuted()).toBe(false));
    expect(audio.unlock).toHaveBeenCalledOnce();
    expect(audio.setMuted).toHaveBeenLastCalledWith(false);
    expect(audio.play).toHaveBeenCalledWith('idle', { loop: true });
  });

  it('click while sound on → muted', async () => {
    const store = createStore(mem());
    const audio = fakeAudio(true);
    const btn = document.createElement('button');
    mountMute(btn, { store, audio });
    btn.click();
    await vi.waitFor(() => expect(store.isMuted()).toBe(true));
    expect(audio.setMuted).toHaveBeenLastCalledWith(true);
  });

  it("mute button label reflects store ('Sound on'/'Sound off')", () => {
    const store = createStore(mem());
    const btn = document.createElement('button');
    mountMute(btn, { store, audio: fakeAudio(true) });
    expect(btn.textContent).toBe('Sound on');
    store.setMuted(true);
    expect(btn.textContent).toBe('Sound off');
  });
});
