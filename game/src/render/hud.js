// Heads-up display and screens: the top bar's resources, the map's chart and log, the
// flight log and scan readout, the discovery banner, the station panel, and the title,
// pause, failure and ending screens. All layout lives here so the renderers stay worlds.
import { FONT_DISPLAY, FONT_UI, INTRO, LIGHT_ORDER, MISSION, PALETTE, UPGRADES } from '../config.js';
import { jumpDays, jumpFuel, lanternOpen, nextLight } from '../galaxy.js';
import { panel, roundRect, text, wrap } from './draw.js';

const KIND_COLORS = {
  info: '#9fb0c8',
  survey: '#8ef0b0',
  find: '#ffca6b',
  light: '#ff6bd6',
  jump: '#66e0ff',
  warn: '#ff6b6b',
};

function drawTopBar(ctx, game) {
  ctx.save();
  const bar = ctx.createLinearGradient(0, 0, 0, 66);
  bar.addColorStop(0, 'rgba(8,12,22,0.98)');
  bar.addColorStop(1, 'rgba(8,12,22,0.72)');
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, 1280, 66);
  ctx.strokeStyle = 'rgba(120,170,220,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 66);
  ctx.lineTo(1280, 66);
  ctx.stroke();
  ctx.restore();

  text(ctx, 'LANTERN DRIFT', 20, 30, { size: 19, color: '#e9eef8', weight: '700', spacing: 2 });
  text(ctx, 'A SURVEY IN THE DRIFT WHERE THE EXPEDITION WENT QUIET', 20, 48, {
    size: 9,
    color: 'rgba(142,154,176,0.9)',
    spacing: 1,
  });

  const systemName = game.screen === 'map' ? game.selectedName : game.world?.system.name ?? '—';
  text(ctx, systemName.toUpperCase(), 640, 31, {
    size: 15,
    color: '#bfefff',
    align: 'center',
    weight: '700',
    spacing: 1,
  });
  text(ctx, game.screen === 'map' ? 'CHART' : 'FLIGHT', 640, 49, {
    size: 9,
    color: 'rgba(142,154,176,0.8)',
    align: 'center',
    spacing: 2,
  });

  const blockWidth = 112;
  const gap = 12;
  const total = blockWidth * 4 + gap * 3;
  let x = 1280 - 18 - total;

  // Fuel
  drawStat(ctx, x, 14, blockWidth, 'FUEL', `${Math.floor(game.fuel)} / ${MISSION.maxFuel}`, {
    bar: game.fuel / MISSION.maxFuel,
    color: '#66e0ff',
  });
  x += blockWidth + gap;
  // Days
  const dayRatio = game.days / MISSION.daysMax;
  drawStat(ctx, x, 14, blockWidth, 'DAYS', `${game.days} / ${MISSION.daysMax}`, {
    bar: 1 - dayRatio,
    color: dayRatio > 0.7 ? '#ff6b6b' : '#ffca6b',
  });
  x += blockWidth + gap;
  // Ore
  drawStat(ctx, x, 14, blockWidth, 'ORE', `${Math.floor(game.ore)}`, { color: '#8ef0b0', big: true });
  x += blockWidth + gap;
  // Lights
  drawLights(ctx, x, 18, blockWidth, game.fragments);

  if (game.muted) {
    text(ctx, 'MUTED', 1264, 60, { size: 9, color: 'rgba(142,154,176,0.7)', align: 'right' });
  }
}

function drawStat(ctx, x, y, w, label, value, options = {}) {
  const { color = '#e9eef8', bar = null, big = false } = options;
  text(ctx, label, x, y + 9, { size: 9, color: 'rgba(142,154,176,0.85)', spacing: 1.4 });
  text(ctx, value, x, y + (big ? 32 : 30), { size: big ? 20 : 16, color, weight: '700' });
  if (bar !== null) {
    const barY = y + 40;
    roundRect(ctx, x, barY, w, 4, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fill();
    roundRect(ctx, x, barY, Math.max(0, Math.min(1, bar)) * w, 4, 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

function drawLights(ctx, x, y, w, fragments) {
  text(ctx, 'LOST LIGHTS', x, y + 9, { size: 9, color: 'rgba(142,154,176,0.85)', spacing: 1.4 });
  const size = 11;
  const gap = 7;
  for (let index = 0; index < 4; index += 1) {
    const found = index < fragments;
    const cx = x + index * (size + gap);
    const cy = y + 27;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = found ? '#ffca6b' : 'rgba(255,255,255,0.10)';
    ctx.strokeStyle = found ? 'rgba(255,202,107,0.9)' : 'rgba(255,255,255,0.16)';
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.strokeRect(-size / 2, -size / 2, size, size);
    ctx.restore();
  }
  text(ctx, `${fragments} / 4`, x + 4 * (size + gap) + 4, y + 32, {
    size: 10,
    color: 'rgba(255,202,107,0.9)',
  });
}

function drawLogEntry(ctx, entry, x, y, width, maxLines = 3) {
  const color = KIND_COLORS[entry.kind] ?? KIND_COLORS.info;
  text(ctx, `${String(entry.day).padStart(3, '0')}`, x, y, { size: 9, color: 'rgba(142,154,176,0.75)' });
  const lines = wrap(ctx, entry.text, width - 34).slice(0, maxLines);
  if (wrap(ctx, entry.text, width - 34).length > maxLines) lines.push('…');
  lines.forEach((line, index) => {
    text(ctx, line, x + 30, y + index * 14, { size: 11, color });
  });
  return 16 + lines.length * 14 + 7;
}

function drawLog(ctx, game, x, y, w, height, entries = 6) {
  panel(ctx, x, y, w, height, { fill: 'rgba(6,10,18,0.82)', line: 'rgba(120,170,220,0.18)', radius: 10 });
  text(ctx, 'LOG', x + 14, y + 22, { size: 11, color: '#cfe3f7', spacing: 2.5, weight: '700' });
  text(ctx, `${game.log.entries.length} entries`, x + w - 14, y + 22, {
    size: 9,
    color: 'rgba(142,154,176,0.7)',
    align: 'right',
  });
  let cy = y + 40;
  const bottom = y + height - 10;
  for (const entry of game.log.recent(entries)) {
    if (cy > bottom) break;
    cy += drawLogEntry(ctx, entry, x + 14, cy, w - 28, 3);
    if (cy < bottom) {
      ctx.strokeStyle = 'rgba(140,190,255,0.07)';
      ctx.beginPath();
      ctx.moveTo(x + 14, cy - 4);
      ctx.lineTo(x + w - 14, cy - 4);
      ctx.stroke();
    }
  }
}

function drawMapSidebar(ctx, game) {
  const x = 900;
  const y = 74;
  const w = 366;
  const selected = game.selectedSystem;

  panel(ctx, x, y, w, 322, { fill: 'rgba(6,10,18,0.86)', line: 'rgba(120,170,220,0.2)', radius: 12 });
  text(ctx, 'CHART', x + 16, y + 24, { size: 11, color: '#cfe3f7', spacing: 2.5, weight: '700' });
  text(ctx, selected.name.toUpperCase(), x + 16, y + 52, { size: 20, color: '#eaf3ff', weight: '700' });
  if (selected.id === game.current) {
    text(ctx, 'YOUR POSITION', x + w - 16, y + 52, { size: 10, color: '#ffca6b', align: 'right', weight: '700' });
  }
  const blurbs = wrap(ctx, selected.blurb, w - 32).slice(0, 4);
  blurbs.forEach((line, index) => {
    text(ctx, line, x + 16, y + 74 + index * 15, { size: 11, color: 'rgba(190,205,225,0.85)' });
  });

  let bodyY = y + 150;
  text(ctx, 'BODIES', x + 16, bodyY, { size: 9, color: 'rgba(142,154,176,0.8)', spacing: 1.6 });
  bodyY += 16;
  for (const planet of selected.planets.slice(0, 6)) {
    const isLight = selected.light && selected.light.body === planet.id;
    ctx.fillStyle = isLight ? '#ffca6b' : 'rgba(140,190,255,0.75)';
    ctx.beginPath();
    ctx.arc(x + 20, bodyY - 4, 3.4, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, planet.name, x + 32, bodyY, { size: 12, color: isLight ? '#ffdb9a' : '#d7e2f0' });
    text(ctx, `${planet.ore}`, x + w - 46, bodyY, { size: 11, color: 'rgba(142,240,176,0.9)', align: 'right' });
    text(ctx, 'ORE', x + w - 24, bodyY, { size: 8, color: 'rgba(142,240,176,0.55)', align: 'right' });
    if (isLight) {
      text(ctx, 'LOST LIGHT', x + 32, bodyY + 13, { size: 8, color: 'rgba(255,202,107,0.85)', spacing: 1 });
    }
    bodyY += isLight ? 30 : 20;
    if (bodyY > y + 300) break;
  }

  if (selected.light && !game.lightsFound.includes(selected.light.id)) {
    text(ctx, `SURVEY ${selected.light.body.toUpperCase()} TO FIND IT`, x + 16, y + 306, {
      size: 9,
      color: 'rgba(255,202,107,0.9)',
      spacing: 0.6,
    });
  }

  const logY = y + 338;
  const logH = 74 + 632 - logY;
  drawLog(ctx, game, x, logY, w, logH, 5);
}

function drawFlightHud(ctx, game) {
  drawLog(ctx, game, 16, 706 - 168, 440, 168, 4);

  const target = game.surveyTarget;
  if (target) {
    const x = 16;
    const y = 82;
    const w = 400;
    const h = 168;
    panel(ctx, x, y, w, h, { fill: 'rgba(6,10,18,0.88)', line: 'rgba(102,224,255,0.35)', radius: 10 });
    text(ctx, 'SCAN', x + 14, y + 20, { size: 9, color: 'rgba(102,224,255,0.85)', spacing: 2, weight: '700' });
    text(ctx, target.body.name.toUpperCase(), x + 14, y + 44, { size: 17, color: '#eaf6ff', weight: '700' });
    text(ctx, target.body.type.toUpperCase(), x + w - 14, y + 22, {
      size: 9,
      color: 'rgba(142,154,176,0.9)',
      align: 'right',
    });
    const blurb = wrap(ctx, target.body.blurb, w - 28).slice(0, 2);
    blurb.forEach((line, index) => {
      text(ctx, line, x + 14, y + 62 + index * 14, { size: 10.5, color: 'rgba(190,205,225,0.8)' });
    });
    text(ctx, `${target.body.ore} ORE`, x + 14, y + 104, { size: 12, color: '#8ef0b0', weight: '700' });
    if (game.survey) {
      const progress = Math.max(0, Math.min(1, game.survey.progress));
      roundRect(ctx, x + 14, y + 116, w - 28, 5, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.10)';
      ctx.fill();
      roundRect(ctx, x + 14, y + 116, (w - 28) * progress, 5, 2);
      ctx.fillStyle = '#8ef0b0';
      ctx.fill();
      text(ctx, `SURVEYING ${Math.round(progress * 100)}%`, x + 14, y + 146, {
        size: 10,
        color: '#8ef0b0',
        weight: '700',
      });
    } else {
      text(ctx, 'HOLD E TO SURVEY', x + 14, y + 132, { size: 11, color: '#ffca6b', weight: '700' });
      text(ctx, 'LOCKED IN SCAN', x + 14, y + 150, { size: 9, color: 'rgba(142,154,176,0.8)' });
    }
  }

  text(ctx, 'E SURVEY / DOCK   ·   TAB CHART   ·   P PAUSE   ·   M MUTE', 1264, 706, {
    size: 9,
    color: 'rgba(142,154,176,0.6)',
    align: 'right',
  });
}

function drawBanner(ctx, game) {
  const banner = game.banner;
  if (!banner) return;
  const progress = banner.t / banner.duration;
  const alpha = Math.min(1, progress * 6) * Math.min(1, (1 - progress) * 4);
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(3,5,10,0.62)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 240;
  const y = 196;
  const w = 800;
  const h = 268;
  panel(ctx, x, y, w, h, {
    fill: 'rgba(10,8,18,0.96)',
    line: 'rgba(255,140,214,0.55)',
    radius: 14,
  });
  ctx.strokeStyle = 'rgba(255,140,214,0.12)';
  ctx.stroke();
  text(ctx, `LOST LIGHT ${banner.light.fragment}`, x + 34, y + 44, {
    size: 12,
    color: '#ff8fd0',
    spacing: 3,
    weight: '700',
  });
  text(ctx, banner.light.name, x + 34, y + 92, { size: 34, color: '#ffe9f5', weight: '700', font: FONT_DISPLAY });
  const lines = wrap(ctx, banner.light.story, w - 68).slice(0, 6);
  lines.forEach((line, index) => {
    text(ctx, line, x + 34, y + 122 + index * 19, { size: 13.5, color: 'rgba(225,215,235,0.92)', font: FONT_DISPLAY });
  });
  const footer = banner.light.id === 'marrow'
    ? 'THE SEED VAULT OPENS: +60 ORE'
    : banner.light.id === 'thistle'
      ? 'THE RESONANCE OPENS: JUMPS BURN 15% LESS'
      : banner.light.reveal
        ? 'A CHART ENTRY IS ON THE MAP'
        : 'A FRAGMENT IS IN THE HOLD';
  text(ctx, footer, x + 34, y + h - 24, { size: 11, color: '#ffca6b', weight: '700', spacing: 0.8 });
  ctx.restore();
}

function drawTitle(ctx, game, time) {
  // Title backdrop is drawn by the caller; this draws the copy.
  ctx.save();
  const shade = ctx.createLinearGradient(0, 0, 760, 720);
  shade.addColorStop(0, 'rgba(4,6,12,0.92)');
  shade.addColorStop(1, 'rgba(4,6,12,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 900, 720);
  ctx.restore();

  text(ctx, 'A MAKE.FUN BOUNTY ENTRY', 64, 92, { size: 10, color: 'rgba(142,154,176,0.8)', spacing: 2.4 });
  text(ctx, 'LANTERN', 60, 196, { size: 76, color: '#f2f7ff', weight: '700', font: FONT_DISPLAY, spacing: 2 });
  text(ctx, 'DRIFT', 60, 272, { size: 76, color: '#7fdcff', weight: '700', font: FONT_DISPLAY, spacing: 2 });
  ctx.save();
  ctx.strokeStyle = 'rgba(102,224,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 300);
  ctx.lineTo(360, 300);
  ctx.stroke();
  ctx.restore();
  text(ctx, INTRO.subtitle, 64, 334, { size: 17, color: 'rgba(210,225,245,0.9)', font: FONT_DISPLAY });
  text(ctx, INTRO.brief, 64, 372, { size: 12.5, color: 'rgba(170,190,215,0.85)', font: FONT_UI });

  text(ctx, 'CONTROLS', 64, 442, { size: 10, color: 'rgba(142,154,176,0.9)', spacing: 2, weight: '700' });
  INTRO.controls.forEach((line, index) => {
    text(ctx, line, 64, 466 + index * 21, { size: 12.5, color: 'rgba(205,220,240,0.9)', font: FONT_UI });
  });

  const pulse = 0.65 + Math.sin(time * 3) * 0.35;
  text(ctx, INTRO.prompt, 64, 640, { size: 17, color: `rgba(255,202,107,${pulse})`, weight: '700', spacing: 1.5 });
  text(ctx, 'ENTER / CLICK TO DEPLOY', 64, 666, { size: 11, color: 'rgba(142,154,176,0.8)' });
  text(ctx, '4 LIGHTS · 1 LANTERN · 120 DAYS', 1216, 690, {
    size: 10,
    color: 'rgba(142,154,176,0.7)',
    align: 'right',
  });
}

function drawPause(ctx, game) {
  ctx.fillStyle = 'rgba(3,5,10,0.72)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 440, 250, 400, 220, { fill: 'rgba(8,12,22,0.98)', line: 'rgba(120,170,220,0.3)', radius: 14 });
  text(ctx, 'PAUSED', 640, 330, { size: 34, color: '#eaf3ff', align: 'center', weight: '700', font: FONT_DISPLAY });
  text(ctx, 'P OR ESC TO RESUME', 640, 376, { size: 12, color: 'rgba(190,205,225,0.85)', align: 'center' });
  text(ctx, 'TAB CHART   ·   M MUTE', 640, 400, { size: 11, color: 'rgba(142,154,176,0.8)', align: 'center' });
}

function drawEnd(ctx, game, victory) {
  ctx.fillStyle = 'rgba(3,5,10,0.82)';
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 300, 150, 680, 420, {
    fill: 'rgba(8,12,22,0.98)',
    line: victory ? 'rgba(255,202,107,0.5)' : 'rgba(255,107,107,0.4)',
    radius: 16,
  });
  text(ctx, victory ? 'YOU FOUND THE LANTERN' : 'THE DRIFT TAKES YOU', 640, 230, {
    size: 32,
    color: victory ? '#ffca6b' : '#ff8f8f',
    align: 'center',
    weight: '700',
    font: FONT_DISPLAY,
  });
  const lines = victory
    ? [
        'The lantern is not a star. It is a light someone planted, and the drift has been following it ever since.',
        'Four lights are in your hold. The chart is yours. The log is the record of how you got here.',
      ]
    : [
        'The clock ran out, or the fuel did. The drift keeps what it is given.',
        'The log is still there. So is the route back to the lights.',
      ];
  lines.forEach((line, index) => {
    const wrapped = wrap(ctx, line, 560).slice(0, 3);
    wrapped.forEach((part, partIndex) => {
      text(ctx, part, 640, 290 + index * 40 + partIndex * 20, {
        size: 14,
        color: 'rgba(210,225,245,0.9)',
        align: 'center',
        font: FONT_DISPLAY,
      });
    });
  });

  const stats = [
    ['DAYS', `${game.days}`],
    ['FUEL', `${Math.floor(game.fuel)}`],
    ['ORE', `${Math.floor(game.ore)}`],
    ['LIGHTS', `${game.fragments} / 4`],
    ['SURVEYS', `${game.stats.surveys}`],
    ['JUMPS', `${game.stats.jumps}`],
  ];
  stats.forEach(([label, value], index) => {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const x = 420 + col * 200;
    const y = 420 + row * 54;
    text(ctx, label, x, y, { size: 10, color: 'rgba(142,154,176,0.9)', spacing: 1.4 });
    text(ctx, value, x, y + 24, { size: 20, color: victory ? '#ffca6b' : '#d7e2f0', weight: '700' });
  });
  text(ctx, 'ENTER / CLICK TO DEPLOY AGAIN', 640, 566, {
    size: 13,
    color: 'rgba(255,202,107,0.9)',
    align: 'center',
    weight: '700',
  });
}

function drawStation(ctx, game) {
  const station = game.world?.station;
  if (!station) return;
  ctx.fillStyle = 'rgba(3,5,10,0.7)';
  ctx.fillRect(0, 0, 1280, 720);
  const x = 820;
  const y = 90;
  const w = 440;
  const h = 540;
  panel(ctx, x, y, w, h, { fill: 'rgba(8,12,22,0.98)', line: 'rgba(142,240,176,0.4)', radius: 14 });
  text(ctx, 'DOCKED', x + 32, y + 34, { size: 10, color: '#8ef0b0', spacing: 2.4, weight: '700' });
  text(ctx, station.name, x + 32, y + 74, { size: 30, color: '#eaf6ff', weight: '700', font: FONT_DISPLAY });
  text(ctx, 'Fuel and upgrades are bought with ore. The chart keeps your route.', x + 32, y + 104, {
    size: 11.5,
    color: 'rgba(180,195,215,0.85)',
  });

  const rows = [
    {
      key: 'fuel',
      title: 'FUEL',
      desc: `${10} units for 3 ore · ${game.world.system.station.fuel} units in stock`,
      action: 'PRESS 1',
      disabled: game.world.system.station.fuel <= 0 || game.ore < 3,
      owned: false,
    },
    {
      key: 'drive',
      title: 'LONG DRIVE',
      desc: UPGRADES.drive.desc,
      action: 'PRESS 2',
      disabled: game.upgrades.drive,
      owned: game.upgrades.drive,
      price: UPGRADES.drive.ore,
    },
    {
      key: 'scanner',
      title: 'DEEP SCANNER',
      desc: UPGRADES.scanner.desc,
      action: 'PRESS 3',
      disabled: game.upgrades.scanner,
      owned: game.upgrades.scanner,
      price: UPGRADES.scanner.ore,
    },
  ];

  rows.forEach((row, index) => {
    const ry = y + 140 + index * 92;
    panel(ctx, x + 32, ry, w - 64, 78, {
      fill: 'rgba(255,255,255,0.025)',
      line: row.owned ? 'rgba(142,240,176,0.35)' : 'rgba(120,170,220,0.16)',
      radius: 8,
    });
    text(ctx, row.title, x + 52, ry + 28, { size: 15, color: '#e6eefc', weight: '700' });
    text(ctx, row.desc, x + 52, ry + 50, { size: 11, color: 'rgba(180,195,215,0.85)' });
    if (row.owned) {
      text(ctx, 'OWNED', x + w - 150, ry + 46, { size: 12, color: '#8ef0b0', weight: '700' });
    } else if (row.key === 'fuel') {
      text(ctx, `${game.world.system.station.fuel} IN STOCK`, x + w - 190, ry + 30, {
        size: 10,
        color: 'rgba(142,154,176,0.9)',
        align: 'right',
      });
      text(ctx, `3 ORE`, x + w - 150, ry + 30, { size: 13, color: '#8ef0b0', align: 'right', weight: '700' });
      text(ctx, row.action, x + w - 150, ry + 56, { size: 10, color: 'rgba(142,154,176,0.8)', align: 'right' });
    } else {
      text(ctx, `${row.price} ORE`, x + w - 150, ry + 30, { size: 14, color: '#8ef0b0', align: 'right', weight: '700' });
      text(ctx, row.action, x + w - 150, ry + 56, { size: 10, color: 'rgba(142,154,176,0.8)', align: 'right' });
    }
  });

  text(ctx, 'E / ESC — LEAVE DOCK', x + 32, y + h - 26, { size: 11, color: 'rgba(142,154,176,0.8)' });
  text(ctx, `${Math.floor(game.ore)} ORE`, x + w - 32, y + h - 26, {
    size: 12,
    color: '#8ef0b0',
    align: 'right',
    weight: '700',
  });
}

export function drawHud(ctx, game, time) {
  if (game.screen === 'title') {
    drawTitle(ctx, game, time);
    return;
  }
  drawTopBar(ctx, game);
  if (game.screen === 'map') {
    drawMapSidebar(ctx, game);
  } else if (game.screen === 'flight' || game.screen === 'station') {
    drawFlightHud(ctx, game);
  }
  if (game.screen === 'paused') drawPause(ctx, game);
  else if (game.screen === 'over') drawEnd(ctx, game, false);
  else if (game.screen === 'finale') drawEnd(ctx, game, true);
  if (game.screen === 'station') drawStation(ctx, game);
  if (game.banner && game.screen === 'flight') drawBanner(ctx, game);
}

export { nextLight, lanternOpen, UPGRADES, PALETTE };