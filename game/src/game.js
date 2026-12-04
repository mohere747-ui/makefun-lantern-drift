// The game's brain: screens, the run's numbers, jumps, surveys, the dock, and the one
// fixed-step update. Everything here is plain data and functions, so the same state can
// be staged for a screenshot or run by the loop; rendering and input live outside it.
import { MISSION, SHIP, SYSTEMS } from './config.js';
import { createAudio } from './audio.js';
import { createLog } from './log.js';
import { createShip, stepShip } from './ship.js';
import { jumpDays, jumpFuel, systemById } from './galaxy.js';
import { performSurvey, scanTarget } from './scan.js';
import { createWorld } from './world.js';
import { screenToMap } from './render/mapview.js';

export function createGame(seed = 1) {
  const game = {
    seed,
    screen: 'title',
    time: 0,
    days: 0,
    fuel: MISSION.startFuel,
    ore: 0,
    fragments: 0,
    lightsFound: [],
    discovered: Object.fromEntries(SYSTEMS.filter((system) => system.mapped).map((system) => [system.id, true])),
    upgrades: { drive: false, scanner: false, resonance: false },
    current: 'hearth',
    selected: 'cold',
    selectedSystem: null,
    selectedName: 'COLD WHISPER',
    log: createLog(),
    world: null,
    ship: null,
    camera: { x: 0, y: 300, zoom: 0.85 },
    surveyTarget: null,
    survey: null,
    banner: null,
    toast: null,
    stats: { surveys: 0, jumps: 0, discoveries: 0 },
    audio: createAudio(),
    muted: false,
    systems: SYSTEMS,
    finaleTimer: 0,
  };
  game.selectedSystem = systemById(game.selected);
  game.selectedName = game.selectedSystem.name;
  game.log.add(0, 'info', 'Survey order: find the four lost lights, then the Lantern. The clock is 120 days.');
  game.log.add(0, 'info', 'The cutter Cormorant is fueled and cold. The drift is ahead.');
  return game;
}

function isMapped(game, system) {
  if (system.id === game.current || system.id === 'lantern') return true;
  return Boolean(game.discovered[system.id]);
}

function toast(game, text, kind = 'info') {
  game.toast = { text, t: 0, kind };
}

function selectSystem(game, id) {
  const system = systemById(id);
  if (!system) return;
  if (!isMapped(game, system)) return;
  game.selected = id;
  game.selectedSystem = system;
  game.selectedName = system.name;
  game.audio.ui();
}

export function selectAt(game, x, y) {
  const point = screenToMap(x, y);
  let best = null;
  let bestDistance = 24;
  for (const system of SYSTEMS) {
    if (!isMapped(game, system)) continue;
    const distance = Math.hypot(system.x - point.x, system.y - point.y);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = system;
    }
  }
  if (best) selectSystem(game, best.id);
}

export function moveSelection(game, direction) {
  if (!game.selectedSystem) return;
  const current = game.selectedSystem;
  const angle = Math.atan2(direction.y, direction.x);
  let best = null;
  let bestScore = Infinity;
  for (const system of SYSTEMS) {
    if (!isMapped(game, system) || system.id === current.id) continue;
    const dx = system.x - current.x;
    const dy = system.y - current.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 40) continue;
    const systemAngle = Math.atan2(dy, dx);
    let difference = Math.abs(systemAngle - angle);
    if (difference > Math.PI) difference = Math.PI * 2 - difference;
    const score = difference + distance / 1200;
    if (score < bestScore) {
      bestScore = score;
      best = system;
    }
  }
  if (best) selectSystem(game, best.id);
}

export function startFlight(game, systemId) {
  const system = systemById(systemId);
  game.world = createWorld(systemId, game.seed + systemId.length * 7919);
  if (game.world.station) game.world.station.fuel = game.world.system.station.fuel;
  game.ship = createShip();
  let spawnY = 300;
  for (const body of game.world.bodies) {
    if (Math.hypot(body.x, spawnY - body.y) < body.r + 60) spawnY += 120;
  }
  game.ship.x = 0;
  game.ship.y = spawnY;
  game.ship.angle = -Math.PI / 2;
  game.camera = { x: 0, y: spawnY, zoom: 0.85 };
  game.surveyTarget = null;
  game.survey = null;
  game.banner = null;
  game.toast = { text: system.name, t: 0, kind: 'info' };
  game.screen = 'flight';
  if (system.lantern && game.fragments >= 4) game.finaleTimer = 2.6;
}

function jumpTo(game, systemId) {
  const target = systemById(systemId);
  if (!target) return;
  if (systemId === game.current) {
    toast(game, 'YOU ARE HERE');
    return;
  }
  if (systemId !== 'lantern' && !game.discovered[systemId]) {
    toast(game, 'NO CHART FOR THAT SYSTEM');
    return;
  }
  if (target.lantern && game.fragments < 4) {
    toast(game, 'THE LANTERN DOES NOT ANSWER YET');
    return;
  }
  const fuel = jumpFuel(game.current, systemId, game.upgrades);
  const days = jumpDays(game.current, systemId);
  if (fuel > game.fuel) {
    toast(game, 'NOT ENOUGH FUEL');
    game.audio.ui();
    return;
  }
  if (game.days + days > MISSION.daysMax) {
    toast(game, 'THE CLOCK WILL NOT ALLOW IT');
    game.audio.ui();
    return;
  }
  game.fuel -= fuel;
  game.days += days;
  game.stats.jumps += 1;
  game.discovered[systemId] = true;
  game.log.add(game.days, 'jump', `JUMP — ${target.name} · ${fuel} fuel · ${days} days`);
  game.audio.jump();
  startFlight(game, systemId);
}

function buyFuel(game) {
  const station = game.world?.station;
  if (!station || station.fuel <= 0) {
    toast(game, 'NO FUEL IN STOCK');
    return;
  }
  if (game.ore < 3) {
    toast(game, 'NOT ENOUGH ORE');
    return;
  }
  game.ore -= 3;
  station.fuel -= 1;
  game.fuel = Math.min(MISSION.maxFuel, game.fuel + 10);
  toast(game, 'BOUGHT 10 FUEL', 'find');
  game.audio.station();
}

function buyUpgrade(game, key) {
  const upgrade = key === 'drive' ? { price: 35 } : key === 'scanner' ? { price: 45 } : null;
  if (!upgrade) return;
  if (game.upgrades[key]) {
    toast(game, 'ALREADY FITTED');
    return;
  }
  if (game.ore < upgrade.price) {
    toast(game, 'NOT ENOUGH ORE');
    return;
  }
  game.ore -= upgrade.price;
  game.upgrades[key] = true;
  toast(game, key === 'drive' ? 'LONG DRIVE FITTED' : 'DEEP SCANNER ONLINE', 'find');
  game.audio.station();
}

function closeStation(game) {
  game.screen = 'flight';
}

export function createInputAdapter(game) {
  return {
    selectAt: (x, y) => selectAt(game, x, y),
    selectSystem: (id) => selectSystem(game, id),
    moveSelection,
    jumpTo: (id) => jumpTo(game, id),
    buyFuel: () => buyFuel(game),
    buyUpgrade: (key) => buyUpgrade(game, key),
    closeStation: () => closeStation(game),
    newRun: () => newRun(game),
    startRun: () => startRun(game),
  };
}

export function newRun(game) {
  const fresh = createGame(game.seed);
  Object.assign(game, fresh, {
    audio: game.audio,
    log: createLog(),
  });
  game.log.add(0, 'info', 'Survey order: find the four lost lights, then the Lantern. The clock is 120 days.');
  game.log.add(0, 'info', 'The cutter Cormorant is fueled and cold. The drift is ahead.');
  game.screen = 'map';
  game.selected = 'cold';
  game.selectedSystem = systemById('cold');
  game.selectedName = 'COLD WHISPER';
  game.toast = { text: 'DEPLOYED · THE DRIFT AHEAD', t: 0, kind: 'info' };
  game.audio.ui();
}

export function startRun(game) {
  if (game.screen !== 'title') return;
  game.screen = 'map';
  game.toast = { text: 'DEPLOYED · FIND THE FOUR LIGHTS', t: 0, kind: 'info' };
  game.audio.ui();
}

export function update(game, dt, input, edges) {
  game.time += dt;
  if (!game.shot) {
    if (game.banner) {
      game.banner.t += dt;
      if (game.banner.t >= game.banner.duration) game.banner = null;
    }
    if (game.toast) {
      game.toast.t += dt;
      if (game.toast.t > 3.2) game.toast = null;
    }
    if (game.finaleTimer > 0) {
      game.finaleTimer -= dt;
      if (game.finaleTimer <= 0) game.screen = 'finale';
    }
  }

  if (!game.shot && game.screen === 'flight' && game.world && game.ship) {
    const ship = game.ship;
    const world = game.world;
    world.step(dt);
    const events = stepShip(ship, input, dt, world);

    if (input.scanning) {
      game.surveyTarget = scanTarget(ship, world);
    } else if (!game.survey) {
      game.surveyTarget = null;
    }

    if (game.survey) {
      const survey = game.survey;
      survey.progress += dt / survey.duration;
      if (survey.progress >= 1) {
        game.survey = null;
        const result = performSurvey(game, survey.target);
        game.surveyTarget = null;
        if (result.ok) game.audio.survey(Boolean(result.light));
      } else if (!game.surveyTarget || game.surveyTarget.distance > SHIP.lockRange + 120) {
        game.survey = null;
        toast(game, 'TARGET LOST');
      }
    }

    for (const event of events) {
      if (event.type !== 'bump') continue;
      game.fuel = Math.max(0, game.fuel - SHIP.bumpFuel);
      game.days += SHIP.bumpDays;
      game.log.add(game.days, 'warn', `BUMP · ${event.body.name} · -${SHIP.bumpFuel} fuel, -${SHIP.bumpDays} days`);
      game.audio.bump();
      toast(game, `BUMPED THE ${event.body.name.toUpperCase()}`, 'warn');
    }

    const camera = game.camera;
    const follow = Math.min(1, dt * 7);
    camera.x += (ship.x - camera.x) * follow;
    camera.y += (ship.y - camera.y) * follow;

    if (game.days >= MISSION.daysMax) {
      game.screen = 'over';
    } else if (game.fuel <= 0 && !game.world.station) {
      game.screen = 'over';
    }
  }

  if (game.screen === 'map' && game.selectedSystem) {
    game.selectedName = game.selectedSystem.name;
  }
}

export function handleEdges(game, edges, api) {
  if (edges.has('KeyM')) {
    game.muted = !game.muted;
    game.audio.setMuted(game.muted);
    return;
  }

  if (game.screen === 'title') {
    if (edges.has('Enter') || edges.has('Space') || edges.has('KeyE')) startRun(game);
    return;
  }

  if (game.screen === 'over' || game.screen === 'finale') {
    if (edges.has('Enter') || edges.has('Space') || edges.has('KeyE')) api.newRun();
    return;
  }

  if (game.screen === 'paused') {
    if (edges.has('KeyP') || edges.has('Escape') || edges.has('Enter')) {
      game.screen = game.prevScreen === 'map' ? 'map' : 'flight';
    }
    return;
  }

  if (game.screen === 'station') {
    if (edges.has('KeyE') || edges.has('Escape')) api.closeStation();
    if (edges.has('Digit1')) api.buyFuel();
    if (edges.has('Digit2')) api.buyUpgrade('drive');
    if (edges.has('Digit3')) api.buyUpgrade('scanner');
    return;
  }

  if (game.screen === 'map') {
    if (edges.has('Enter') || edges.has('Space')) api.jumpTo(game.selected);
    if (edges.has('ArrowLeft') || edges.has('KeyA')) api.moveSelection({ x: -1, y: 0 });
    if (edges.has('ArrowRight') || edges.has('KeyD')) api.moveSelection({ x: 1, y: 0 });
    if (edges.has('ArrowUp') || edges.has('KeyW')) api.moveSelection({ x: 0, y: -1 });
    if (edges.has('ArrowDown') || edges.has('KeyS')) api.moveSelection({ x: 0, y: 1 });
    return;
  }

  if (game.screen === 'flight') {
    const station = game.world?.station;
    const nearStation = station && Math.hypot(station.x - game.ship.x, station.y - game.ship.y) < 320;
    if (edges.has('KeyE')) {
      if (game.surveyTarget) {
        game.survey = {
          target: game.surveyTarget,
          progress: 0,
          duration: SHIP.surveyTime,
        };
        game.audio.scanStart();
      } else if (nearStation) {
        game.screen = 'station';
        game.audio.station();
      }
    }
    if (edges.has('Tab')) {
      game.screen = 'map';
      game.survey = null;
      game.surveyTarget = null;
    }
    if (edges.has('KeyP') || edges.has('Escape')) {
      game.prevScreen = 'flight';
      game.screen = 'paused';
    }
  }
}