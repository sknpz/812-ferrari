/** Persistent sound toggle. Creates the AudioContext on first unmute if the visitor entered silent. */
export function mountMute(button, { store, audio }) {
  const render = () => { button.textContent = store.isMuted() ? 'Sound off' : 'Sound on'; };

  button.addEventListener('click', async () => {
    const nextMuted = !store.isMuted();
    if (!nextMuted && !audio.isUnlocked()) {
      await audio.unlock();
      audio.setMuted(false);
      audio.play('idle', { loop: true });
    } else {
      audio.setMuted(nextMuted);
    }
    store.setMuted(nextMuted);
  });

  store.subscribe(render);
  render();
}
