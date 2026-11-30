// Saltwake — all tuning numbers, names and colours live here. No logic.
export const FIELD = { width: 1280, height: 720, horizon: 132 };
export const STEP = 1 / 60;
export const MAX_FRAME = 0.25;

export const WORLD = {
  width: 4200,
  height: 3200,
  dockRadius: 150,
  shoreOffset: 116,
  sight: 520,
};

export const WIND = {
  baseSpeed: 96,
  speedRange: 54,
  rotateRate: 0.031,
  gustRate: 0.19,
  streakCount: 58,
  streakMin: 28,
  streakMax: 96,
  drift: 58,
};

export const SAIL = { full: 1, half: 0.55, furled: 0, trimStep: 0.18 };

export const SAILING = {
  windForce: 0.84,
  turnRate: 1.42,
  turnAtRest: 0.38,
  maxSpeed: 252,
  drag: 0.66,
  noGoCos: -0.82,
  noGoThrust: 0.09,
  heel: 0.12,
  wakeLength: 34,
};

export const HULL = {
  max: 100,
  startCrew: 6,
  maxCrew: 14,
  startMorale: 78,
  startGold: 240,
  startHull: 100,
  capacity: 32,
  hireCost: 26,
  repairCost: 3,
  repairAmount: 12,
  wagesPerCrew: 2,
  paydaySeconds: 90,
  moraleLossHit: 9,
  moraleGainTrade: 4,
  sunkCrewLoss: 3,
};

export const CANNON = {
  range: 520,
  reload: 1.55,
  ballSpeed: 335,
  gravity: 165,
  damage: 24,
  enemyDamage: 12,
  hitRadius: 58,
  zScale: 0.46,
  arcDots: 30,
  ballRadius: 5,
  smokeLife: 0.85,
  splashLife: 0.62,
  maxBalls: 32,
};

export const ENEMY = {
  count: 5,
  sight: 480,
  speed: 118,
  turnRate: 0.82,
  reload: 2.5,
  range: 400,
  hull: 64,
  lootGold: [55, 110],
  spawnMin: 900,
  respawn: 26,
};

export const CARGO = ['rum', 'spice', 'timber', 'sugar'];

export const PORTS = [
  { name: 'Port Corvo', x: 0.14, y: 0.24, prices: { rum: 22, spice: 58, timber: 12, sugar: 31 } },
  { name: 'Saltmere', x: 0.44, y: 0.13, prices: { rum: 34, spice: 41, timber: 18, sugar: 20 } },
  { name: "Gull's Rest", x: 0.78, y: 0.28, prices: { rum: 19, spice: 66, timber: 9, sugar: 38 } },
  { name: 'Marrow Bay', x: 0.24, y: 0.70, prices: { rum: 41, spice: 36, timber: 22, sugar: 17 } },
  { name: 'Cinder Quay', x: 0.62, y: 0.74, prices: { rum: 28, spice: 49, timber: 15, sugar: 26 } },
  { name: 'Lowtide Reach', x: 0.88, y: 0.64, prices: { rum: 37, spice: 44, timber: 11, sugar: 33 } },
];

export const ROUTES = [[0, 1], [1, 2], [0, 3], [3, 4], [4, 5], [2, 5], [1, 4]];

export const START_CARGO = { rum: 4, spice: 2, timber: 0, sugar: 3 };

export const PALETTE = {
  backdrop: '#06161a',
  skyTop: '#123b4c',
  skyMid: '#38747a',
  skyLow: '#f0c58b',
  sun: '#ffe3a6',
  seaFar: '#2c8984',
  sea: '#167a75',
  seaDeep: '#0d5557',
  crest: '#9adbc9',
  foam: '#d9f2e4',
  sand: '#e8c07d',
  sandDark: '#b8894f',
  green: '#2f7354',
  palm: '#275b45',
  hull: '#8a5533',
  hullDark: '#512f20',
  deck: '#c89a63',
  sail: '#f6e7c4',
  sailShade: '#d8c294',
  enemyHull: '#302a2b',
  enemySail: '#b05441',
  enemySailDark: '#7a352c',
  gold: '#f2c14e',
  text: '#fff4d8',
  muted: '#b8d0ca',
  panel: 'rgba(8, 36, 40, 0.91)',
  panelDeep: 'rgba(5, 24, 28, 0.96)',
  edge: '#6bb9a6',
  danger: '#ec735b',
  good: '#9bd6a5',
  smoke: '#c8c3b2',
};

export const FONT = 'Trebuchet MS, Verdana, system-ui, sans-serif';
