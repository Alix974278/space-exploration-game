// Starlight Survey: tuning numbers and the star chart itself.
// Every planet is an original place with its own colour, size, orbit flavour
// and ore yield; the world is one fixed chart so every run explores the same system.
export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const PANEL_WIDTH = 300;
export const MAP_WIDTH = VIEW_WIDTH - PANEL_WIDTH;
export const WORLD_WIDTH = 2600;
export const WORLD_HEIGHT = 1800;

export const SHIP = {
  radius: 14,
  thrust: 260,
  turnRate: 4.6,
  maxSpeed: 340,
  drag: 0.25,
  fuelBurnThrust: 3.0,
  fuelBurnIdle: 0.15,
  fuelMax: 100,
  startFuel: 100,
};

export const SCAN = {
  range: 86,
  seconds: 2.6,
  orePerSurvey: 0,
};

export const WIN_ORE = 100;
export const FUEL_POD_VALUE = 25;
export const SCORE_SURVEY = 150;
export const SCORE_POD = 40;
export const BEST_KEY = 'starlight-survey-best';

// The home station: the ship launches here and refuels here.
export const STATION = {
  name: 'Meridian Station',
  x: 420,
  y: 900,
  radius: 34,
  refuelRate: 26,
};

// Planets: name, position, radius, palette, surface flavour, ore yield, blurb.
export const PLANETS = [
  {
    name: 'Aurelia', x: 980, y: 420, radius: 74,
    core: '#e8b64c', mid: '#c98a2e', rim: '#7a4d12',
    ring: true, ringColor: 'rgba(232, 182, 76, 0.55)',
    bands: ['#f2cd7a', '#d99a35', '#b57a24'],
    ore: 18, feature: 'Golden dunes',
    blurb: 'A desert world of endless golden dunes, rich in sun-baked ore.',
  },
  {
    name: 'Thalassa', x: 1560, y: 330, radius: 66,
    core: '#4fb3e8', mid: '#2b7fc4', rim: '#123f6e',
    ring: false, ringColor: '',
    bands: ['#7cc8ef', '#3f9fd8', '#2b7fc4'],
    ore: 16, feature: 'Open oceans',
    blurb: 'A blue ocean world; its shallow seas hide bright mineral reefs.',
  },
  {
    name: 'Verdant', x: 2050, y: 700, radius: 60,
    core: '#6fce62', mid: '#3d9e4a', rim: '#1d5c28',
    ring: false, ringColor: '',
    bands: ['#8fd97f', '#54b45e', '#3d9e4a'],
    ore: 14, feature: 'Jungle canopy',
    blurb: 'A jungle world breathing under a thick green canopy.',
  },
  {
    name: 'Pyra', x: 760, y: 1420, radius: 58,
    core: '#f0784a', mid: '#c23a1e', rim: '#5e1508',
    ring: false, ringColor: '',
    bands: ['#f79a6a', '#d84e28', '#a02c14'],
    ore: 20, feature: 'Lava flows',
    blurb: 'A volcanic world where rivers of lava crack the dark crust.',
  },
  {
    name: 'Glacies', x: 1420, y: 1330, radius: 52,
    core: '#cfe8f5', mid: '#8fbcd8', rim: '#4a7ea6',
    ring: false, ringColor: '',
    bands: ['#e8f4fa', '#a8d0e6', '#7fb0d0'],
    ore: 12, feature: 'Ice fields',
    blurb: 'A frozen world of glittering ice fields and buried crystals.',
  },
  {
    name: 'Umbra', x: 2150, y: 1380, radius: 84,
    core: '#9a7bd8', mid: '#6a4aa8', rim: '#33205e',
    ring: true, ringColor: 'rgba(154, 123, 216, 0.5)',
    bands: ['#b89ae8', '#8a68c8', '#5e3f96'],
    ore: 22, feature: 'Storm bands',
    blurb: 'A violet gas giant, its storm bands swirling around a pale eye.',
  },
  {
    name: 'Ferrum', x: 1850, y: 980, radius: 46,
    core: '#d88a5a', mid: '#a85a34', rim: '#5e2c16',
    ring: false, ringColor: '',
    bands: ['#e8a878', '#c06a3e', '#96502c'],
    ore: 24, feature: 'Rust canyons',
    blurb: 'A rust-red mining world, its canyons lined with raw ore veins.',
  },
];

// Drifting fuel pods the ship can scoop up for +25 fuel.
export const FUEL_PODS = [
  { x: 700, y: 640 }, { x: 1240, y: 700 }, { x: 1080, y: 1080 },
  { x: 1680, y: 620 }, { x: 1980, y: 1080 }, { x: 1180, y: 1560 },
  { x: 2320, y: 1000 }, { x: 900, y: 240 }, { x: 1560, y: 1560 },
];

// Slow tumbling rocks: a bump costs fuel and knocks the ship off course.
export const ASTEROIDS = [
  { x: 860, y: 760, radius: 16, vx: 9, vy: -6, spin: 0.4 },
  { x: 1340, y: 520, radius: 20, vx: -7, vy: 8, spin: -0.3 },
  { x: 1760, y: 820, radius: 14, vx: 6, vy: 10, spin: 0.5 },
  { x: 1120, y: 1280, radius: 18, vx: -9, vy: -5, spin: 0.25 },
  { x: 2060, y: 420, radius: 15, vx: 8, vy: 7, spin: -0.45 },
  { x: 640, y: 1150, radius: 17, vx: -6, vy: -9, spin: 0.35 },
];
