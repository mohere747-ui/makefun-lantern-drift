// The chart screen: the whole drift at once. Systems are stars with their planets as
// dots; the current ship is a small cutter at its node; the route to the selected
// system is drawn as a live plan with the fuel and days the jump will take. Hidden
// systems are simply not on the chart yet — a discovery puts them here.
import { PALETTE, TYPE_STYLE } from '../config.js';
import { jumpDays, jumpFuel } from '../galaxy.js';
import { chartGrid, nebula, panel, roundRect, starField, text, wrap } from './draw.js';

const MAP = { x: 14, y: 74, w: 872, h: 632 };
const DESIGN = { w: 1300, h: 850 };
const scale = Math.min((MAP.w - 28) / DESIGN.w, (MAP.h - 28) / DESIGN.h);
const offsetX = MAP.x + (MAP.w - DESIGN.w * scale) / 2;
const offsetY = MAP.y + (MAP.h - DESIGN.h * scale) / 2;

export function toScreen(x, y) {
  return { x: offsetX + x * scale, y: offsetY + y * scale };
}

export function screenToMap(x, y) {
  return { x: (x - offsetX) / scale, y: (y - offsetY) / scale };
}

function isMapped(game, system) {
  if (system.id === game.current || system.id === 'lantern') return true;
  return Boolean(game.discovered[system.id]);
}

function nodeColor(system) {
  if (system.lantern) return '#ff6bd6';
  if (system.station) return '#8ef0b0';
  return system.star.tint;
}

function drawBackdrop(ctx, time) {
  ctx.save();
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.fillStyle = 'rgba(5,8,16,0.92)';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = '#060a12';
  ctx.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
  nebula(ctx, MAP.x, MAP.y, MAP.w, MAP.h, { color: '40,90,150', alpha: 0.3, seed: 5, blobs: 4 });
  nebula(ctx, MAP.x + MAP.w * 0.8, MAP.y + MAP.h * 0.2, MAP.w * 0.7, MAP.h * 0.9, { color: '120,60,140', alpha: 0.2, seed: 9, blobs: 3 });
  starField(ctx, MAP.x, MAP.y, MAP.w, MAP.h, time, { count: 210, seed: 41, parallaxX: 0, parallaxY: 0, maxBright: 0.55 });
  chartGrid(ctx, MAP.x, MAP.y, MAP.w, MAP.h, { step: 44, alpha: 0.045 });
  ctx.restore();

  ctx.save();
  roundRect(ctx, MAP.x, MAP.y, MAP.w, MAP.h, 14);
  ctx.strokeStyle = 'rgba(120,170,220,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function drawPlanetDots(ctx, system, sx, sy, time) {
  system.planets.slice(0, 5).forEach((planet, index) => {
    const angle = planet.phase + time * 0.04;
    const distance = 12 + (index % 3) * 8;
    const x = sx + Math.cos(angle) * distance;
    const y = sy + Math.sin(angle) * distance * 0.72;
    const style = TYPE_STYLE[planet.type] ?? TYPE_STYLE.rock;
    ctx.fillStyle = style.fill;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawSystem(ctx, system, sx, sy, time, game, selected) {
  const discovered = isMapped(game, system);
  if (!discovered) return;
  const isCurrent = system.id === game.current;
  const isLantern = Boolean(system.lantern);
  const open = isLantern && game.fragments >= 4;
  const foundLight = system.light && game.lightsFound.includes(system.light.id);
  const baseRadius = isLantern ? 26 : 15;

  // Outer glow.
  const glowRadius = (isLantern ? 90 : baseRadius) * (open ? 2.4 : 1.35);
  const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowRadius);
  glow.addColorStop(0, isLantern ? `rgba(255,140,230,${open ? 0.34 : 0.14})` : 'rgba(120,200,255,0.16)');
  glow.addColorStop(0.45, isLantern ? 'rgba(255,120,220,0.07)' : 'rgba(90,170,255,0.05)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - glowRadius, sy - glowRadius, glowRadius * 2, glowRadius * 2);

  if (foundLight) {
    const pulse = 0.5 + Math.sin(time * 2.4) * 0.5;
    ctx.save();
    ctx.strokeStyle = `rgba(255,202,107,${0.35 + pulse * 0.35})`;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(sx, sy, baseRadius + 9 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // The star itself.
  ctx.save();
  const core = ctx.createRadialGradient(sx - 2, sy - 2, 1, sx, sy, baseRadius);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.45, system.star.tint);
  core.addColorStop(1, 'rgba(80,110,180,0.9)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(sx, sy, baseRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (system.station) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(time * 0.4);
    ctx.strokeStyle = 'rgba(142,240,176,0.85)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius + 7, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(142,240,176,0.9)';
    ctx.fillRect(-2, -baseRadius - 12, 4, 5);
    ctx.restore();
  }

  drawPlanetDots(ctx, system, sx, sy, time);

  if (isCurrent) {
    // The cutter: a small amber silhouette at the node, with a glow so it reads at a glance.
    ctx.save();
    const pulse = 0.7 + Math.sin(time * 3) * 0.15;
    ctx.globalAlpha = pulse;
    const glow = ctx.createRadialGradient(sx + 18, sy - 16, 0, sx + 18, sy - 16, 26);
    glow.addColorStop(0, 'rgba(255,202,107,0.45)');
    glow.addColorStop(1, 'rgba(255,202,107,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 10, sy - 44, 72, 72);
    ctx.restore();
    ctx.save();
    ctx.translate(sx + 20, sy - 16);
    ctx.rotate(-0.25);
    ctx.scale(1.7, 1.7);
    ctx.fillStyle = 'rgba(255,214,130,0.98)';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-6, -5);
    ctx.lineTo(-2.5, 0);
    ctx.lineTo(-6, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fillRect(-3.5, -1.6, 5, 3.2);
    ctx.restore();
    text(ctx, 'YOU', sx + 20, sy + 14, {
      size: 9,
      color: 'rgba(255,214,130,0.9)',
      align: 'center',
      spacing: 1,
    });
  }

  if (selected) {
    const pulse = 0.5 + Math.sin(time * 3) * 0.5;
    ctx.save();
    ctx.strokeStyle = `rgba(102,224,255,${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(sx, sy, 22 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const labelColor = selected ? '#bfefff' : isCurrent ? '#ffdb9a' : isLantern ? '#f0a8e8' : 'rgba(190,205,225,0.72)';
  text(ctx, system.name, sx, sy + (isLantern ? 46 : 34), {
    size: isLantern ? 12 : 11,
    color: labelColor,
    align: 'center',
    weight: selected ? '700' : '400',
  });
  if (system.station) {
    text(ctx, 'STATION', sx, sy + (isLantern ? 59 : 45), {
      size: 8,
      color: 'rgba(142,240,176,0.75)',
      align: 'center',
    });
  }
  if (isLantern) {
    text(ctx, game.fragments >= 4 ? 'OPEN' : 'UNARCHIVED', sx, sy + (isLantern ? 59 : 45), {
      size: 8,
      color: game.fragments >= 4 ? 'rgba(255,140,230,0.95)' : 'rgba(240,168,232,0.7)',
      align: 'center',
    });
  }
}

function drawRoute(ctx, game, time) {
  const from = game.current;
  const to = game.selected;
  if (to === from) return;
  const start = game.systems.find((entry) => entry.id === from);
  const end = game.systems.find((entry) => entry.id === to);
  if (!start || !end || !isMapped(game, end)) return;
  const a = toScreen(start.x, start.y);
  const b = toScreen(end.x, end.y);
  const fuel = jumpFuel(from, to, game.upgrades);
  const days = jumpDays(from, to);
  const affordable = fuel <= game.fuel && game.days + days <= 120;

  ctx.save();
  ctx.setLineDash([6, 7]);
  ctx.lineDashOffset = -time * 12;
  ctx.strokeStyle = affordable ? 'rgba(102,224,255,0.65)' : 'rgba(255,107,107,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();

  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  const label = `${fuel} FUEL · ${days} D`;
  ctx.save();
  const width = ctx.measureText(label).width + 18;
  roundRect(ctx, midX - width / 2, midY - 15, width, 26, 6);
  ctx.fillStyle = 'rgba(6,10,18,0.9)';
  ctx.fill();
  ctx.strokeStyle = affordable ? 'rgba(102,224,255,0.4)' : 'rgba(255,107,107,0.4)';
  ctx.stroke();
  text(ctx, label, midX, midY + 4, {
    size: 11,
    color: affordable ? '#bfefff' : '#ff9a9a',
    align: 'center',
    weight: '700',
  });
  ctx.restore();
}

export function drawMap(ctx, game, time) {
  drawBackdrop(ctx, time);
  const mapped = game.systems.filter((system) => isMapped(game, system));
  for (const system of mapped) {
    const point = toScreen(system.x, system.y);
    drawSystem(ctx, system, point.x, point.y, time, game, system.id === game.selected);
  }
  drawRoute(ctx, game, time);
}