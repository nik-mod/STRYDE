import { clamp, mix } from './timing.mjs';

export const color = {
  night: '#07161e',
  midnight: '#0a222c',
  paper: '#f2efe7',
  black: '#13191c',
  ice: '#a4ecf4',
  cyan: '#53d9ed',
  ocean: '#1b4888',
  ink: '#163342',
};

export async function loadPlates() {
  const names = [
    'sky',
    'sky-contour',
    'sky-overhead',
    'sky-pair',
    'sky-rear',
    'drift',
    'drift-pair',
    'navy',
    'lace-macro',
    'air-macro',
  ];
  const photos = new Map(
    await Promise.all(
      names.map(async (name) => {
        const image = new Image();
        image.src = new URL('./plates/' + name + '.webp', import.meta.url);
        await image.decode();
        return [name, image];
      }),
    ),
  );
  const families = [
    ['Archivo', 'archivo-var.woff2', 'normal'],
    ['Archivo', 'archivo-var-italic.woff2', 'italic'],
  ];
  await Promise.all(
    families.map(async ([family, file, style]) => {
      const face = new FontFace(
        family,
        'url(' + new URL('../../design/assets/' + file, import.meta.url) + ')',
        { weight: '100 900', stretch: '62% 125%', style },
      );
      document.fonts.add(await face.load());
    }),
  );
  return photos;
}

export function makeDrawing(canvas, photos) {
  const c = canvas.getContext('2d', { alpha: false });
  const m = canvas.height > canvas.width;
  const w = m ? 800 : 1600;
  const h = m ? 1000 : 900;
  const px = canvas.width / w;
  c.setTransform(px, 0, 0, px, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  const unit = m ? 0.83 : 1;
  const margin = m ? 43 : 75;

  function rect(x, y, width, height, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, width, height);
  }
  function shape(points, fill) {
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = fill;
    c.fill();
  }
  function line(x1, y1, x2, y2, stroke, width = 1) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
  function clip(x, y, width, height, draw) {
    c.save();
    c.beginPath();
    c.rect(x, y, width, height);
    c.clip();
    draw();
    c.restore();
  }
  function transform(x, y, angle, draw) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    draw();
    c.restore();
  }
  function fade(amount, draw) {
    if (amount <= 0) return;
    c.save();
    c.globalAlpha *= clamp(amount);
    draw();
    c.restore();
  }
  function gradient(x, y, rx, ry, stops) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    stops.forEach(([a, b]) => g.addColorStop(a, b));
    rect(-1, -1, 2, 2, g);
    c.restore();
  }
  function spot(x, y, rx, ry, rgb, power) {
    gradient(x, y, rx, ry, [
      [0, 'rgba(' + rgb + ',' + power + ')'],
      [1, 'rgba(' + rgb + ',0)'],
    ]);
  }
  function type(text, x, y, size, options = {}) {
    const {
      fill = color.paper,
      weight = 700,
      italic = false,
      align = 'left',
      tracking = -0.055,
      family = 'Archivo',
      outline = 0,
    } = options;
    c.save();
    c.font = (italic ? 'italic ' : '') + weight + ' ' + size + 'px ' + family;
    c.letterSpacing = size * tracking + 'px';
    c.textAlign = align;
    if (outline) {
      c.strokeStyle = fill;
      c.lineWidth = outline;
      c.strokeText(text, x, y);
    } else {
      c.fillStyle = fill;
      c.fillText(text, x, y);
    }
    c.restore();
  }
  function label(s, x, y, fill = color.paper, align = 'left', size = 16) {
    type(s, x, y, size * unit, { weight: 590, tracking: 0.075, fill, align });
  }
  function brand(x, y, size, fill) {
    type('STRYDE', x, y, size, { italic: true, weight: 900, tracking: -0.055, fill });
  }
  function still(key, x, y, width, angle = 0) {
    const img = photos.get(key);
    const height = (width * img.height) / img.width;
    transform(x, y, angle, () => c.drawImage(img, -width / 2, -height / 2, width, height));
  }
  // Focus is a point in original image coordinates. Clamp it to keep the frame filled.
  function photo(key, x, y, width, height, zoom = 1, fx = 0.5, fy = 0.5) {
    const img = photos.get(key);
    const k = Math.max(width / img.width, height / img.height) * Math.max(1, zoom);
    const sw = width / k,
      sh = height / k;
    const sx = clamp(img.width * fx - sw / 2, 0, img.width - sw);
    const sy = clamp(img.height * fy - sh / 2, 0, img.height - sh);
    c.drawImage(img, sx, sy, sw, sh, x, y, width, height);
  }
  function rule(x, y, width, ink) {
    rect(x, y, width, 1.4, ink);
  }
  function disc(x, y, r, fill) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = fill;
    c.fill();
  }
  function orbit(cx, cy, rx, ry, angle, t0, t1, stroke, width = 1) {
    c.beginPath();
    c.ellipse(cx, cy, rx, ry, angle, t0, t1);
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
  function ellipsePoint(cx, cy, rx, ry, angle, phase) {
    const x = rx * Math.cos(phase),
      y = ry * Math.sin(phase);
    return [cx + x * Math.cos(angle) - y * Math.sin(angle), cy + x * Math.sin(angle) + y * Math.cos(angle)];
  }
  // A few deliberately defocused, slow-moving points keep dark space dimensional.
  function dust(t, opacity = 0.4) {
    const fract = (n) => n - Math.floor(n);
    const noise = (n) => fract(Math.sin(132.13 * n + 7.19) * 12851.77);
    for (let i = 0; i < 32; i++) {
      const x = fract(noise(i) + t * (0.0003 + noise(i + 38) * 0.0009)) * w;
      const y = h * noise(i + 72) + 5 * Math.sin(t * 0.09 + i);
      disc(
        x,
        y,
        mix(0.7, 2, noise(i + 15)),
        'rgba(200,237,241,' + opacity * (0.12 + 0.4 * noise(i + 91)) + ')',
      );
    }
  }
  return {
    canvas,
    c,
    w,
    h,
    unit,
    px,
    m,
    margin,
    photos,
    rect,
    shape,
    line,
    clip,
    transform,
    fade,
    gradient,
    spot,
    type,
    label,
    brand,
    still,
    photo,
    rule,
    disc,
    orbit,
    ellipsePoint,
    dust,
  };
}
