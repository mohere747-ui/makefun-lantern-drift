// Backgrounds: the deep-space wash behind the map, the starfield the flight screen
// parries past, and the title's large planet. No images; everything is generated.
import { nebula, starField } from './draw.js';

export function drawDeepBackground(ctx, width, height, time, options = {}) {
  const { density = 1, seed = 11, tint = '120,170,255' } = options;
  const gradient = ctx.createRadialGradient(width * 0.5, height * 0.42, 40, width * 0.5, height * 0.5, Math.max(width, height) * 0.85);
  gradient.addColorStop(0, '#0b1222');
  gradient.addColorStop(0.5, '#070b14');
  gradient.addColorStop(1, '#04060b');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  nebula(ctx, 0, 0, width, height, { color: tint, alpha: 0.32, seed, blobs: 6 });
  nebula(ctx, width * 0.15, height * 0.8, width * 0.6, height * 0.7, { color: '90,50,130', alpha: 0.2, seed: seed + 4, blobs: 3 });
  starField(ctx, 0, 0, width, height, time, { count: Math.floor(150 * density), seed, parallaxX: Math.sin(time * 0.05) * 12, parallaxY: Math.cos(time * 0.04) * 8 });
}

export function drawTitleBackdrop(ctx, width, height, time) {
  drawDeepBackground(ctx, width, height, time, { density: 1.15, seed: 23 });
  // A large planet low-right, lit from the upper left, with a thin ring.
  const x = width * 0.82;
  const y = height * 0.72;
  const radius = 168;
  const glow = ctx.createRadialGradient(x - radius * 0.4, y - radius * 0.5, radius * 0.1, x, y, radius * 2.1);
  glow.addColorStop(0, 'rgba(255,190,130,0.20)');
  glow.addColorStop(0.45, 'rgba(120,150,255,0.08)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 2.2, y - radius * 2.2, radius * 4.4, radius * 4.4);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.35);
  ctx.beginPath();
  ctx.ellipse(0, 0, radius * 1.75, radius * 0.42, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(160,200,255,0.22)';
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.restore();

  const surface = ctx.createRadialGradient(x - radius * 0.45, y - radius * 0.55, radius * 0.1, x, y, radius);
  surface.addColorStop(0, '#d9c7a8');
  surface.addColorStop(0.45, '#8d7a63');
  surface.addColorStop(0.8, '#3d3a45');
  surface.addColorStop(1, '#12141c');
  ctx.fillStyle = surface;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = 'rgba(20,30,60,0.35)';
  for (let index = 0; index < 26; index += 1) {
    const angle = (index / 26) * Math.PI * 2 + time * 0.01;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(angle) * radius * 0.5, y + Math.sin(angle) * radius * 0.5, radius * (0.15 + (index % 5) * 0.06), radius * 0.08, angle, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}