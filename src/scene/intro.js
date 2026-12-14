import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CAMERA_TARGET, ENV_INTENSITY, KEY_INTENSITY } from './stage.js';

gsap.registerPlugin(ScrollTrigger);

const KEY_ON = KEY_INTENSITY;
const ENV_ON = ENV_INTENSITY;
const BACKDROP_RISE = 0.8; // world units the "812" rises while revealing
const END = 6.5;

/** Chapter 1 opening: dark → ignition + headlight flicker → spotlight → "812" → title. Ends in phase 'scroll'. */
export function buildIntroTimeline({ stage, car, audio, overlay, store }) {
  const cam = stage.camera;
  const lookAt = () => cam.lookAt(CAMERA_TARGET);
  const lights = { h: 0 };
  const setLights = () => car.setHeadlights(lights.h);

  const tl = gsap.timeline({ defaults: { ease: 'power2.out' } });

  tl.addLabel('dark', 0)
    .set(stage.key, { intensity: 0 }, 'dark')
    .set(stage.scene, { environmentIntensity: 0 }, 'dark')
    .call(() => { lights.h = 0; car.setHeadlights(0); }, [], 'dark')
    .set(overlay.backdrop.offset, { y: -BACKDROP_RISE }, 'dark')
    .set(overlay.backdrop.material, { opacity: 0 }, 'dark')
    .set([overlay.title, overlay.line], { opacity: 0, clipPath: 'inset(100% 0 0 0)' }, 'dark');

  tl.addLabel('ignition', 0.8)
    .call(() => audio.play('ignition'), [], 'ignition')
    .to(lights, { h: 2, duration: 0.08, ease: 'none', onUpdate: setLights }, 'ignition')
    .to(lights, { h: 0.3, duration: 0.1, ease: 'none', onUpdate: setLights })
    .to(lights, { h: 2.4, duration: 0.08, ease: 'none', onUpdate: setLights })
    .to(lights, { h: 0.6, duration: 0.12, ease: 'none', onUpdate: setLights })
    .to(lights, { h: 3, duration: 0.22, ease: 'power1.in', onUpdate: setLights });

  tl.addLabel('lights', 1.6)
    .to(stage.key, { intensity: KEY_ON, duration: 1.8 }, 'lights')
    .to(stage.scene, { environmentIntensity: ENV_ON, duration: 2.4 }, 'lights+=0.4');

  tl.addLabel('reveal', 2.4)
    .to(overlay.backdrop.offset, { y: 0, duration: 1.6, ease: 'power3.out' }, 'reveal')
    .to(overlay.backdrop.material, { opacity: 1, duration: 1.6, ease: 'power2.out' }, 'reveal')
    .fromTo(cam.position, { z: 6.2 }, { z: 5.4, duration: 2.4, ease: 'power2.inOut', onUpdate: lookAt, immediateRender: false }, 'reveal');

  tl.addLabel('settled', 4.8)
    .call(() => audio.play('idle', { loop: true }), [], 'settled')
    .to(overlay.title, { opacity: 1, clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power3.out' }, 'settled')
    .to(overlay.line, { opacity: 1, clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'power3.out' }, 'settled+=0.25');

  tl.call(() => { if (store.getPhase() === 'intro') store.setPhase('scroll'); }, [], END);
  return tl;
}

/** Scroll-scrubbed exit of chapter 1 over the first viewport height. */
export function bindChapterOneScroll({ stage, overlay, indicator }) {
  const cam = stage.camera;
  const dx = cam.position.x - CAMERA_TARGET.x;
  const dz = cam.position.z - CAMERA_TARGET.z;
  const radius = Math.hypot(dx, dz);
  const base = Math.atan2(dx, dz);
  const orbit = { a: 0 };
  const ORBIT = (-35 * Math.PI) / 180; // toward the side profile

  const tl = gsap.timeline({ defaults: { ease: 'none' } })
    .to(orbit, {
      a: ORBIT,
      onUpdate: () => {
        cam.position.x = CAMERA_TARGET.x + Math.sin(base + orbit.a) * radius;
        cam.position.z = CAMERA_TARGET.z + Math.cos(base + orbit.a) * radius;
        cam.lookAt(CAMERA_TARGET);
      },
    }, 0)
    .to(overlay.backdrop.offset, { y: 2.2 }, 0)
    .to([overlay.title, overlay.line], { clipPath: 'inset(0 0 100% 0)', stagger: 0.08 }, 0.15);

  return ScrollTrigger.create({
    start: 0,
    end: () => window.innerHeight,
    scrub: 1,
    animation: tl,
    onUpdate: (self) => indicator?.set(self.progress),
  });
}
