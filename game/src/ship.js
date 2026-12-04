// The ship: rotation, thrust, drag, the star's pull, collisions, and the exhaust that
// makes thrust visible. It has no screen and no ideas about winning; it is a set of
// numbers that move, and stepShip returns what happened (a bump, a crash) so the game
// can charge fuel, log the event and play a sound.
import { SHIP } from './config.js';
import { createRandom } from './rng.js';

export function createShip() {
  return {
    x: 0,
    y: 520,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    scanning: false,
    thrusting: false,
    reversing: false,
    particles: [],
    sparkTimer: 0,
    exhaustTimer: 0,
    bumpFlash: 0,
    speed: 0,
  };
}

const random = createRandom(90210);

function pushParticle(ship, x, y, vx, vy, life, size, tint) {
  if (ship.particles.length > 220) ship.particles.splice(0, ship.particles.length - 220);
  ship.particles.push({ x, y, vx, vy, life, maxLife: life, size, tint });
}

export function stepShip(ship, input, dt, world) {
  ship.angle += input.rotate * SHIP.turn * dt;
  if (ship.angle > Math.PI * 2) ship.angle -= Math.PI * 2;
  if (ship.angle < 0) ship.angle += Math.PI * 2;

  const thrusting = Boolean(input.thrust);
  const reversing = Boolean(input.reverse);
  ship.thrusting = thrusting;
  ship.reversing = reversing;

  let ax = 0;
  let ay = 0;
  if (thrusting) {
    ax += Math.cos(ship.angle) * SHIP.thrust;
    ay += Math.sin(ship.angle) * SHIP.thrust;
  }
  if (reversing) {
    ax -= Math.cos(ship.angle) * SHIP.reverse;
    ay -= Math.sin(ship.angle) * SHIP.reverse;
  }

  const gravity = world.gravityAt(ship.x, ship.y);
  ax += gravity.x;
  ay += gravity.y;

  ship.vx += ax * dt;
  ship.vy += ay * dt;

  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.speed = Math.hypot(ship.vx, ship.vy);

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  if (ship.bumpFlash > 0) ship.bumpFlash = Math.max(0, ship.bumpFlash - dt * 2.4);

  // Exhaust, only while the burn is on: a short trail that reads as thrust.
  if (thrusting || reversing) {
    ship.exhaustTimer -= dt;
    if (ship.exhaustTimer <= 0) {
      ship.exhaustTimer = 0.018;
      const back = thrusting ? 1 : -1;
      const spread = (random() - 0.5) * 0.5;
      const angle = ship.angle + Math.PI + spread;
      const power = thrusting ? 1 : 0.55;
      pushParticle(
        ship,
        ship.x - Math.cos(ship.angle) * 10,
        ship.y - Math.sin(ship.angle) * 10,
        Math.cos(angle) * (40 + random() * 120) * power,
        Math.sin(angle) * (40 + random() * 120) * power,
        0.32 + random() * 0.3,
        1 + random() * 2.4,
        'exhaust',
      );
    }
  }

  // Scan sparks gather at the locked body, so the scan looks like it is touching something.
  if (input.scanning) {
    ship.sparkTimer -= dt;
    if (ship.sparkTimer <= 0) {
      ship.sparkTimer = 0.06;
      const target = input.target;
      if (target) {
        pushParticle(
          ship,
          target.body.x + (random() - 0.5) * target.body.r * 1.6,
          target.body.y + (random() - 0.5) * target.body.r * 1.6,
          (random() - 0.5) * 14,
          (random() - 0.5) * 14,
          0.4 + random() * 0.4,
          0.8 + random() * 1.6,
          'scan',
        );
      }
    }
  }

  for (let index = ship.particles.length - 1; index >= 0; index -= 1) {
    const particle = ship.particles[index];
    particle.life -= dt;
    if (particle.life <= 0) {
      ship.particles.splice(index, 1);
      continue;
    }
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.985;
    particle.vy *= 0.985;
  }

  const events = [];
  for (const body of world.bodies) {
    if (body.r <= 0) continue;
    const dx = ship.x - body.x;
    const dy = ship.y - body.y;
    const dist = Math.hypot(dx, dy);
    const min = body.r + SHIP.radius;
    if (dist < min && dist > 0.001) {
      const nx = dx / dist;
      const ny = dy / dist;
      ship.x = body.x + nx * min;
      ship.y = body.y + ny * min;
      const impact = (ship.vx * nx + ship.vy * ny) * 0.42;
      ship.vx = nx * (Math.abs(ship.vx * nx + ship.vy * ny) * 0.35) + (1 - nx * nx) * ship.vx * 0.6;
      ship.vy = ny * (Math.abs(ship.vx * nx + ship.vy * ny) * 0.35) + (1 - ny * ny) * ship.vy * 0.6;
      if (impact < 0) {
        ship.vx += nx * Math.abs(impact);
        ship.vy += ny * Math.abs(impact);
      }
      ship.bumpFlash = 1;
      events.push({ type: 'bump', body });
      break;
    }
  }

  return events;
}