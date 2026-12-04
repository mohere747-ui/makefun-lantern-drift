// Deterministic screenshot scenes. Each stage builds the real game state — same
// modules, same rules — and only chooses where the ship is and what the log says, so a
// screenshot is a render of a game that could actually be in that state.
import { createLog } from './log.js';
import { scanTarget } from './scan.js';
import { systemById } from './galaxy.js';
import { SYSTEMS } from './config.js';
import { startFlight } from './game.js';
import { createRandom } from './rng.js';

const random = createRandom(4242);

function resetLog(game, entries) {
  game.log = createLog();
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const [day, kind, text] = entries[index];
    game.log.add(day, kind, text);
  }
}

function seedParticles(ship, count, x, y, vx, vy, life, size, tint) {
  for (let index = 0; index < count; index += 1) {
    const spread = 0.6;
    ship.particles.push({
      x: x + (random() - 0.5) * 8,
      y: y + (random() - 0.5) * 8,
      vx: vx + (random() - 0.5) * 30,
      vy: vy + (random() - 0.5) * 30,
      life: life * (0.6 + random() * 0.6),
      maxLife: life,
      size: size * (0.7 + random() * 0.8),
      tint,
    });
  }
}

function seedExhaust(ship, angle, count) {
  for (let index = 0; index < count; index += 1) {
    const back = angle + Math.PI + (random() - 0.5) * 0.5;
    seedParticles(
      ship,
      1,
      ship.x - Math.cos(angle) * 12,
      ship.y - Math.sin(angle) * 12,
      Math.cos(back) * (40 + random() * 140),
      Math.sin(back) * (40 + random() * 140),
      0.32 + random() * 0.3,
      1 + random() * 2.4,
      'exhaust',
    );
  }
}

function seedScan(ship, body, count) {
  for (let index = 0; index < count; index += 1) {
    seedParticles(
      ship,
      1,
      body.x + (random() - 0.5) * body.r * 1.6,
      body.y + (random() - 0.5) * body.r * 1.6,
      (random() - 0.5) * 14,
      (random() - 0.5) * 14,
      0.4 + random() * 0.4,
      0.8 + random() * 1.6,
      'scan',
    );
  }
}

function placeShipNear(game, body, offsetX, offsetY) {
  game.ship.x = body.x + offsetX;
  game.ship.y = body.y + offsetY;
  game.ship.angle = Math.atan2(body.y - game.ship.y, body.x - game.ship.x);
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.camera.x = game.ship.x;
  game.camera.y = game.ship.y;
  game.surveyTarget = scanTarget(game.ship, game.world);
}

function stageMap(game) {
  game.screen = 'map';
  game.current = 'hearth';
  game.selected = 'cold';
  game.selectedSystem = systemById('cold');
  game.selectedName = 'COLD WHISPER';
  game.discovered = Object.fromEntries(SYSTEMS.filter((entry) => entry.id !== 'vey').map((entry) => [entry.id, true]));
  game.fragments = 1;
  game.lightsFound = ['petrel'];
  game.days = 44;
  game.fuel = 78;
  game.ore = 31;
  game.stats = { surveys: 6, jumps: 3, discoveries: 1 };
  resetLog(game, [
    [44, 'info', 'Chart entry recovered: Nine Lives is now on the map.'],
    [44, 'light', 'LOST LIGHT 1 — The Petrel'],
    [43, 'find', "The Petrel's bridge log is still writing."],
    [40, 'survey', 'Folly · +7 ore'],
    [38, 'jump', "JUMP — Petrel's Folly · 27 fuel · 11 days"],
    [30, 'survey', 'Lowtide · +9 ore'],
  ]);
  game.toast = null;
  game.banner = null;
  return 'map · hearth to cold whisper';
}

function stageFlight(game) {
  game.screen = 'flight';
  startFlight(game, 'oolite');
  game.days = 32;
  game.fuel = 64;
  game.ore = 22;
  game.selected = 'cold';
  game.selectedSystem = systemById('cold');
  game.selectedName = 'COLD WHISPER';
  const body = game.world.bodies.find((entry) => entry.id === 'sisters');
  placeShipNear(game, body, 130, -80);
  game.ship.thrusting = true;
  game.ship.reversing = false;
  game.ship.scanning = true;
  game.toast = null;
  game.banner = null;
  seedExhaust(game.ship, game.ship.angle, 18);
  if (game.surveyTarget) seedScan(game.ship, game.surveyTarget.body, 12);
  resetLog(game, [
    [32, 'survey', 'Three Sisters · +14 ore'],
    [30, 'find', 'Ring dust carries a fragment of a survey marker.'],
    [28, 'jump', 'JUMP — Oolite · 22 fuel · 9 days'],
    [26, 'survey', 'Chalk · +6 ore'],
  ]);
  return 'flight · oolite';
}

function stageDiscovery(game) {
  game.screen = 'flight';
  startFlight(game, 'petrel');
  game.days = 44;
  game.fuel = 52;
  game.ore = 18;
  game.fragments = 0;
  game.lightsFound = [];
  game.selected = 'cold';
  const wreck = game.world.bodies.find((entry) => entry.id === 'wreck');
  placeShipNear(game, wreck, 170, 220);
  game.ship.thrusting = true;
  game.ship.reversing = false;
  game.ship.scanning = true;
  game.toast = null;
  game.banner = {
    light: game.world.system.light,
    body: wreck,
    t: 1.0,
    duration: 7.5,
  };
  seedExhaust(game.ship, game.ship.angle, 14);
  if (game.surveyTarget) seedScan(game.ship, game.surveyTarget.body, 10);
  resetLog(game, [
    [44, 'light', 'LOST LIGHT 1 — The Petrel'],
    [44, 'info', 'The cutter Petrel came apart here, but not all of it.'],
    [42, 'survey', 'Folly · +7 ore'],
    [40, 'jump', "JUMP — Petrel's Folly · 27 fuel · 11 days"],
  ]);
  return 'discovery · the Petrel';
}

function stageStation(game) {
  game.screen = 'station';
  startFlight(game, 'tallow');
  game.days = 21;
  game.fuel = 55;
  game.ore = 24;
  game.world.station.fuel = 80;
  const station = game.world.station;
  placeShipNear(game, station, 210, 120);
  game.ship.thrusting = false;
  game.ship.scanning = false;
  game.toast = null;
  game.banner = null;
  resetLog(game, [
    [21, 'info', 'Docked at Tallow Anchorage. Ore buys fuel; the chart keeps the route.'],
    [18, 'survey', "Nacre · +6 ore"],
    [15, 'jump', 'JUMP — Tallow · 21 fuel · 8 days'],
  ]);
  return 'station · Tallow Anchorage';
}

export function stageShot(name, game) {
  if (name === 'map') return stageMap(game);
  if (name === 'flight') return stageFlight(game);
  if (name === 'discovery') return stageDiscovery(game);
  if (name === 'station') return stageStation(game);
  return null;
}