/** "01 / 06" plus a thin progress bar for the current chapter. */
export function mountChapterIndicator(el, { chapter = 1, total = 6 } = {}) {
  const pad = (n) => String(n).padStart(2, '0');
  el.innerHTML = `<span class="ci-label">${pad(chapter)} / ${pad(total)}</span><span class="ci-bar"><span class="ci-fill"></span></span>`;
  const fill = el.querySelector('.ci-fill');
  return { set: (p) => { fill.style.transform = `scaleY(${Math.min(1, Math.max(0, p))})`; } };
}
