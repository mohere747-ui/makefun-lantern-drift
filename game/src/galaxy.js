// The drift's map arithmetic: distances between systems, jump cost and flight time,
// and the one lookup the player cares about most — which body, if any, holds a Lost Light.
// Costs are pure functions of distance and the ship's upgrades, so a route can be read
// before the fuel is spent.
import { JUMP, MISSION, UPGRADES } from './config.js';
import { SYSTEMS } from './config.js';

export function systemById(id) {
  return SYSTEMS.find((system) => system.id === id) ?? null;
}

export function planetById(systemId, planetId) {
  const system = systemById(systemId);
  return system ? system.planets.find((planet) => planet.id === planetId) ?? null : null;
}

export function lightForBody(systemId, planetId) {
  const system = systemById(systemId);
  if (!system || !system.light) return null;
  return system.light.body === planetId ? system.light : null;
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Fuel for a jump between two systems, before the destination is known to be reachable. */
export function jumpFuel(fromId, toId, upgrades = {}) {
  const from = systemById(fromId);
  const to = systemById(toId);
  if (!from || !to) return Infinity;
  const drive = upgrades.drive ? 0.75 : 1;
  const resonance = upgrades.resonance ? 1 - JUMP.resonanceDiscount : 1;
  return Math.round((JUMP.baseFuel + JUMP.perUnit * distance(from, to)) * drive * resonance);
}

export function jumpDays(fromId, toId) {
  const from = systemById(fromId);
  const to = systemById(toId);
  if (!from || !to) return Infinity;
  return Math.round(JUMP.baseDays + JUMP.daysPerUnit * distance(from, to));
}

export function upgradesList() {
  return Object.values(UPGRADES);
}

export function lanternOpen(fragments) {
  return fragments >= 4;
}

export function nextLight(fragments) {
  return LIGHT_ORDER[fragments] ?? null;
}

import { LIGHT_ORDER } from './config.js';

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 800;
export const DAYS_MAX = MISSION.daysMax;