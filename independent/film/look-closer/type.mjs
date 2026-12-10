// Position each glyph from measured advances in the actual film typeface.
// The leading letters crest first, then the phrase settles onto one baseline.
export function composeTitle(d, text, x, y, size, beat, start, options = {}) {
  const { c, transform, type, fade } = d;
  const {
    weight = 700,
    italic = false,
    family = 'Archivo',
    fill = '#f4f2e9',
    tracking = -0.053,
    delay = 0.105,
    travel = 0.62,
    duration = 1.7,
    angle = -0.09,
  } = options;
  c.save();
  c.font = (italic ? 'italic ' : '') + weight + ' ' + size + 'px ' + family;
  c.letterSpacing = tracking * size + 'px';
  let position = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const raw = Math.min(1, Math.max(0, (beat - start - i * delay) / duration));
    const remain = (1 - raw) ** 3;
    const left = x + position + size * 0.085 * remain;
    const top = y + size * travel * remain;
    if (char !== ' ' && raw > 0) {
      fade(Math.min(1, raw * 4.2), () =>
        transform(left, top, angle * remain, () => {
          type(char, 0, 0, size, { weight, italic, family, fill, tracking: 0 });
        }),
      );
    }
    // Prefix advances retain kerning between adjacent glyphs and the space.
    position = c.measureText(text.slice(0, i + 1)).width;
  }
  c.restore();
}
