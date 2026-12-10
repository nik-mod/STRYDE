import { makeDrawing, loadPlates } from './drawing.mjs';
import { aperture, waveStudy } from './sky.mjs';
import { driftStudy, deepStudy, photographicStudy, finale } from './collection.mjs';
import { BEAT, DURATION, FPS, interval, smooth, SCENES } from './timing.mjs';

const shots = [aperture, waveStudy, driftStudy, deepStudy, photographicStudy, finale];
const totalFrames = Math.round(DURATION * FPS);

function blade(d, progress, reverse = false) {
  const { c, w, h } = d;
  const lip = w * (d.m ? 0.31 : 0.175);
  const edge = (w + lip) * progress;
  c.beginPath();
  if (reverse) {
    c.moveTo(w, 0);
    c.lineTo(w - edge + lip, 0);
    c.lineTo(w - edge, h);
    c.lineTo(w, h);
  } else {
    c.moveTo(0, 0);
    c.lineTo(edge, 0);
    c.lineTo(edge - lip, h);
    c.lineTo(0, h);
  }
  c.closePath();
  c.clip();
}
function printShutter(d, t) {
  const { c, w, h, m } = d;
  const count = m ? 3 : 4;
  c.beginPath();
  for (let i = 0; i < count; i++) {
    const local = smooth(i * 0.055, 1 - (count - 1 - i) * 0.055, t);
    const a = (w * i) / count,
      width = w / count + 0.25;
    const openness = h * local;
    c.rect(a, i % 2 ? h - openness : 0, width, openness);
  }
  c.clip();
}
function chooseShot(beat) {
  let n = 0;
  while (n < SCENES.length - 1 && beat >= SCENES[n + 1].start) n++;
  return n;
}

export async function createFilm(canvas) {
  const images = await loadPlates();
  const d = makeDrawing(canvas, images);
  d.returnLayer = makeDrawing(new OffscreenCanvas(canvas.width, canvas.height), images);
  function render(frame) {
    const beat = (frame % totalFrames) / (FPS * BEAT);
    const idx = chooseShot(beat);
    const local = beat - SCENES[idx].start;
    const previous = idx > 0 ? idx - 1 : shots.length - 1;
    const duration = idx === 4 ? 1.45 : 1.1;
    const transition = idx > 0 && local < duration;
    if (transition) {
      shots[previous](d, 8 + local * 0.22);
      d.c.save();
      const u = interval(local, 0, duration);
      if (idx === 4) printShutter(d, u);
      else blade(d, smooth(0, 1, u), idx % 2 === 0);
      shots[idx](d, local);
      d.c.restore();
    } else {
      shots[idx](d, local);
    }
  }
  return { render, frames: totalFrames, fps: FPS };
}
