// Shared drawing primitives: rounded panels, text with a fixed stack, wrapping, and the
// background pieces (stars, nebulae, chart grid) used by both screens. Everything draws
// in the 1280x720 logical space; the canvas is scaled by the device pixel ratio once.
import { createRandom } from '../rng.js';

export function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, radius);
    return;
  }
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, options = {}) {
  const {
    fill = 'rgba(8,12,22,0.86)',
    line = 'rgba(120,170,220,0.22)',
    radius = 10,
    lineWidth = 1,
  } = options;
  ctx.save();
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

export function text(ctx, value, x, y, options = {}) {
  const {
    size = 16,
    color = '#e9eef8',
    align = 'left',
    baseline = 'alphabetic',
    font = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
    weight = '400',
    spacing = 0,
  } = options;
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing}px`;
  ctx.fillText(String(value), x, y);
  ctx.restore();
}

export function wrap(ctx, value, maxWidth) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function starField(ctx, x, y, w, h, time, options = {}) {
  const {
    count = 130,
    seed = 7,
    parallaxX = 0,
    parallaxY = 0,
    tint = '200,220,255',
    maxBright = 0.9,
  } = options;
  const random = createRandom(seed);
  ctx.save();
  for (let index = 0; index < count; index += 1) {
    const seedX = random();
    const seedY = random();
    const size = random() * random() * 1.8 + 0.3;
    const bright = random() * maxBright + 0.08;
    const depth = 0.3 + random() * 1.2;
    const sx = ((seedX * w - parallaxX * depth) % w + w) % w;
    const sy = ((seedY * h - parallaxY * depth) % h + h) % h;
    ctx.globalAlpha = bright;
    ctx.fillStyle = `rgba(${tint},1)`;
    ctx.beginPath();
    ctx.arc(x + sx, y + sy, size, 0, Math.PI * 2);
    ctx.fill();
    if (size > 1.5) {
      ctx.globalAlpha = bright * 0.22;
      ctx.beginPath();
      ctx.arc(x + sx, y + sy, size * 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function nebula(ctx, x, y, w, h, options = {}) {
  const { color = '30,60,110', alpha = 0.5, seed = 3, blobs = 5 } = options;
  const random = createRandom(seed);
  ctx.save();
  for (let index = 0; index < blobs; index += 1) {
    const bx = x + random() * w;
    const by = y + random() * h;
    const radius = 90 + random() * 240;
    const gradient = ctx.createRadialGradient(bx, by, 0, bx, by, radius);
    gradient.addColorStop(0, `rgba(${color},${alpha * (0.5 + random() * 0.5)})`);
    gradient.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(bx - radius, by - radius, radius * 2, radius * 2);
  }
  ctx.restore();
}

export function chartGrid(ctx, x, y, w, h, options = {}) {
  const { step = 40, color = '120,170,220', alpha = 0.07 } = options;
  ctx.save();
  ctx.strokeStyle = `rgba(${color},${alpha})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = x + step; gx < x + w; gx += step) {
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
  }
  for (let gy = y + step; gy < y + h; gy += step) {
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
  }
  ctx.stroke();
  ctx.restore();
}