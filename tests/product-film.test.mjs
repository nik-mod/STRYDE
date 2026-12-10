import assert from 'node:assert/strict';
import test from 'node:test';
import { mountProductFilm } from '../independent/design/motion/product-film.mjs';

function mount(t) {
  const query = Object.assign(new EventTarget(), { matches: false });
  const page = Object.assign(new EventTarget(), { hidden: false });
  let intersection;
  class Observer {
    constructor(callback) { intersection = callback; }
    observe() {}
    disconnect() { intersection = null; }
  }
  const environment = { document: page, HTMLMediaElement: { HAVE_METADATA: 1 }, matchMedia: () => query, IntersectionObserver: Observer };
  const originals = new Map();
  for (const [name, value] of Object.entries(environment)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    originals.set(name, previous);
  }
  const video = Object.assign(new EventTarget(), {
    poster: 'wide.webp', dataset: { portraitPoster: 'portrait.webp' },
    paused: true, currentTime: 0, readyState: 0,
    querySelector: () => ({ media: '(orientation: portrait)' }),
    async play() { this.paused = false; },
    pause() { this.paused = true; },
    load() { this.readyState = 0; this.currentTime = 0; this.paused = true; },
  });
  const dispose = mountProductFilm(video);
  t.after(() => {
    dispose();
    for (const [name, previous] of originals) {
      if (previous) Object.defineProperty(globalThis, name, previous);
      else delete globalThis[name];
    }
  });
  return {
    video,
    show(visible) { intersection([{ isIntersecting: visible }]); },
    hideDocument(hidden) { page.hidden = hidden; page.dispatchEvent(new Event('visibilitychange')); },
    rotate(portrait) { query.matches = portrait; query.dispatchEvent(new Event('change')); },
    metadata() { video.readyState = 1; video.dispatchEvent(new Event('loadedmetadata')); },
  };
}

test('two orientation changes before metadata arrives preserve the playing shot', (t) => {
  const { video, show, rotate, metadata } = mount(t);
  show(true);
  metadata();
  video.currentTime = 11.25;
  rotate(true);
  assert.equal(video.poster, 'portrait.webp');
  rotate(false);
  metadata();
  assert.equal(video.poster, 'wide.webp');
  assert.equal(video.currentTime, 11.25);
  assert.equal(video.paused, false);
});

test('the silent loop starts on entry and resumes when the page is visible', (t) => {
  const { video, show, hideDocument } = mount(t);
  assert.equal(video.paused, true);
  show(true);
  assert.equal(video.paused, false);
  show(false);
  assert.equal(video.paused, true);
  hideDocument(true);
  show(true);
  assert.equal(video.paused, true);
  hideDocument(false);
  assert.equal(video.paused, false);
});
