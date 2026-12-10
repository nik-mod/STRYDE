import { color } from './drawing.mjs';
import { glassAperture } from './optics.mjs';
import { composeTitle } from './type.mjs';
import { interval, mix, out, smooth } from './timing.mjs';

// Manually traced on the supplied lateral photograph (698 x 299 pixels).
// They travel from the eyestay down the injection-moulded ribs.
const ribs = [
  [
    [101, 80],
    [83, 97],
    [43, 119],
    [49, 142],
  ],
  [
    [218, 51],
    [180, 72],
    [106, 126],
    [92, 159],
  ],
  [
    [298, 46],
    [269, 73],
    [192, 126],
    [171, 162],
  ],
  [
    [382, 82],
    [361, 109],
    [291, 125],
    [292, 169],
  ],
  [
    [458, 110],
    [429, 132],
    [414, 145],
    [451, 202],
  ],
  [
    [551, 130],
    [510, 151],
    [501, 177],
    [513, 202],
  ],
  [
    [617, 143],
    [584, 160],
    [579, 175],
    [582, 192],
  ],
  [
    [654, 148],
    [643, 156],
    [634, 171],
    [633, 182],
  ],
];

function drawRibs(d, center, width, angle, time) {
  const { c, transform } = d;
  transform(center.x, center.y, angle, () => {
    c.scale(width / 698, width / 698);
    c.translate(-349, -149.5);
    c.lineCap = 'round';
    ribs.forEach(([a, b, k, e], i) => {
      const p = interval(time, i * 0.12, 1.45 + i * 0.12);
      if (p <= 0) return;
      c.beginPath();
      const points = Math.max(2, Math.ceil(40 * p));
      for (let j = 0; j <= points; j++) {
        const t = (p * j) / points,
          v = 1 - t;
        const x = v ** 3 * a[0] + 3 * v * v * t * b[0] + 3 * v * t * t * k[0] + t ** 3 * e[0];
        const y = v ** 3 * a[1] + 3 * v * v * t * b[1] + 3 * v * t * t * k[1] + t ** 3 * e[1];
        if (!j) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
      c.strokeStyle = '#e2ffff';
      c.lineWidth = 1.55;
      c.stroke();
    });
  });
}

export function skyPose(d, beat) {
  const { m, w, h } = d;
  const enter = out(interval(beat, 0, 3.4)),
    exit = smooth(6, 8, beat);
  const cx = w * (m ? 0.54 : 0.68),
    cy = h * (m ? 0.53 : 0.52);
  const shoeW = w * (m ? 0.86 : 0.56) * mix(0.84, 1, enter) * (1 + 0.032 * exit);
  const turn = mix(-0.225, -0.083, enter) + 0.04 * Math.sin(beat * 0.37);
  return {
    x: cx + (1 - enter) * w * 0.045,
    y: cy + (1 - enter) * h * 0.05 - h * 0.017 * Math.sin(beat * 0.59),
    width: shoeW,
    angle: turn,
  };
}

export function aperture(d, beat, pose = skyPose(d, beat)) {
  const { c, m, w, h, margin, spot, rect, still, ellipsePoint, disc, orbit, fade, label, brand, clip } = d;
  const cx = w * (m ? 0.54 : 0.68),
    cy = h * (m ? 0.53 : 0.52);
  const shoeW = pose.width;
  rect(0, 0, w, h, color.night);
  spot(cx, cy, w * 0.67, h * 0.69, '31,99,115', 0.58);
  spot(cx - w * 0.09, cy + h * 0.33, w * 0.45, h * 0.12, '18,77,88', 0.42);
  const bx = cx,
    by = cy + h * 0.042;
  const rx = shoeW * 0.615,
    ry = shoeW * 0.19,
    tilt = -0.2;
  glassAperture(d, { cx: bx, cy: by, span: shoeW, angle: tilt, beat, front: false });
  const phase = -2.9 + beat * 0.67;
  const arc = c.createLinearGradient(cx - rx, cy, cx + rx, cy + ry);
  arc.addColorStop(0, '#38707f');
  arc.addColorStop(0.48, '#f1ffdf');
  arc.addColorStop(0.75, '#82f4fd');
  arc.addColorStop(1, '#38819a');
  orbit(bx, by, rx, ry, tilt, phase - 1.72, phase, arc, 2.1);
  const [dx, dy] = ellipsePoint(bx, by, rx, ry, tilt, phase);
  spot(dx, dy, 20, 20, '135,242,246', 0.63);
  disc(dx, dy, 2.9, '#f2ffff');
  d.dust(beat);
  spot(cx, cy + h * 0.27, shoeW * 0.38, h * 0.038, '0,3,8', 0.65);
  still('sky', pose.x, pose.y, pose.width, pose.angle);
  glassAperture(d, { cx: bx, cy: by, span: shoeW, angle: tilt, beat, front: true, intensity: 0.72 });
  // The moving arc passes behind the product for its far half.
  const front = phase % (Math.PI * 2);
  if (front > 0.15 && front < 2.65) {
    orbit(bx, by, rx, ry, tilt, Math.max(0.15, phase - 0.85), phase, arc, 1.6);
    disc(dx, dy, 2.7, '#efffff');
  }
  const sx = margin,
    base = m ? h * 0.76 : h * 0.51;
  const size = m ? 119 : 151;
  clip(sx - 8, base - size * 0.89, w * 0.55, size, () => {
    composeTitle(d, 'Air in', sx, base, size, beat, -0.1, { weight: 710, travel: 0.83, duration: 1.7 });
  });
  clip(sx - 10, base + size * 0.02, w * (m ? 0.88 : 0.47), size * 0.93, () => {
    composeTitle(d, 'motion.', sx + 6, base + size * 0.85, size * 1.02, beat, 0.44, {
      weight: 400,
      family: 'Georgia',
      italic: true,
      tracking: -0.065,
      fill: color.ice,
      delay: 0.11,
      duration: 1.8,
      travel: 0.92,
    });
  });
  brand(margin, h * 0.102, m ? 30 : 34, color.paper);
  const footer = m ? h * 0.953 : h * 0.922;
  fade(0.78, () => label('NIKE AIR MAX PLUS', margin, footer, '#d5e7eb', 'left', 17));
  label('SKY BLUE', w - margin, footer, '#c1f4fa', 'right', 17);
}

export function waveStudy(d, beat) {
  const { c, m, w, h, margin, rect, type, label, still, clip, fade, spot, line } = d;
  rect(0, 0, w, h, '#cfe4e3');
  const cx = w * (m ? 0.53 : 0.63),
    cy = h * (m ? 0.49 : 0.53);
  const size = w * (m ? 1.08 : 0.79) * (1 + 0.008 * beat);
  const angle = mix(-0.16, -0.048, smooth(0, 8, beat));
  // A large crop follows the actual wave cage. Its left edge registers to
  // the same image on the dark drafting plate throughout the moving wipe.
  still('sky', cx, cy, size, angle);
  const boundary = w * mix(m ? 0.37 : 0.27, 0.68, smooth(0.3, 6.5, beat));
  const lean = m ? h * 0.15 : h * 0.21;
  c.save();
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(boundary + lean, 0);
  c.lineTo(boundary - lean, h);
  c.lineTo(0, h);
  c.closePath();
  c.clip();
  rect(0, 0, w, h, '#0d3640');
  spot(cx, cy, w * 0.55, h * 0.59, '63,147,149', 0.42);
  for (let i = 0; i < 10; i++) {
    d.orbit(
      cx - w * 0.2,
      cy + h * 0.05,
      w * (0.26 + i * 0.015),
      h * (0.36 + i * 0.022),
      -0.36,
      -1.0,
      2.9,
      'rgba(144,229,226,' + (i % 3 === 0 ? 0.13 : 0.065) + ')',
      1.1,
    );
  }
  fade(0.69, () => still('sky-contour', cx, cy, size, angle));
  drawRibs(d, { x: cx, y: cy }, size, angle, beat + 0.15);
  c.restore();
  line(boundary + lean, 0, boundary - lean, h, '#e5ffff', 1.5);
  const top = m ? h * 0.13 : h * 0.16;
  label('SKY BLUE', margin, top - 31, '#b5e4e3', 'left', 17);
  type('The wave.', margin, top + (m ? 65 : 86), m ? 99 : 125, { weight: 690 });
  // Editorial caption is on the dark plate to stay readable over the shoe.
  const yy = h * (m ? 0.852 : 0.855);
  clip(margin - 3, yy - 30, w * 0.45, 75, () => {
    type('Moulded cage', margin, yy + 25 * (1 - out(interval(beat, 1, 2.6))), m ? 35 : 40, {
      fill: '#ebfafa',
      weight: 580,
      tracking: -0.044,
    });
  });
  // The annotation attaches to the same point on the leather rib throughout
  // the camera move. Its leader never drifts across the mesh.
  const anchorX = ((302 - 349) * size) / 698;
  const anchorY = ((148 - 149.5) * size) / 698;
  const tx = cx + anchorX * Math.cos(angle) - anchorY * Math.sin(angle);
  const ty = cy + anchorX * Math.sin(angle) + anchorY * Math.cos(angle);
  const startX = margin + (m ? 19 : 22),
    startY = yy - (m ? 40 : 48);
  const elbowX = startX + w * (m ? 0.12 : 0.13),
    elbowY = startY - (m ? 15 : 18);
  const ingress = smooth(2.25, 3.45, beat);
  fade(0.79 * ingress, () => {
    line(startX, startY, elbowX, elbowY, '#bbdee1', 1.4);
    line(elbowX, elbowY, mix(elbowX, tx, ingress), mix(elbowY, ty, ingress), '#bbdee1', 1.4);
    if (ingress > 0.99) {
      d.orbit(tx, ty, m ? 7 : 8, m ? 7 : 8, 0, 0, Math.PI * 2, '#f0ffff', 1.5);
      d.disc(tx, ty, 1.8, '#f0ffff');
    }
  });
  fade(smooth(3.2, 4.2, beat) * (1 - smooth(6.4, 7.8, beat)), () => {
    // A small registration mark tracks the drafting edge, outside the product.
    const ey = h * 0.84,
      ex = boundary + lean * (1 - (2 * ey) / h);
    line(ex - 8, ey, ex + 8, ey, '#e7ffff', 1);
    line(ex, ey - 8, ex, ey + 8, '#e7ffff', 1);
  });
}
