// LANTERN DRIFT — every tuning number, colour and piece of story in one place.
// The map is hand-placed so the whole drift reads as one place: a start in the west,
// four lights along a spiral, two hidden way-stations, and the Lantern at the centre.
// Nothing here is random: the galaxy is the same for every pilot, and the seeded rng
// only shakes up asteroid drift and particle timing.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 120;

export const FONT_UI = 'ui-monospace, "SF Mono", "Cascadia Mono", Menlo, Consolas, monospace';
export const FONT_DISPLAY = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

export const PALETTE = {
  void: '#05070d',
  deep: '#080c16',
  nebula: '#0d1424',
  star: '#e8eefc',
  starDim: 'rgba(190,210,255,0.35)',
  cyan: '#66e0ff',
  cyanDim: 'rgba(102,224,255,0.35)',
  amber: '#ffca6b',
  amberDim: 'rgba(255,202,107,0.35)',
  green: '#8ef0b0',
  red: '#ff6b6b',
  text: '#e9eef8',
  muted: '#8e9ab0',
  faint: 'rgba(142,154,176,0.45)',
  panel: 'rgba(8,12,22,0.86)',
  panelLine: 'rgba(120,170,220,0.22)',
  line: 'rgba(140,190,255,0.16)',
};

export const SHIP = {
  radius: 9,
  thrust: 265,
  reverse: 150,
  drag: 0.42,
  maxSpeed: 560,
  turn: 2.7,
  scanRange: 540,
  scanCone: 0.9,
  lockRange: 330,
  surveyTime: 2.4,
  bumpFuel: 8,
  bumpDays: 2,
};

export const MISSION = {
  startFuel: 120,
  maxFuel: 200,
  daysMax: 120,
  surveyDays: 1,
  lightDays: 2,
};

export const JUMP = {
  baseFuel: 7,
  perUnit: 0.048,
  baseDays: 2,
  daysPerUnit: 0.021,
  resonanceDiscount: 0.15,
};

export const STATION_FUEL = { units: 10, ore: 3, stock: 80, maxFuel: MISSION.maxFuel };
export const UPGRADES = {
  drive: { id: 'drive', name: 'Long Drive', desc: 'Jumps burn 25% less fuel.', ore: 35 },
  scanner: { id: 'scanner', name: 'Deep Scanner', desc: 'Survey yield +50%, faint signatures show.', ore: 45 },
};

export const TYPE_STYLE = {
  rock: { fill: '#9a8f80', dark: '#5c544a', light: '#c9beb0', crater: true },
  ice: { fill: '#cfe6f2', dark: '#8fb0c4', light: '#f2fbff', crater: false },
  desert: { fill: '#d8b184', dark: '#96704c', light: '#f2d9b4', crater: true },
  ocean: { fill: '#2f6f9e', dark: '#1b3f5e', light: '#7fc4e0', crater: false },
  gas: { fill: '#c98f5f', dark: '#7d4f33', light: '#f0c39a', bands: true },
  garden: { fill: '#6f9a55', dark: '#3f5f33', light: '#b6d98a', crater: false },
  ash: { fill: '#8a4a44', dark: '#4d2626', light: '#d08b78', crater: true },
  debris: { fill: '#8b8f99', dark: '#4a4d55', light: '#c9ccd2', crater: true },
};

// The drift. Positions are in map units (the map view fits 1000 x 800).
// `light` names a Lost Light whose body is the last planet in the list; the player finds it
// by surveying that body, which is why its scan carries an anomalous signature.
export const SYSTEMS = [
  {
    id: 'hearth', name: 'Hearth', x: 110, y: 330, mapped: true, blurb: 'The survey house that sent you out. Warm, tired, honest.',
    star: { r: 22, tint: '#ffd9a0' },
    planets: [
      { id: 'cradle', name: 'Cradle', type: 'rock', r: 17, orbit: 92, phase: 0.6, speed: 0.045, ore: 7, blurb: 'Grey rock shelved in black basalt. Nothing moves but dust.' },
      { id: 'lowtide', name: 'Lowtide', type: 'ocean', r: 24, orbit: 150, phase: 2.1, speed: 0.03, ore: 9, blurb: 'One sea, no islands. The swell arrives in long, patient waves.' },
      { id: 'skarn', name: 'Skarn', type: 'ash', r: 13, orbit: 205, phase: 4.2, speed: 0.022, ore: 5, blurb: 'A smouldering ridge line. The air tastes of hot metal.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'tallow', name: 'Tallow', x: 270, y: 160, mapped: true, blurb: 'A refit station hung from an old comet tail. Cheap fuel, harder questions.',
    star: { r: 17, tint: '#e8f0ff' },
    planets: [
      { id: 'ashfall', name: 'Ashfall', type: 'ash', r: 20, orbit: 86, phase: 1.2, speed: 0.05, ore: 11, blurb: 'Grey dunes over a magma seam. The survey probe came back smelling of sulphur.' },
      { id: 'nacre', name: 'Nacre', type: 'ice', r: 15, orbit: 140, phase: 3.4, speed: 0.034, ore: 6, blurb: 'Shell-shore ice that rings like glass under the hull.' },
    ],
    station: { id: 'tallow', name: 'Tallow Anchorage', fuel: STATION_FUEL.stock },
    light: null,
  },
  {
    id: 'brine', name: 'Brine', x: 290, y: 540, mapped: true, blurb: 'A water world with a crust full of old machinery. The drift is wet here.',
    star: { r: 20, tint: '#a9dcff' },
    planets: [
      { id: 'mirrorglass', name: 'Mirrorglass', type: 'ocean', r: 34, orbit: 110, phase: 0.2, speed: 0.04, ore: 12, blurb: 'Shallow sea over a shattered impact floor. The water holds a perfect, wrong stillness.' },
      { id: 'sedge', name: 'Sedge', type: 'garden', r: 16, orbit: 185, phase: 2.8, speed: 0.026, ore: 8, blurb: 'Reeds the height of the mast, in water that should not be warm.' },
      { id: 'purl', name: 'Purl', type: 'rock', r: 12, orbit: 235, phase: 5.0, speed: 0.019, ore: 4, blurb: 'A black pebble planet. Nothing to see, but the scan says otherwise.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'cradle', name: 'Cradle', x: 490, y: 110, mapped: true, blurb: 'The high ice pack. The expedition’s first log is buried here, or so the old charts say.',
    star: { r: 16, tint: '#dfe9ff' },
    planets: [
      { id: 'highcrown', name: 'Highcrown', type: 'ice', r: 44, orbit: 120, phase: 4.8, speed: 0.032, ore: 13, blurb: 'A white crown of ice with a black crack running the pole. Under it, something metallic.' },
      { id: 'lull', name: 'Lull', type: 'rock', r: 18, orbit: 200, phase: 1.9, speed: 0.021, ore: 7, blurb: 'A quiet moon of wind-scoured stone. The silence here has a shape.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'vesper', name: 'Vesper', x: 660, y: 250, mapped: true, blurb: 'A trading post built around a dead star. People, fuel, and a lot of unanswered questions.',
    star: { r: 19, tint: '#ffd2a0' },
    planets: [
      { id: 'dune', name: 'Dune', type: 'desert', r: 26, orbit: 96, phase: 3.1, speed: 0.042, ore: 9, blurb: 'Red dunes that move slower than the wind. Something beneath them is hollow.' },
      { id: 'vesperb', name: 'Vesper B', type: 'ice', r: 14, orbit: 160, phase: 0.9, speed: 0.028, ore: 5, blurb: 'A pale companion, half in shadow. The shadow side is warmer than it should be.' },
    ],
    station: { id: 'vesper', name: 'Vesper Station', fuel: STATION_FUEL.stock },
    light: null,
  },
  {
    id: 'oolite', name: 'Oolite', x: 780, y: 150, mapped: true, blurb: 'A ringed rock and a gas giant that hums. The best stone in the northern drift.',
    star: { r: 21, tint: '#fff0c8' },
    planets: [
      { id: 'oolite', name: 'Oolite', type: 'rock', r: 30, orbit: 100, phase: 2.4, speed: 0.04, ore: 10, blurb: 'Pearl-grey stone, banded like a bought egg. The rings drift slow and bright.' },
      { id: 'chalk', name: 'Chalk', type: 'ice', r: 16, orbit: 175, phase: 5.4, speed: 0.025, ore: 6, blurb: 'A chalk moon with a thin sky. The survey lights buzz here.' },
      { id: 'sisters', name: 'Three Sisters', type: 'gas', r: 62, orbit: 245, phase: 1.1, speed: 0.016, ore: 14, blurb: 'Three pale giants locked in a slow waltz. Their bands move like breath.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'weir', name: 'The Weir', x: 920, y: 100, mapped: true, blurb: 'A dam of ice across a stellar gust. Nobody knows who built it or why.',
    star: { r: 15, tint: '#cfe4ff' },
    planets: [
      { id: 'weir', name: 'The Weir', type: 'rock', r: 38, orbit: 110, phase: 4.0, speed: 0.03, ore: 9, blurb: 'A wall of packed ice across the planet’s heart. The scan finds a pattern in the melt.' },
      { id: 'glas', name: 'Glas', type: 'gas', r: 46, orbit: 210, phase: 2.0, speed: 0.018, ore: 8, blurb: 'A green-veined giant, slow and enormous. It turns like a mill wheel.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'halt', name: 'Halt', x: 700, y: 70, mapped: true, blurb: 'A single dead planet at the edge of the mapped chart. The name is advice.',
    star: { r: 13, tint: '#b9c6d8' },
    planets: [
      { id: 'halt', name: 'Halt', type: 'rock', r: 22, orbit: 105, phase: 1.4, speed: 0.035, ore: 5, blurb: 'A stopped world. No wind, no sea, no signal. The dust has not moved in a long time.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'petrel', name: 'Petrel’s Folly', x: 1030, y: 410, mapped: true, blurb: 'A debris field where a survey cutter came apart. The lights here are still on.',
    star: { r: 18, tint: '#ffe0b0' },
    planets: [
      { id: 'folly', name: 'Folly', type: 'rock', r: 24, orbit: 92, phase: 3.8, speed: 0.038, ore: 7, blurb: 'A jagged rock with a debris graveyard in its shadow.' },
      { id: 'wreck', name: 'The Wreck', type: 'debris', r: 44, orbit: 175, phase: 0.7, speed: 0.024, ore: 4, light: 'petrel', blurb: 'The cutter Petrel, still whole in the way a broken thing is whole. Its running lights have not gone out.' },
    ],
    station: null,
    light: { id: 'petrel', name: 'The Petrel', fragment: 1, reveal: 'nine', body: 'wreck',
      story: 'The cutter Petrel came apart here, but not all of it. Her bridge is intact, and her log is still writing. The last entry is a set of coordinates pointed back at the drift’s centre, and a line in a different hand: “Tell them we found the lantern. Tell them it is not a star.”' },
  },
  {
    id: 'marrow', name: 'Marrow', x: 1120, y: 190, mapped: true, blurb: 'A garden world with a burnt heart. The green is very old and very deliberate.',
    star: { r: 20, tint: '#d8ffcf' },
    planets: [
      { id: 'marrowrock', name: 'Marrow', type: 'rock', r: 22, orbit: 90, phase: 2.2, speed: 0.04, ore: 8, blurb: 'A black basaltic shell with green veins running through it like roots.' },
      { id: 'orchard', name: 'The Orchard', type: 'garden', r: 40, orbit: 175, phase: 5.1, speed: 0.022, light: 'marrow', ore: 16, blurb: 'Trees in rows, orchards in the dark, all of it lit from below by a slow amber glow. The rows are a map.' },
    ],
    station: null,
    light: { id: 'marrow', name: 'The Quiet Orchard', fragment: 3, reveal: null, body: 'orchard',
      story: 'The orchard is a seed vault, and it has been keeping the drift’s soil alive for a very long time. The archive holds a single instruction, repeated in every language the trees know: “We planted the lights so someone would follow them. Do not let the lantern go out.” The vault opens into your hold: six hundred kilos of seeded ore, worth more than the rest of the route.' },
  },
  {
    id: 'sable', name: 'Sable', x: 1160, y: 540, mapped: true, blurb: 'A black planet and a smaller one that never cools. The southern drift is quiet.',
    star: { r: 17, tint: '#9fb6d8' },
    planets: [
      { id: 'sablep', name: 'Sable', type: 'ash', r: 46, orbit: 115, phase: 0.4, speed: 0.03, ore: 10, blurb: 'A charcoal world with a thin rust sky. The eclipse lasts eleven hours.' },
      { id: 'night', name: 'Night', type: 'ice', r: 18, orbit: 195, phase: 3.6, speed: 0.023, ore: 6, blurb: 'An ice moon with a warm core. The ice sings at a frequency just below hearing.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'thistle', name: 'Thistle', x: 800, y: 560, mapped: true, blurb: 'An ice moon with a chorus under its shell. The sound gets louder the closer you hover.',
    star: { r: 19, tint: '#ffd9c0' },
    planets: [
      { id: 'thistlea', name: 'Thistle A', type: 'ice', r: 30, orbit: 96, phase: 1.8, speed: 0.04, ore: 8, blurb: 'A cracked iceball. The cracks align like a musical score when the light is right.' },
      { id: 'choir', name: 'The Choir', type: 'ice', r: 34, orbit: 180, phase: 4.4, speed: 0.024, light: 'thistle', ore: 6, blurb: 'Under the ice, a cavity breathes in four parts. The expedition called it a choir. It answers when you sing into the scan.' },
    ],
    station: null,
    light: { id: 'thistle', name: 'The Drowned Choir', fragment: 4, reveal: null, body: 'choir',
      story: 'The choir is not a sound. It is a tuning: the cavity holds a note that has been held since before the drift had a name. When you match it, the ice lets go of a signal that has been waiting for a receiver — the Lantern’s own tone, four notes low. The resonance opens the way: every jump from here will burn a little less. And somewhere behind the ice, something very old turns over in its sleep.' },
  },
  {
    id: 'kestrel', name: 'Kestrel Reach', x: 950, y: 420, mapped: true, blurb: 'A way-station at the drift’s outer hinge. Long-range surveys leave from here.',
    star: { r: 21, tint: '#fff2d0' },
    planets: [
      { id: 'kestrelp', name: 'Kestrel', type: 'rock', r: 26, orbit: 100, phase: 3.3, speed: 0.036, ore: 12, blurb: 'A stony outpost world with a heat vent that still runs. The station draws its power from it.' },
      { id: 'farling', name: 'Farling', type: 'ice', r: 15, orbit: 190, phase: 5.7, speed: 0.024, ore: 7, blurb: 'A far ice moon, cold enough to keep a survey in ice for a century.' },
    ],
    station: { id: 'kestrel', name: 'Kestrel Reach', fuel: STATION_FUEL.stock },
    light: null,
  },
  {
    id: 'cold', name: 'Cold Whisper', x: 1250, y: 300, mapped: true, blurb: 'A whisper on the edge of the chart: a pulse that arrives every eleven seconds and says nothing.',
    star: { r: 16, tint: '#cfe6ff' },
    planets: [
      { id: 'coldp', name: 'Cold', type: 'ice', r: 26, orbit: 96, phase: 2.9, speed: 0.036, ore: 6, blurb: 'A white dwarf’s shadow: a hard, bright ice world with a thin breath of air.' },
      { id: 'whisper', name: 'The Whisper', type: 'ice', r: 38, orbit: 180, phase: 0.2, speed: 0.023, light: 'cold', ore: 5, blurb: 'An ice moon with a smooth face and one dark place where the pulse comes from. The ice there is warm underneath.' },
    ],
    station: null,
    light: { id: 'cold', name: 'The Cold Whisper', fragment: 2, reveal: 'vey', body: 'whisper',
      story: 'The whisper is a probe, buried shallow and still transmitting after everything else went quiet. Its log is one coordinate and a voice that has been repeating a single word for three hundred years: “later”. Under the ice, the probe’s owner left a chart of the drift’s unmapped edge — a lane to a way-station that no one has ever named. The chart is real. The map fills in where the wreck pointed.' },
  },
  {
    id: 'nine', name: 'Nine Lives', x: 820, y: 770, mapped: false, hidden: true, blurb: 'A way-station that is not on any chart. Nine lights in its tower, and only one of them is on.',
    star: { r: 14, tint: '#a8c8ff' },
    planets: [
      { id: 'ninep', name: 'Nine', type: 'rock', r: 30, orbit: 100, phase: 1.1, speed: 0.034, ore: 14, blurb: 'A nine-lobed rock, each lobe a different age. The oldest lobe is worn smooth by a sea that is gone.' },
      { id: 'mercy', name: 'Mercy', type: 'ice', r: 20, orbit: 190, phase: 4.6, speed: 0.022, ore: 9, blurb: 'A mercy moon, ice over a warm cave. The cave breathes out a fog that tastes of iron.' },
    ],
    station: { id: 'nine', name: 'Nine Lives', fuel: STATION_FUEL.stock },
    light: null,
  },
  {
    id: 'vey', name: 'Vey’s Rest', x: 620, y: 770, mapped: false, hidden: true, blurb: 'A dead survey crew’s last camp, kept alive by a generator that should have failed a decade ago.',
    star: { r: 15, tint: '#ffd0b0' },
    planets: [
      { id: 'veyp', name: 'Vey', type: 'rock', r: 28, orbit: 105, phase: 3.9, speed: 0.032, ore: 12, blurb: 'A grey world with a single road that goes nowhere and is very well kept.' },
      { id: 'lullaby', name: 'Lullaby', type: 'ocean', r: 32, orbit: 195, phase: 2.7, speed: 0.021, ore: 11, blurb: 'A sea of black water under a sky full of slow stars. The lullaby is the tide, and it is in four parts.' },
    ],
    station: null,
    light: null,
  },
  {
    id: 'lantern', name: 'The Lantern', x: 520, y: 420, mapped: true, lantern: true, blurb: 'The unarchived signal at the centre of the drift. A light that is not a star, and not a sun.',
    star: { r: 96, tint: '#fff6d8', lantern: true },
    planets: [],
    station: null,
    light: null,
  },
];

export const LIGHTS = {
  petrel: { id: 'petrel', name: 'The Petrel', fragment: 1, system: 'petrel' },
  cold: { id: 'cold', name: 'The Cold Whisper', fragment: 2, system: 'cold' },
  marrow: { id: 'marrow', name: 'The Quiet Orchard', fragment: 3, system: 'marrow' },
  thistle: { id: 'thistle', name: 'The Drowned Choir', fragment: 4, system: 'thistle' },
};

export const LIGHT_ORDER = ['petrel', 'cold', 'marrow', 'thistle'];

export const INTRO = {
  title: 'LANTERN DRIFT',
  subtitle: 'A survey in the place where an expedition went quiet.',
  prompt: 'PRESS ENTER TO DEPLOY',
  controls: [
    'ROTATE  ← →   /  A D',
    'THRUST  ↑   REVERSE  ↓',
    'SCAN  HOLD SPACE   ·   SURVEY / DOCK  E',
    'MAP  TAB     PAUSE  P     MUTE  M',
  ],
  brief: 'Find the four lost lights. Reach the Lantern before the drift’s clock runs out. Fuel is spent by the jump; ore buys fuel at a station; the map rewards the miles you actually fly.',
};

export const MAP_FLAVOR = {
  hearth: 'You are home. For now.',
  lantern: 'The drift’s centre has been ringing for a hundred years. Nothing on the chart made that sound.',
};