// Sculptural elements in the film are drawn in camera space. The shoes are
// photographs, composited between the rear and front faces of the aperture.
const tau = Math.PI * 2;

function path(c, points) {
  c.beginPath();
  c.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
}
export function glassAperture(d, { cx, cy, span, angle, beat, front = false, intensity = 1 }) {
  const { c } = d;
  const count = 9,
    radius = span * 0.618,
    phase = beat * 0.215;
  function point(t, thickness = 0) {
    const r = radius + thickness;
    // Rotate the ellipse in its own plane, then lean it towards the lens.
    const x = r * Math.cos(t),
      deep = r * Math.sin(t) * 0.91;
    const y = r * Math.sin(t) * 0.3 + span * 0.009 * Math.sin(t * 3 + phase);
    const magnify = 1 / (1 - deep / (span * 3.95));
    return [
      cx + (x * Math.cos(angle) - y * Math.sin(angle)) * magnify,
      cy + (x * Math.sin(angle) + y * Math.cos(angle)) * magnify,
      deep,
    ];
  }
  c.save();
  for (let row = 0; row < count; row++) {
    const width = (row - (count - 1) / 2) * span * 0.0048;
    const arc = [];
    for (let j = 0; j <= 84; j++) {
      const t = front ? (j * Math.PI) / 84 : Math.PI + (j * Math.PI) / 84;
      arc.push(point(t, width));
    }
    const g = c.createLinearGradient(cx - span * 0.62, cy, cx + span * 0.7, cy);
    const peak = 0.17 * Math.sin(phase) + 0.46;
    const profile = row === 0 || row === count - 1 ? 0.79 : 0.26;
    g.addColorStop(0, 'rgba(84,173,191,.08)');
    g.addColorStop(peak * 0.75, 'rgba(109,206,224,' + 0.3 * profile + ')');
    g.addColorStop(peak, 'rgba(219,255,245,' + profile + ')');
    g.addColorStop(Math.min(0.89, peak + 0.2), 'rgba(86,173,193,' + 0.47 * profile + ')');
    g.addColorStop(1, 'rgba(190,229,229,.14)');
    path(c, arc);
    c.globalAlpha = intensity;
    c.lineWidth = row === 0 || row === count - 1 ? 1.6 : 1.0;
    c.strokeStyle = g;
    c.stroke();
  }
  // Only a few small areas catch the moving strip light at full brightness.
  for (let k = 0; k < 2; k++) {
    const base = (phase + k * 2.83 + 0.27) % tau;
    if (Math.sin(base) > 0 !== front) continue;
    const arr = [];
    for (let j = 0; j <= 18; j++) arr.push(point(base - 0.15 + j * 0.012, span * 0.0185));
    path(c, arr);
    c.lineWidth = 2.3;
    c.strokeStyle = '#c0f4e8';
    c.globalAlpha = 0.79 * intensity;
    c.stroke();
  }
  c.restore();
}
