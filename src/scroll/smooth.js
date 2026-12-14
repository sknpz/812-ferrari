import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function createSmoothScroll() {
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);
  const lenis = new Lenis({ lerp: 0.08, wheelMultiplier: 0.9 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return { lenis, stop: () => lenis.stop(), start: () => lenis.start() };
}

/** Scrolling stays locked until the intro hands over (phase 'scroll'). */
export function bindScrollLock(store, smooth) {
  smooth.stop();
  const off = store.subscribe(({ phase }) => {
    if (phase !== 'scroll') return;
    off();
    smooth.start();
  });
}
