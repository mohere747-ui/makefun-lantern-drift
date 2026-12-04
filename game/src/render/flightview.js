// The flight screen: camera, the star, bodies, station, asteroids, the ship and its
// exhaust, the scan cone and the survey reticle. Drawing only — the world and ship
// modules supply the numbers. This is the screen that has to feel like flying, so the
// light comes from the star, the thrust leaves a trail, and the scan touches what it finds.
import { PALETTE, SHIP, TYPE_STYLE } from '../config.js';
import { scanTarget } from '../scan.js';
import { starField, text } from './draw.js';

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function rand01(seed, index) {
  const value = Math.sin(seed + index * 127.1) * 43758.5453;
  return value - Math.floor(value);
}

function drawStar(ctx, world) {
  const star = world.star;
  const x = star.x ?? 0;
  const y = star.y ?? 0;
  const isLantern = Boolean(star.lantern);
  const radius = isLantern ? 96 : (star.r ?? 20);
  const pulse = isLantern ? 1 + Math.sin(world.time * 1.6) * 0.035 : 1;

  const glow = ctx.createRadialGradient(x, y, radius * 0.2, x, y, radius * (isLantern ? 7 : 4.2) * pulse);
  glow.addColorStop(0, isLantern ? 'rgba(255,246,216,0.55)' : 'rgba(255,225,170,0.30)');
  glow.addColorStop(0.25, isLantern ? 'rgba(255,200,140,0.16)' : 'rgba(255,200,140,0.10)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius * 8, y - radius * 8, radius * 16, radius * 16);

  const core = ctx.createRadialGradient(x - radius * 0.2, y - radius * 0.2, 0, x, y, radius);
  core.addColorStop(0, '#ffffff');
  core.addColorStop(0.35, isLantern ? '#fff6d8' : '#ffe6bd');
  core.addColorStop(0.75, isLantern ? '#ffcf7a' : '#ffc98a');
  core.addColorStop(1, 'rgba(255,180,120,0.15)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  if (isLantern) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,220,180,0.28)';
    ctx.lineWidth = 1.4;
    for (let index = 0; index < 12; index += 1) {
      const angle = (index / 12) * Math.PI * 2 + world.time * 0.08;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.6, angle, angle + 0.22);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawAsteroids(ctx, world) {
  for (const asteroid of world.asteroids) {
    ctx.fillStyle = `rgba(150,155,170,${0.25 + asteroid.shade * 0.4})`;
    ctx.beginPath();
    ctx.arc(asteroid.x, asteroid.y, asteroid.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(220,225,240,0.18)';
    ctx.beginPath();
    ctx.arc(asteroid.x - asteroid.r * 0.3, asteroid.y - asteroid.r * 0.3, asteroid.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSurface(ctx, body, seed) {
  const style = TYPE_STYLE[body.type] ?? TYPE_STYLE.rock;
  if (body.type === 'gas') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(body.x, body.y);
    ctx.rotate(-0.18);
    for (let index = 0; index < 8; index += 1) {
      const y = -body.r + (index / 8) * body.r * 2;
      ctx.strokeStyle = index % 2 ? 'rgba(255,235,210,0.16)' : 'rgba(90,50,30,0.18)';
      ctx.lineWidth = 2 + rand01(seed, index) * 5;
      ctx.beginPath();
      ctx.moveTo(-body.r, y);
      ctx.quadraticCurveTo(0, y + 3, body.r, y - 2);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (body.type === 'ocean') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(18,55,90,0.55)';
    for (let index = 0; index < 7; index += 1) {
      const x = body.x + (rand01(seed, index) - 0.5) * body.r * 1.7;
      const y = body.y + (rand01(seed, index + 9) - 0.5) * body.r * 1.7;
      ctx.beginPath();
      ctx.ellipse(x, y, body.r * (0.12 + rand01(seed, index + 3) * 0.22), body.r * (0.08 + rand01(seed, index + 5) * 0.16), rand01(seed, index + 7) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (body.type === 'garden') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(40,90,45,0.55)';
    for (let index = 0; index < 9; index += 1) {
      const x = body.x + (rand01(seed, index) - 0.5) * body.r * 1.8;
      const y = body.y + (rand01(seed, index + 4) - 0.5) * body.r * 1.8;
      ctx.beginPath();
      ctx.arc(x, y, body.r * (0.08 + rand01(seed, index + 8) * 0.18), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Rocky, icy, desert, ash and debris: craters and patches.
  ctx.save();
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r, 0, Math.PI * 2);
  ctx.clip();
  const count = body.type === 'ice' ? 7 : 11;
  for (let index = 0; index < count; index += 1) {
    const x = body.x + (rand01(seed, index) - 0.5) * body.r * 1.8;
    const y = body.y + (rand01(seed, index + 5) - 0.5) * body.r * 1.8;
    const radius = body.r * (0.05 + rand01(seed, index + 2) * 0.17);
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = index % 3 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.07)';
    ctx.fill();
    if (index % 4 === 0) {
      ctx.beginPath();
      ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fill();
    }
  }
  if (body.type === 'ice' || body.type === 'desert') {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.ellipse(body.x, body.y - body.r * 0.62, body.r * 0.62, body.r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRings(ctx, body) {
  if (body.type !== 'rock' && body.type !== 'gas') return;
  if (body.r < 20) return;
  ctx.save();
  ctx.translate(body.x, body.y);
  ctx.rotate(-0.42);
  ctx.strokeStyle = 'rgba(220,230,255,0.30)';
  ctx.lineWidth = Math.max(1.5, body.r * 0.07);
  ctx.beginPath();
  ctx.ellipse(0, 0, body.r * 1.9, body.r * 0.55, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(220,230,255,0.18)';
  ctx.lineWidth = Math.max(1, body.r * 0.035);
  ctx.beginPath();
  ctx.ellipse(0, 0, body.r * 2.15, body.r * 0.62, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawPlanet(ctx, body, time) {
  const seed = hashString(body.id);
  const x = body.x;
  const y = body.y;
  const r = body.r;

  // The star is at the origin: its direction lights the world.
  let lx = -x;
  let ly = -y;
  const length = Math.hypot(lx, ly) || 1;
  lx /= length;
  ly /= length;

  if (body.id === 'wreck') {
    drawWreck(ctx, body, time);
    return;
  }

  drawRings(ctx, body);

  const atmosphere = ctx.createRadialGradient(x + lx * r * 0.9, y + ly * r * 0.9, r * 0.6, x, y, r * 1.45);
  atmosphere.addColorStop(0, 'rgba(140,200,255,0.18)');
  atmosphere.addColorStop(1, 'rgba(140,200,255,0)');
  ctx.fillStyle = atmosphere;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.45, 0, Math.PI * 2);
  ctx.fill();

  const base = ctx.createRadialGradient(x + lx * r * 0.45, y + ly * r * 0.45, r * 0.1, x, y, r);
  const style = TYPE_STYLE[body.type] ?? TYPE_STYLE.rock;
  base.addColorStop(0, style.light);
  base.addColorStop(0.55, style.fill);
  base.addColorStop(1, style.dark);
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  drawSurface(ctx, body, seed);

  // Terminator: a soft shadow on the far side from the star.
  const shadow = ctx.createRadialGradient(x - lx * r * 1.2, y - ly * r * 1.2, r * 0.2, x, y, r * 1.6);
  shadow.addColorStop(0, 'rgba(0,0,0,0)');
  shadow.addColorStop(0.65, 'rgba(0,0,0,0.05)');
  shadow.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // A thin lit rim so the planet reads against black space.
  ctx.strokeStyle = 'rgba(210,235,255,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(x, y, r - 0.5, 0, Math.PI * 2);
  ctx.stroke();

  if (body.r > 34) {
    text(ctx, body.name, x, y + r + 16, {
      size: 11,
      color: 'rgba(220,235,255,0.72)',
      align: 'center',
      weight: '600',
    });
  }
}

function drawWreck(ctx, body, time) {
  const x = body.x;
  const y = body.y;
  const r = body.r;
  // A debris field: rocks, and the Petrel’s bridge intact in the middle, running lights on.
  for (let index = 0; index < 16; index += 1) {
    const angle = index * 2.399;
    const distance = r * (0.35 + ((index * 0.37) % 1) * 1.15);
    const px = x + Math.cos(angle) * distance;
    const py = y + Math.sin(angle) * distance * 0.8;
    const size = 1.5 + (index % 4) * 1.6;
    ctx.fillStyle = index % 3 === 0 ? 'rgba(220,225,240,0.65)' : 'rgba(140,145,160,0.55)';
    ctx.beginPath();
    ctx.arc(px, py, size, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.35);
  // The hull.
  ctx.fillStyle = '#9aa4b4';
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(12, -9);
  ctx.lineTo(-22, -7);
  ctx.lineTo(-30, 0);
  ctx.lineTo(-22, 7);
  ctx.lineTo(12, 9);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,235,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Bridge and running lights.
  ctx.fillStyle = 'rgba(160,240,255,0.9)';
  ctx.fillRect(-6, -4, 12, 4);
  ctx.fillStyle = '#ff6b6b';
  ctx.beginPath();
  ctx.arc(-26, 0, 2.2 + Math.sin(time * 3) * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#66e0ff';
  ctx.beginPath();
  ctx.arc(26, 0, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  text(ctx, 'THE WRECK · ANOMALOUS SIGNATURE', x, y + r + 26, {
    size: 11,
    color: 'rgba(255,202,107,0.9)',
    align: 'center',
    weight: '700',
  });
}

function drawStation(ctx, world, time) {
  const station = world.station;
  if (!station) return;
  const { x, y } = station;
  ctx.save();
  ctx.translate(x, y);

  // Docking beams toward the ship.
  ctx.strokeStyle = 'rgba(142,240,176,0.10)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-240, 210);
  ctx.stroke();

  ctx.fillStyle = 'rgba(120,220,255,0.10)';
  ctx.beginPath();
  ctx.arc(0, 0, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#b9c6d6';
  ctx.fillRect(-26, -18, 52, 36);
  ctx.fillStyle = '#6f7d90';
  ctx.fillRect(-14, -34, 28, 18);
  ctx.fillStyle = 'rgba(142,240,176,0.9)';
  for (let index = 0; index < 6; index += 1) {
    const angle = time * 0.8 + (index / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * 42, Math.sin(angle) * 18, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.rotate(time * 0.5);
  ctx.strokeStyle = 'rgba(160,210,255,0.5)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 74, 22, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  for (const [dx, dy] of [[-48, -30], [48, -30], [-48, 30], [48, 30]]) {
    ctx.fillStyle = 'rgba(255,202,107,0.9)';
    ctx.beginPath();
    ctx.arc(dx, dy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);

  if (ship.bumpFlash > 0) {
    ctx.globalAlpha = ship.bumpFlash * 0.5;
    ctx.strokeStyle = '#ff6b6b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Engine glow.
  if (ship.thrusting || ship.reversing) {
    const flick = 0.75 + Math.sin(time * 41) * 0.12 + Math.random() * 0.1;
    const glow = ctx.createRadialGradient(-16, 0, 0, -16, 0, 30 * flick);
    glow.addColorStop(0, 'rgba(190,240,255,0.85)');
    glow.addColorStop(0.4, 'rgba(80,200,255,0.35)');
    glow.addColorStop(1, 'rgba(40,120,255,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(-16, 0, 30 * flick, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hull.
  const hull = ctx.createLinearGradient(-18, -8, 18, 8);
  hull.addColorStop(0, '#5a6a80');
  hull.addColorStop(0.45, '#c9d6e6');
  hull.addColorStop(1, '#6d7d92');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(17, 0);
  ctx.lineTo(8, -7);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-18, -4);
  ctx.lineTo(-18, 4);
  ctx.lineTo(-8, 8);
  ctx.lineTo(8, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(225,240,255,0.65)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Wings.
  ctx.fillStyle = '#8fa0b5';
  ctx.beginPath();
  ctx.moveTo(2, -6);
  ctx.lineTo(-12, -18);
  ctx.lineTo(-4, -6);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 6);
  ctx.lineTo(-12, 18);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();

  // Cockpit.
  ctx.fillStyle = 'rgba(120,230,255,0.9)';
  ctx.beginPath();
  ctx.ellipse(2, -1.5, 5.5, 3.2, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(16.5, 0, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawParticles(ctx, ship) {
  for (const particle of ship.particles) {
    const alpha = Math.max(0, particle.life / particle.maxLife);
    if (particle.tint === 'scan') {
      ctx.fillStyle = `rgba(255,202,107,${alpha * 0.85})`;
    } else {
      ctx.fillStyle = `rgba(170,230,255,${alpha * 0.7})`;
    }
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawScan(ctx, ship, game, time) {
  if (!ship.scanning && !game.surveyTarget) return;

  if (ship.scanning) {
    const length = 560;
    const half = 0.9;
    ctx.save();
    const gradient = ctx.createRadialGradient(ship.x, ship.y, 8, ship.x, ship.y, length);
    gradient.addColorStop(0, 'rgba(102,224,255,0.14)');
    gradient.addColorStop(0.65, 'rgba(102,224,255,0.05)');
    gradient.addColorStop(1, 'rgba(102,224,255,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.arc(ship.x, ship.y, length, ship.angle - half, ship.angle + half);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(102,224,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.x + Math.cos(ship.angle) * length, ship.y + Math.sin(ship.angle) * length);
    ctx.stroke();
    ctx.restore();
  }

  const target = game.surveyTarget ?? (ship.scanning ? scanTarget(ship, game.world) : null);
  if (!target) return;

  const body = target.body;
  ctx.save();
  ctx.strokeStyle = 'rgba(102,224,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(body.x, body.y, body.r + 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(102,224,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(body.x, body.y);
  ctx.stroke();

  // Range ticks.
  for (let index = 0; index < 4; index += 1) {
    const angle = (index / 4) * Math.PI * 2 + time * 0.6;
    const radius = body.r + 14;
    ctx.beginPath();
    ctx.moveTo(body.x + Math.cos(angle) * (radius - 4), body.y + Math.sin(angle) * (radius - 4));
    ctx.lineTo(body.x + Math.cos(angle) * (radius + 4), body.y + Math.sin(angle) * (radius + 4));
    ctx.stroke();
  }

  if (game.surveyTarget === target && game.survey) {
    const progress = Math.max(0, Math.min(1, game.survey.progress));
    ctx.strokeStyle = 'rgba(142,240,176,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(body.x, body.y, body.r + 18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
    text(ctx, 'SURVEYING', body.x, body.y + body.r + 38, {
      size: 11,
      color: '#8ef0b0',
      align: 'center',
      weight: '700',
    });
  } else {
    text(ctx, 'LOCKED', body.x, body.y + body.r + 24, {
      size: 10,
      color: 'rgba(190,235,255,0.85)',
      align: 'center',
      weight: '700',
    });
  }
  ctx.restore();
}

export function drawFlight(ctx, game, time) {
  const ship = game.ship;
  const world = game.world;
  const camera = game.camera;

  ctx.fillStyle = '#04060b';
  ctx.fillRect(0, 0, 1280, 720);

  // Parallax stars, in screen space.
  starField(ctx, 0, 0, 1280, 720, time, {
    count: 170,
    seed: 71,
    parallaxX: -camera.x * 0.045,
    parallaxY: -camera.y * 0.045,
    maxBright: 0.7,
  });

  ctx.save();
  ctx.translate(640, 360);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);

  drawStar(ctx, world);
  drawAsteroids(ctx, world);
  for (const body of world.bodies) drawPlanet(ctx, body, time);
  drawStation(ctx, world, time);
  drawParticles(ctx, ship);
  drawShip(ctx, ship, time);
  drawScan(ctx, ship, game, time);

  ctx.restore();

  // Vignette.
  const vignette = ctx.createRadialGradient(640, 360, 240, 640, 360, 760);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, 1280, 720);

  if (game.toast && game.toast.t < 2.5) {
    const alpha = Math.min(1, game.toast.t * 4) * Math.min(1, (3.2 - game.toast.t) * 2);
    if (alpha > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      text(ctx, game.toast.text, 640, 646, {
        size: 15,
        color: game.toast.kind === 'light' ? '#ffca6b' : '#bfefff',
        align: 'center',
        weight: '700',
      });
      ctx.restore();
    }
  }
}