// One system's contents: its star, its bodies on their orbits, any station, and a field
// of asteroids for the ship to fly between. Positions are computed from each body's
// angle and orbit radius, so the renderer only ever reads body.x / body.y. No drawing
// and no input live here.
import { SYSTEMS } from './config.js';
import { createRandom } from './rng.js';

const ORBIT_SCALE = 1.6;
const ASTEROID_COUNT = 22;

function makeAsteroids(random) {
  const list = [];
  for (let index = 0; index < ASTEROID_COUNT; index += 1) {
    const angle = random() * Math.PI * 2;
    const radius = 260 + random() * 620;
    list.push({
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      r: 1.5 + random() * 4.5,
      rot: random() * Math.PI * 2,
      spin: (random() - 0.5) * 0.6,
      shade: 0.35 + random() * 0.4,
    });
  }
  return list;
}

export function createWorld(systemId, seed) {
  const system = SYSTEMS.find((entry) => entry.id === systemId) ?? SYSTEMS[0];
  const random = createRandom(seed);
  const bodies = system.planets.map((def) => ({
    ...def,
    angle: def.phase ?? random() * Math.PI * 2,
    spin: (random() - 0.5) * 0.5,
    tilt: random() * Math.PI,
    x: 0,
    y: 0,
  }));
  const asteroids = makeAsteroids(random);
  const world = {
    system,
    bodies,
    asteroids,
    star: system.star,
    station: system.station
      ? { x: 0, y: -330, r: 34, angle: 0, lights: 9, name: system.station.name }
      : null,
    time: 0,
    seed,
  };

  for (const body of bodies) {
    body.orbitBase = body.orbit;
    body.orbit = body.orbitBase * ORBIT_SCALE;
    body.mass = 2 + (body.r / 30) ** 2 * 6;
    place(body);
  }

  function place(body) {
    body.x = Math.cos(body.angle) * body.orbit;
    body.y = Math.sin(body.angle) * body.orbit;
  }

  function step(dt) {
    world.time += dt;
    for (const body of bodies) {
      body.angle += body.speed * dt;
      body.spin += body.spin * 0.0;
      place(body);
    }
    for (const asteroid of asteroids) {
      asteroid.rot += asteroid.spin * dt;
      asteroid.x += Math.cos(asteroid.rot) * 0.4;
      asteroid.y += Math.sin(asteroid.rot) * 0.3;
    }
    if (world.station) world.station.angle += dt * 0.08;
  }

  function gravityAt(x, y) {
    let gx = 0;
    let gy = 0;
    for (const body of bodies) {
      const dx = body.x - x;
      const dy = body.y - y;
      const dist2 = dx * dx + dy * dy;
      const dist = Math.sqrt(dist2) || 1;
      if (dist > body.r * 6) continue;
      const force = (26000 * body.mass) / (dist2 + 1);
      const pull = Math.min(force, 42) / dist;
      gx += (dx / dist) * pull;
      gy += (dy / dist) * pull;
    }
    return { x: gx, y: gy };
  }

  function bodyAt(x, y) {
    let closest = null;
    let closestDist = Infinity;
    for (const body of bodies) {
      const dist = Math.hypot(body.x - x, body.y - y);
      if (dist < body.r + 26 && dist < closestDist) {
        closestDist = dist;
        closest = body;
      }
    }
    return closest;
  }

  return { system, bodies, asteroids, star: system.star, station: world.station, time: 0, seed, step, gravityAt, bodyAt, place };
}