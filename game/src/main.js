// Boot: one canvas, one loop, no build step. The game is a set of modules; this file
// only wires input to state and state to the two screens. ?shot=name stages a fixed
// scene (used for the screenshots and for a quick look), ?seed=n fixes the run.
import { createGame, createInputAdapter, handleEdges, update } from './game.js';
import { createInput } from './input.js';
import { drawMap } from './render/mapview.js';
import { drawFlight } from './render/flightview.js';
import { drawHud } from './render/hud.js';
import { drawDeepBackground, drawTitleBackdrop } from './render/backdrop.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') ?? '1', 10) || 1;

const game = createGame(seed);
const api = createInputAdapter(game);
const input = createInput();

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(1280 * dpr);
  canvas.height = Math.round(720 * dpr);
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce(message) {
  status.textContent = message;
}

function render() {
  const scaleX = canvas.width / 1280;
  const scaleY = canvas.height / 720;
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

  if (game.screen === 'title') {
    drawTitleBackdrop(ctx, 1280, 720, game.time);
    drawHud(ctx, game, game.time);
    return;
  }
  if (game.screen === 'map') {
    drawDeepBackground(ctx, 1280, 720, game.time, { seed: 5 });
    drawMap(ctx, game, game.time);
    drawHud(ctx, game, game.time);
    return;
  }
  if (game.world && game.ship) drawFlight(ctx, game, game.time);
  else drawDeepBackground(ctx, 1280, 720, game.time, { seed: 5 });
  drawHud(ctx, game, game.time);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  const edges = input.takeEdges();
  if (game.shot) {
    update(game, dt, { rotate: 0, thrust: false, reverse: false, scanning: false, target: null }, edges);
  } else {
    handleEdges(game, edges, api);
    update(game, dt, {
      rotate: input.rotate(),
      thrust: input.thrust(),
      reverse: input.reverse(),
      scanning: input.scanning(),
      target: game.surveyTarget,
    }, edges);
  }
  render();
  requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', (event) => {
  game.audio.unlock();
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 1280;
  const y = ((event.clientY - rect.top) / rect.height) * 720;
  if (game.screen === 'title') api.startRun();
  else if (game.screen === 'map') api.selectAt(x, y);
});
window.addEventListener('keydown', () => game.audio.unlock(), { passive: true });

if (shot) {
  const staged = stageShot(shot, game);
  if (staged) {
    game.shot = true;
    announce(staged);
  }
}
if (params.has('debug')) {
  window.__LD = {
    game,
    api,
    input,
    screen: () => game.screen,
    press(code) {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }));
    },
    release(code) {
      window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true, cancelable: true }));
    },
    select(id) {
      api.selectSystem(id);
    },
    jump(id) {
      api.jumpTo(id);
    },
    buyFuel() {
      api.buyFuel();
    },
    buyUpgrade(key) {
      api.buyUpgrade(key);
    },
    dock() {
      api.closeStation();
    },
    lightBody(id) {
      return game.world?.bodies.find((body) => body.light === id) || null;
    },
    positionNear(body) {
      if (!body) return false;
      const ship = game.ship;
      if (!ship) return false;
      ship.x = body.x + 130;
      ship.y = body.y;
      ship.vx = 0;
      ship.vy = 0;
      ship.angle = Math.atan2(body.y - ship.y, body.x - ship.x);
      game.surveyTarget = null;
      game.survey = null;
      return true;
    },
  };
}
requestAnimationFrame(frame);

if (shot) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  });
}