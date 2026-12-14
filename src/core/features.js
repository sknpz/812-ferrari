/**
 * Switches for parts of the experience that are built but not ready to show.
 *
 * sound: off since 2026-12-14. Neither the synthesized V12 nor the first real recording passed
 * the author's listening test. With it off the gate has a single "Enter", the sound toggle is
 * hidden and nothing plays. To turn it back on: add the recordings under public/audio/ (see
 * SAMPLES in main.js and the credits manifest) and set this to true.
 */
export const FEATURES = {
  sound: false,
};
