// Scanning and surveying: the cone that finds a body, the reading it gives, and the
// survey itself — the one place ore, days and the four Lost Lights are earned. A survey
// of a light body before it is found is a discovery, not a scan; everything else is ore.
import { SYSTEMS, MISSION, SHIP } from './config.js';
import { lightForBody } from './galaxy.js';

function angleDifference(from, to) {
  let difference = (to - from) % (Math.PI * 2);
  if (difference > Math.PI) difference -= Math.PI * 2;
  if (difference < -Math.PI) difference += Math.PI * 2;
  return difference;
}

/** The body inside the ship's cone and range, nearest first; null when the cone is empty. */
export function scanTarget(ship, world, range = SHIP.scanRange, cone = SHIP.scanCone) {
  let best = null;
  for (const body of world.bodies) {
    if (body.r <= 0) continue;
    const dx = body.x - ship.x;
    const dy = body.y - ship.y;
    const distance = Math.hypot(dx, dy);
    if (distance > range + body.r) continue;
    const facing = Math.atan2(dy, dx);
    if (Math.abs(angleDifference(ship.angle, facing)) > cone) continue;
    if (!best || distance < best.distance) best = { body, distance, angle: facing };
  }
  return best;
}

export function canSurvey(game, target) {
  return Boolean(target && target.distance <= SHIP.lockRange);
}

export function reading(body) {
  return {
    name: body.name,
    type: body.type,
    ore: body.ore,
    blurb: body.blurb,
    light: Boolean(body.light),
  };
}

function oreGain(game, body) {
  const gain = body.ore * (game.upgrades.scanner ? 1.5 : 1);
  return Math.round(gain);
}

/**
 * Survey the locked body. Mutates the game (days, ore, log, discoveries) and returns what
 * happened so the flight screen can play its effects: { ok, light, ore, days }.
 */
export function performSurvey(game, target) {
  if (!target || !canSurvey(game, target)) return { ok: false };
  const body = target.body;
  const light = lightForBody(game.world.system.id, body.id);
  const isNewLight = Boolean(light) && !game.lightsFound.includes(light.id);
  const days = isNewLight ? MISSION.lightDays : MISSION.surveyDays;
  const gain = oreGain(game, body);

  game.days += days;
  game.ore += gain;
  game.stats.surveys += 1;
  game.log.add(game.days, 'survey', `${body.name} · +${gain} ore`);
  game.audio.survey(isNewLight);

  if (isNewLight) {
    discoverLight(game, light, body);
    return { ok: true, light, ore: gain, days };
  }
  return { ok: true, light: null, ore: gain, days };
}

function discoverLight(game, light, body) {
  game.lightsFound.push(light.id);
  game.fragments = game.lightsFound.length;
  game.stats.discoveries += 1;
  game.log.add(game.days, 'light', `LOST LIGHT ${light.fragment} — ${light.name}`);
  game.log.add(game.days, 'info', light.story);

  if (light.reveal) {
    game.discovered[light.reveal] = true;
    const reveal = SYSTEMS.find((entry) => entry.id === light.reveal);
    game.log.add(game.days, 'info', `Chart entry recovered: ${reveal ? reveal.name : light.reveal} is now on the map.`);
  }
  if (light.id === 'marrow') {
    game.ore += 60;
    game.log.add(game.days, 'find', 'The seed vault opens into the hold: +60 ore.');
  }
  if (light.id === 'thistle') {
    game.upgrades.resonance = true;
    game.log.add(game.days, 'find', 'The choir’s resonance is in the nav computer: jumps burn 15% less.');
  }

  game.banner = { light, body, t: 0, duration: 7.5 };
  game.toast = { text: `LOST LIGHT ${light.fragment} · ${light.name}`, t: 0, kind: 'light' };
  game.audio.discovery();
}