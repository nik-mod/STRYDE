import { color } from './drawing.mjs';
import { composeTitle } from './type.mjs';
import { aperture, skyPose } from './sky.mjs';
import { interval, mix, out, smooth } from './timing.mjs';

function ribbonField(d, beat, front = false) {
  const { c, m, w, h } = d;
  const count = front ? 5 : 24;
  for (let i = 0; i < count; i++) {
    const v = i / (count - 1);
    const top = h * (front ? 0.86 + 0.018 * v : 0.22 + v * 0.24);
    const base = h * (front ? 0.96 + 0.011 * v : 0.64 + v * 0.42);
    const drift = 52 * Math.sin(beat * 0.28 + v * 0.85);
    const rail = c.createLinearGradient(0, 0, w, 0);
    rail.addColorStop(0, front ? '#96a5a7' : '#576469');
    rail.addColorStop(0.27, front ? '#778386' : '#c2cdce');
    rail.addColorStop(0.52, front ? '#53626a' : '#68777b');
    rail.addColorStop(0.85, front ? '#b2bdbb' : '#e9e8df');
    rail.addColorStop(1, front ? '#59676a' : '#87969a');
    c.beginPath();
    c.moveTo(-w * 0.12, top);
    c.bezierCurveTo(
      w * 0.22,
      top - h * 0.12 + drift,
      w * (m ? 0.37 : 0.44),
      base + h * 0.16,
      w * 0.67,
      base - h * 0.07,
    );
    c.bezierCurveTo(w * 0.83, base - h * 0.21 - drift, w * 0.91, base - h * 0.63, w * 1.14, base - h * 0.67);
    c.lineWidth = front ? 1.35 : i % 6 === 0 ? 2.1 : 0.9;
    c.strokeStyle = rail;
    c.stroke();
    if (!front && i % 7 === 1) {
      // A folded aluminium strip has a wide lit face and one dark lip.
      c.save();
      c.lineWidth = 5.8;
      c.strokeStyle = rail;
      c.globalAlpha *= 0.82;
      c.stroke();
      c.translate(0, 3.4);
      c.lineWidth = 0.95;
      c.strokeStyle = '#637076';
      c.stroke();
      c.restore();
    }
  }
}

export function driftStudy(d, beat) {
  const { m, w, h, margin, rect, spot, fade, type, label, still, clip } = d;
  const travel = out(interval(beat, 0, 2.7));
  const silhouetteX = w * (m ? 0.51 : 0.62) + w * 0.1 * (1 - travel);
  const silhouetteY = h * (m ? 0.57 : 0.55) + h * 0.06 * (1 - travel) - h * 0.025 * Math.sin(beat * 0.53);
  const width = w * (m ? 0.91 : 0.652) * (1 + 0.025 * smooth(1, 6.8, beat));
  rect(0, 0, w, h, '#e1dfd6');
  spot(w * 0.55, h * 0.38, w * 0.86, h * 0.85, '255,255,245', 0.85);
  fade(0.88, () => ribbonField(d, beat));
  label('AIR MAX PLUS', margin, h * (m ? 0.105 : 0.112), color.ink, 'left', 17);
  const top = m ? h * 0.318 : h * 0.393;
  const drawHeadline = () => clip(margin - 10, top - (m ? 166 : 238), w * 0.75, m ? 190 : 265, () => {
    composeTitle(d, 'Drift', margin - 8, top, m ? 196 : 241, beat, 0.18, {
      italic: true,
      weight: 815,
      tracking: -0.083,
      fill: '#1d282b',
      angle: 0.096,
      duration: 1.45,
      delay: 0.09,
    });
  });
  if (!m) drawHeadline();
  spot(silhouetteX, silhouetteY + h * 0.24, width * 0.48, h * 0.05, '61,60,63', 0.28);
  // The silver profile lands between two banks of lines, giving it depth
  // while the photograph keeps its original surfaces and proportions.
  still('drift', silhouetteX, silhouetteY, width, mix(-0.21, -0.09, travel) + 0.032 * Math.sin(beat * 0.67));
  const detail = smooth(3.8, 5.16, beat);
  if (detail > 0) {
    const c = d.c;
    const seam = w * mix(1.2, m ? 0.18 : 0.44, detail),
      tilt = w * (m ? 0.18 : 0.105);
    c.save();
    c.beginPath();
    c.moveTo(seam + tilt, 0);
    c.lineTo(w + 2, 0);
    c.lineTo(w + 2, h);
    c.lineTo(seam - tilt, h);
    c.closePath();
    c.clip();
    rect(0, 0, w, h, '#f6f6f6');
    // The original pair photograph fills the print window. Register the
    // front shoe's toe to the outgoing profile before the slow pull back.
    const ww = w * (m ? 1.35 : 1.13) * mix(1, 0.88, smooth(4, 7.7, beat));
    d.still(
      'drift-pair',
      w * (m ? 0.71 : 0.747) + w * 0.075 * (1 - detail),
      h * (m ? 0.55 : 0.54),
      ww,
      -0.057 + 0.036 * detail,
    );
    c.restore();
    d.line(seam + tilt, 0, seam - tilt, h, '#acb5b2', 1.7);
  }
  fade(0.42 * (1 - detail), () => ribbonField(d, beat, true));
  // On the narrow cut the print crosses the title's baseline. Set the
  // lettering on the front of the print so the whole word holds on screen.
  if (m) drawHeadline();
  const yy = h * 0.91;
  type('Black / Silver', margin, yy, m ? 38 : 48, {
    family: 'Georgia',
    italic: true,
    weight: 400,
    fill: '#243235',
    tracking: -0.048,
  });
}

function bands(d, beat) {
  const { w, h, m, photo, rect } = d;
  const left = w * mix(0.67, m ? 0.53 : 0.58, smooth(0.3, 4.6, beat));
  const slit = m ? 5 : 8;
  const motion = smooth(0, 7.6, beat);
  photo('lace-macro', 0, 0, left, h, 1.01 + 0.08 * motion, mix(0.43, 0.59, motion), mix(0.34, 0.45, motion));
  rect(left, 0, slit, h, color.midnight);
  photo(
    'air-macro',
    left + slit,
    0,
    w - left - slit,
    h,
    1.03 + 0.16 * motion,
    mix(0.55, 0.61, motion),
    mix(0.52, 0.62, motion),
  );
}

export function deepStudy(d, beat) {
  const { m, w, h, c, margin, rect, label, still, clip, fade, spot, rule } = d;
  bands(d, beat);
  const scrim = c.createLinearGradient(0, h * 0.47, 0, h);
  scrim.addColorStop(0, 'rgba(4,12,21,0)');
  scrim.addColorStop(1, 'rgba(2,13,28,.9)');
  rect(0, h * 0.47, w, h * 0.53, scrim);
  const door = smooth(3.8, 5.35, beat);
  // A softbox blade crosses the detail and opens on the entire silhouette.
  const x = w * (1 - door),
    skew = w * 0.16;
  if (door > 0) {
    c.save();
    c.beginPath();
    c.moveTo(x + skew * (1 - door), 0);
    c.lineTo(w + skew, 0);
    c.lineTo(w + skew, h);
    c.lineTo(x - skew * door, h);
    c.closePath();
    c.clip();
    rect(0, 0, w, h, '#111d35');
    spot(w * 0.65, h * 0.45, w * 0.72, h * 0.72, '69,104,179', 0.82);
    const groundY = h * (m ? 0.64 : 0.756);
    spot(w * 0.64, groundY, w * 0.33, h * 0.045, '3,6,19', 0.72);
    const width = w * (m ? 0.86 : 0.62);
    still(
      'navy',
      w * (m ? 0.54 : 0.65) + w * 0.06 * (1 - door),
      h * (m ? 0.445 : 0.48),
      width,
      0.06 - 0.08 * door,
    );
    c.restore();
  }
  const yy = h * 0.87,
    fs = m ? 100 : 143;
  clip(margin - 7, yy - fs * 0.98, w - margin * 1.4, fs * 1.14, () => {
    composeTitle(d, 'Deep Blue', margin, yy, fs, beat, 0.08, {
      weight: 670,
      tracking: -0.064,
      fill: color.paper,
      delay: 0.07,
      duration: 1.42,
      travel: 0.55,
      angle: -0.04,
    });
  });
  label('AIR MAX PLUS SE', margin, h * 0.935, '#cee3f3', 'left', 16);
  fade(1 - door, () => rule(margin, h * 0.719, w * (m ? 0.23 : 0.15), '#b7c9e0'));
}

function printCard(d, { key, cx, cy, width, height, angle, focusX = 0.5, focusY = 0.5, zoom = 1, caption }) {
  const { c, transform, rect, photo, type } = d;
  transform(cx, cy, angle, () => {
    c.save();
    c.shadowColor = 'rgba(21,30,32,.24)';
    c.shadowBlur = 16;
    c.shadowOffsetY = 9;
    rect(-width / 2, -height / 2, width, height, '#fdfcf9');
    c.restore();
    const pad = width * 0.027,
      foot = height * 0.144;
    photo(key, -width / 2 + pad, -height / 2 + pad, width - pad * 2, height - pad - foot, zoom, focusX, focusY);
    type(caption, -width / 2 + pad, height / 2 - foot * 0.34, Math.min(22, width * 0.047), {
      weight: 600,
      tracking: -0.025,
      fill: '#253035',
    });
  });
}
export function photographicStudy(d, beat) {
  const { m, w, h, margin, rect, type, label, brand, spot, rule } = d;
  const travel = smooth(0.3, 7.4, beat);
  rect(0, 0, w, h, color.paper);
  spot(w * 0.75, h * 0.45, w * 0.75, h * 0.8, '207,219,212', 0.7);
  label('SKY BLUE', margin, h * 0.09, color.ink, 'left', 17);
  type('In focus.', margin, h * (m ? 0.204 : 0.224), m ? 99 : 125, {
    weight: 470,
    italic: true,
    family: 'Georgia',
    fill: color.ink,
    tracking: -0.072,
  });
  const layout = m
    ? [
        ['sky-overhead', 'From above', 0.32, 0.425, 0.46, 0.355, -0.084],
        ['sky-rear', 'Heel', 0.747, 0.45, 0.385, 0.235, 0.077],
        ['sky-pair', 'Three-quarter', 0.56, 0.757, 0.69, 0.278, 0.044],
      ]
    : [
        ['sky-overhead', 'From above', 0.26, 0.569, 0.271, 0.586, -0.096],
        ['sky-rear', 'Heel', 0.756, 0.382, 0.267, 0.345, 0.086],
        ['sky-pair', 'Three-quarter', 0.586, 0.682, 0.401, 0.421, 0.033],
      ];
  for (let i = 0; i < layout.length; i++) {
    const [key, caption, x, y, cw, ch, tilt] = layout[i];
    const open = out(interval(beat, i * 0.42, 2.45 + i * 0.45));
    const xx = x * w + (i - 1) * travel * w * 0.016;
    const yy = y * h + (1 - open) * h * (i === 1 ? -0.22 : 0.32) - (i - 1) * travel * h * 0.009;
    printCard(d, {
      key,
      caption,
      cx: xx,
      cy: yy,
      width: w * cw,
      height: h * ch,
      angle: tilt + (1 - open) * (i % 2 ? 0.1 : -0.09) + travel * (i === 1 ? -0.055 : 0.038),
      zoom: i === 0 ? 1 : 1.015,
    });
  }
  rule(margin, h * 0.944, w - margin * 2, '#aaa99f');
  brand(margin, h * 0.979, m ? 19 : 21, '#253438');
}

export function finale(d, beat) {
  const { m, w, h, margin, rect, spot, orbit, fade, type, brand, label, still } = d;
  const reveal = out(interval(beat, 0.62, 2.88));
  rect(0, 0, w, h, color.night);
  const cx = w * (m ? 0.52 : 0.633),
    cy = h * (m ? 0.53 : 0.51);
  spot(cx, cy, w * 0.71, h * 0.68, '47,120,136', 0.54);
  d.dust(40 + beat);
  const top = m ? h * 0.193 : h * 0.292;
  label('NIKE', margin, top - (m ? 97 : 126), color.ice, 'left', 17);
  type('Air Max', margin, top, m ? 101 : 129, { weight: 720, fill: color.paper });
  type('Plus', margin + (m ? 6 : 9), top + (m ? 84 : 111), m ? 105 : 136, {
    family: 'Georgia',
    italic: true,
    weight: 420,
    fill: color.ice,
  });
  const placements = m
    ? [
        ['drift', 0.295, 0.562, 0.48, -0.26],
        ['navy', 0.715, 0.419, 0.46, 0.145],
        ['sky', 0.606, 0.702, 0.7, -0.09],
      ]
    : [
        ['drift', 0.464, 0.377, 0.343, -0.3],
        ['navy', 0.804, 0.398, 0.338, 0.13],
        ['sky', 0.653, 0.715, 0.485, -0.09],
      ];
  orbit(
    w * 0.61,
    h * 0.582,
    w * (m ? 0.485 : 0.39),
    h * (m ? 0.25 : 0.222),
    -0.28,
    0,
    Math.PI * 2,
    'rgba(137,211,219,.24)',
    1.3,
  );
  let sky;
  placements.forEach(([key, x, y, width, tilt], i) => {
    const t = out(interval(beat, i * 0.38, 2.8 + i * 0.38));
    const direction = i === 0 ? -1 : 1;
    const xx = (x + 0.048 * direction * (1 - t)) * w;
    const yy = h * (y + (1 - t) * (0.12 + i * 0.023) - 0.012 * Math.sin(0.57 * beat + i * 1.9));
    const size = w * width * (0.935 + 0.065 * t);
    const angle = tilt + direction * 0.056 * (1 - t) + 0.022 * Math.sin(beat * 0.47 + i);
    if (key === 'sky') sky = { x: xx, y: yy, width: size, angle };
    else fade(t, () => still(key, xx, yy, size, angle));
  });
  const returnToStart = smooth(5.85, 8, beat);
  if (returnToStart > 0) {
    // Wipe the background under a continuous foreground silhouette. Its
    // position, scale and rotation meet the opening pose at the loop seam.
    const seam = w - w * 1.22 * returnToStart;
    const start = skyPose(d, 0);
    const pose = {
      x: mix(sky.x, start.x, returnToStart),
      y: mix(sky.y, start.y, returnToStart),
      width: mix(sky.width, start.width, returnToStart),
      angle: mix(sky.angle, start.angle, returnToStart),
    };
    const layer = d.returnLayer;
    aperture(layer, 0, pose);
    still('sky', pose.x, pose.y, pose.width, pose.angle);
    const c = d.c,
      lip = w * 0.22;
    c.save();
    c.beginPath();
    c.moveTo(seam + lip, 0);
    c.lineTo(w + lip, 0);
    c.lineTo(w + lip, h);
    c.lineTo(seam, h);
    c.closePath();
    c.clip();
    c.drawImage(layer.canvas, 0, 0, w, h);
    c.restore();
  } else if (sky) {
    fade(out(interval(beat, 0.76, 3.56)), () => still('sky', sky.x, sky.y, sky.width, sky.angle));
  }
  const bottom = h * 0.925;
  fade(reveal * (1 - returnToStart), () => brand(margin, bottom, m ? 31 : 38, color.paper));
  fade(reveal * (1 - returnToStart), () =>
    label('SKY BLUE   /   DRIFT   /   DEEP BLUE', w - margin, bottom, color.ice, 'right', m ? 16 : 17),
  );
}
