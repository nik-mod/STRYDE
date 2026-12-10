// An original 12-bar instrumental. No samples, speech or remote audio dependencies.
// Render offline so the store only decodes one normal AAC track.
import { writeFileSync } from 'node:fs';
import { BEAT, DURATION, clamp, smooth } from './timing.mjs';

const RATE = 48000,
  frames = Math.round(RATE * DURATION),
  tau = 2 * Math.PI;
const left = new Float32Array(frames),
  right = new Float32Array(frames);
const echoL = new Float32Array(frames),
  echoR = new Float32Array(frames);
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
let state = 0xb95bde17;
function noise() {
  state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
  return state / 2147483648 - 1;
}

function voice(beat, length, pan, gain, signal, send = 0) {
  const first = Math.round(beat * BEAT * RATE),
    count = Math.round(length * RATE);
  const l = Math.cos(((pan + 1) * Math.PI) / 4) * gain,
    r = Math.sin(((pan + 1) * Math.PI) / 4) * gain;
  for (let i = 0; i < count; i++) {
    const t = i / RATE,
      at = (first + i + frames) % frames;
    const sample = signal(t, i);
    left[at] += sample * l;
    right[at] += sample * r;
    if (send) {
      echoL[at] += sample * l * send;
      echoR[at] += sample * r * send;
    }
  }
}
function pad(beat, notes, length) {
  notes.forEach((note, i) => {
    const f = midi(note),
      phase = 0.11 * i;
    voice(
      beat,
      length * BEAT,
      [-0.65, 0.38, -0.28, 0.68][i],
      0.065,
      (t) => {
        const env = smooth(0, 0.63, t) * (1 - smooth(length * BEAT - 0.81, length * BEAT, t));
        return (
          env *
          (0.57 * Math.sin(tau * (f * t + phase)) +
            0.29 * Math.sin(tau * (f * 1.0014 * t + 0.37 + phase)) +
            0.09 * Math.sin(tau * (f * 2 * t + 0.25 * Math.sin(0.77 * t))) +
            0.05 * Math.sin(tau * (3 * f * t + phase)))
        );
      },
      0.52,
    );
  });
}
function mallet(beat, note, gain, pan = 0, brightness = 1) {
  const f = midi(note),
    duration = 1.48;
  voice(
    beat,
    duration,
    pan,
    gain,
    (t) => {
      const a = (1 - Math.exp(-t * 320)) * Math.exp(-t * 4.8) * (1 - smooth(duration - 0.13, duration, t));
      const p = tau * f * t;
      const bell = Math.sin(p + brightness * 0.82 * Math.exp(-t * 12) * Math.sin(p * 2.002));
      return (
        a *
        (0.73 * bell +
          0.19 * Math.exp(-t * 3.3) * Math.sin(p * 2.003) +
          0.08 * Math.exp(-t * 8) * Math.sin(p * 4.02))
      );
    },
    0.62,
  );
}
function bass(beat, note, length, amp) {
  const f = midi(note);
  voice(beat, length, 0, amp, (t) => {
    const phase = tau * f * t;
    const env = smooth(0, 0.026, t) * (1 - smooth(length * 0.48, length, t));
    return env * (0.79 * Math.sin(phase) + 0.16 * Math.sin(phase * 2) + 0.05 * Math.sin(phase * 3));
  });
}
function kick(beat, energy = 1) {
  voice(beat, 0.36, 0, 0.32 * energy, (t) => {
    const phase = tau * (47 * t + 2.8 * (1 - Math.exp(-t / 0.027)));
    return (1 - Math.exp(-t * 900)) * Math.exp(-t * 13.2) * (1 - smooth(0.29, 0.36, t)) * Math.sin(phase);
  });
}
function brush(beat, strength, pan, open = false) {
  let last = 0,
    low = 0;
  const length = open ? 0.2 : 0.086;
  voice(
    beat,
    length,
    pan,
    strength,
    (t) => {
      const n = noise();
      low += 0.53 * (n - low);
      const high = low - last;
      last = low;
      return (
        high * Math.exp(-t * (open ? 22 : 69)) * smooth(0, 0.003, t) * (1 - smooth(length * 0.8, length, t))
      );
    },
    0.32,
  );
}
function rim(beat, amp) {
  let lo = 0;
  voice(
    beat,
    0.125,
    0.24,
    amp,
    (t) => {
      lo += 0.32 * (noise() - lo);
      return (
        (lo * 0.43 * Math.exp(-t * 51) +
          0.57 * Math.sin(tau * 293 * t + 1.4 * Math.sin(tau * 894 * t)) * Math.exp(-t * 70)) *
        smooth(0, 0.0018, t) *
        (1 - smooth(0.1, 0.125, t))
      );
    },
    0.77,
  );
}
function inhale(endBeat, beats, pan, amp) {
  const length = BEAT * beats;
  let a = 0,
    b = 0;
  voice(
    endBeat - beats,
    length,
    pan,
    amp,
    (t) => {
      const p = t / length,
        n = noise();
      a += (0.028 + 0.2 * p ** 3) * (n - a);
      b += 0.008 * (a - b);
      return (a - b) * p ** 1.6 * (1 - smooth(0.91, 1, p));
    },
    0.35,
  );
}
// D minor add9 -> B flat major7 -> F add9 -> C suspended. The reprise
// resolves the same four-note figure heard in the first shot.
const chords = [
  [50, 57, 60, 64],
  [46, 53, 57, 60],
  [53, 57, 60, 67],
  [48, 55, 62, 65],
  [50, 57, 60, 64],
  [46, 53, 57, 62],
  [53, 57, 60, 67],
  [48, 55, 62, 65],
  [46, 53, 57, 60],
  [48, 55, 62, 65],
  [50, 57, 60, 64],
  [50, 53, 57, 64],
];
const roots = [38, 34, 41, 36, 38, 34, 41, 36, 34, 36, 38, 38];
chords.forEach((chord, bar) => {
  const first = bar * 4;
  pad(first - 0.25, chord, 4.85);
  const intensity = bar < 2 ? 0.58 : bar >= 10 ? 0.82 : 1;
  bass(first, roots[bar], BEAT * 1.5, 0.23 * intensity);
  if (bar >= 2 && bar !== 11) bass(first + 2.75, roots[bar] + (bar % 2 ? 7 : 12), BEAT * 0.73, 0.126);
  kick(first, 0.73 * intensity);
  if (bar >= 2 && bar < 11) {
    kick(first + 2, 0.82);
    rim(first + 1, 0.15);
    rim(first + 3, 0.17);
    if (bar === 4 || bar === 6 || bar === 9) kick(first + 3.5, 0.49);
    for (let tick = 0; tick < 8; tick++) {
      if ((bar + tick) % 9 === 0) continue;
      brush(first + tick * 0.5, tick % 2 ? 0.105 : 0.048, tick % 2 ? -0.42 : 0.53, tick === 7 && bar % 2 === 0);
    }
  }
});
const phrase = [
  [0, 74, 0.21],
  [1.5, 81, 0.16],
  [2.75, 79, 0.14],
  [4, 77, 0.25],
  [6.5, 72, 0.13],
  [8, 74, 0.19],
  [9, 77, 0.12],
  [10.5, 81, 0.22],
  [12, 79, 0.18],
  [13.5, 76, 0.14],
  [15, 74, 0.18],
  [16, 69, 0.2],
  [16.75, 72, 0.11],
  [18, 77, 0.21],
  [19.5, 74, 0.15],
  [20, 70, 0.2],
  [22.5, 77, 0.15],
  [24, 81, 0.24],
  [25.5, 84, 0.12],
  [26.75, 79, 0.16],
  [28, 79, 0.22],
  [30.5, 76, 0.14],
  [32, 70, 0.21],
  [33, 74, 0.16],
  [34.5, 77, 0.21],
  [35.75, 81, 0.13],
  [36, 79, 0.22],
  [38, 74, 0.14],
  [40, 74, 0.25],
  [41.5, 81, 0.2],
  [42.75, 79, 0.15],
  [44, 77, 0.23],
  [45.5, 76, 0.15],
  [46, 74, 0.22],
];
phrase.forEach(([beat, note, amp], i) =>
  mallet(beat, note, amp, Math.sin(i * 1.7) * 0.34, i % 5 === 0 ? 1.3 : 0.8),
);
for (const beat of [8, 16, 24, 32, 40, 48])
  inhale(beat, beat === 40 ? 2 : 1.5, beat % 16 === 0 ? 0.35 : -0.37, 0.39);
for (const [beat, note] of [
  [3, 86],
  [11.75, 84],
  [23.5, 84],
  [31, 86],
  [39.5, 88],
  [44, 86],
])
  mallet(beat, note, 0.068, 0.63, 1.6);
// Three dry shutter strokes articulate the individual prints hitting the table.
// Each pair has a brighter opening and a lower, softer mechanical return.
function shutter(beat, pan, gain) {
  for (const [late, ratio] of [
    [0, 1],
    [0.054, 0.63],
  ]) {
    let previous = 0;
    voice(
      beat + late,
      0.092,
      pan,
      gain * ratio,
      (t) => {
        const n = noise(),
          impulse = n - previous;
        previous = n;
        const tap = 0.65 * impulse + 0.24 * Math.sin(tau * 540 * t) + 0.11 * Math.sin(tau * 1327 * t);
        return tap * smooth(0, 0.0008, t) * Math.exp(-t * 104) * (1 - smooth(0.061, 0.092, t));
      },
      0.14,
    );
  }
}
shutter(32.36, -0.55, 0.122);
shutter(33.13, 0.48, 0.102);
shutter(34.0, 0.02, 0.111);

// Cross-fed echoes wrap through the loop seam and trail the mallets across the stereo field.
for (const [seconds, level] of [
  [BEAT * 0.75, 0.3],
  [BEAT * 1.5, 0.17],
  [BEAT * 2.25, 0.095],
  [0.047, 0.09],
  [0.093, 0.07],
]) {
  const off = Math.round(seconds * RATE);
  for (let i = 0; i < frames; i++) {
    const src = (i + frames - off) % frames;
    left[i] += echoR[src] * level;
    right[i] += echoL[src] * level;
  }
}
let peak = 0;
for (let i = 0; i < frames; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
const normalize = 0.84 / peak,
  pcm = Buffer.alloc(frames * 4);
for (let i = 0; i < frames; i++) {
  for (const [ch, data] of [
    [0, left],
    [1, right],
  ]) {
    const value = clamp(data[i] * normalize, -1, 1);
    pcm.writeInt16LE(Math.round(value * 32766), i * 4 + 2 * ch);
  }
}
const header = Buffer.alloc(44);
header.write('RIFF');
header.writeUInt32LE(36 + pcm.length, 4);
header.write('WAVEfmt ', 8);
header.writeUInt32LE(16, 16);
header.writeUInt16LE(1, 20);
header.writeUInt16LE(2, 22);
header.writeUInt32LE(RATE, 24);
header.writeUInt32LE(RATE * 4, 28);
header.writeUInt16LE(4, 32);
header.writeUInt16LE(16, 34);
header.write('data', 36);
header.writeUInt32LE(pcm.length, 40);
writeFileSync(process.argv[2], Buffer.concat([header, pcm]));
