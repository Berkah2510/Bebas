// Staged screenshot scenes, each played forward from a fresh game with a fixed input script over
// real 1/60 s simulation steps. Every scene is deterministic for a given ?seed.
import { SAIL, STEP } from './config.js';

const SCREEN_TITLE = 'title';
const SCREEN_PLAY = 'play';
const SCREEN_DOCK = 'dock';

function setScene(game, shipX, shipY, heading, windAngle) {
  game.reset();
  game.state.screen = SCREEN_PLAY;
  const ship = game.ship.state;
  ship.x = shipX;
  ship.y = shipY;
  ship.heading = heading;
  ship.speed = 158;
  ship.sail = SAIL.full;
  ship.heel = 0.05;
  game.wind.state.angle = windAngle;
  game.wind.state.gust = 0.65;
  game.wind.state.speed = 122;
  game.camera.x = ship.x - 640;
  game.camera.y = ship.y - 250;
  game.cannons.state.reloadLeft = 0;
  game.cannons.state.reloadRight = 0;
}

function run(game, steps, control) {
  for (let i = 0; i < steps; i += 1) {
    game.step(STEP, { turn: 0, throttle: 0, actions: 0, aim: control ? control(game) : null });
  }
}

function stageSail(game) {
  setScene(game, 2050, 1450, -0.12, -0.04);
  run(game, 46);
  const ship = game.ship.state;
  ship.speed = 172;
  ship.sail = SAIL.full;
  ship.heel = 0.06;
  game.wind.state.angle = -0.04;
  game.wind.state.speed = 122;
  game.camera.x = ship.x + 140;
  game.camera.y = ship.y - 250;

  for (const other of game.enemies.state.ships) other.alive = false;
  const enemy = game.enemies.state.ships[0];
  enemy.alive = true;
  enemy.x = ship.x + 560;
  enemy.y = ship.y - 270;
  enemy.heading = -0.2;
  enemy.hull = 64;
  const port = game.world.state.ports[1];
  port.x = 0.28;
  port.px = ship.x - 470;
  port.py = ship.y + 105;
  port.discovered = true;
  const second = game.world.state.ports[2];
  second.px = ship.x + 910;
  second.py = ship.y - 180;
  second.discovered = true;
  game.state.screen = SCREEN_PLAY;
  return { screen: SCREEN_PLAY };
}

function stageTrade(game) {
  setScene(game, 800, 780, -1.2, -0.25);
  const port = game.world.state.ports[0];
  game.ship.state.x = port.px;
  game.ship.state.y = port.py + 60;
  game.ship.state.speed = 0;
  game.ship.state.sail = SAIL.furled;
  game.ship.state.docked = port.id;
  game.ship.state.hull = 68;
  game.ship.state.crew = 8;
  game.ship.state.morale = 71;
  game.ship.state.gold = 486;
  game.ship.state.cargo.rum = 6;
  game.ship.state.cargo.spice = 3;
  game.ship.state.cargo.timber = 9;
  game.ship.state.cargo.sugar = 4;
  game.economy.state.selected = 1;
  game.economy.state.last = 'Sold Spice for 58g';
  game.economy.state.timer = 2.2;
  game.camera.x = game.ship.state.x - 640;
  game.camera.y = game.ship.state.y - 250;
  game.state.screen = SCREEN_DOCK;
  return { screen: SCREEN_DOCK };
}

function stageBattle(game) {
  setScene(game, 1860, 1420, 0.06, 0.02);
  run(game, 32);
  const ship = game.ship.state;
  ship.speed = 96;
  ship.sail = SAIL.half;
  for (const other of game.enemies.state.ships) other.alive = false;
  const enemy = game.enemies.state.ships[1];
  enemy.alive = true;
  enemy.x = ship.x + 340;
  enemy.y = ship.y - 20;
  enemy.heading = -0.35;
  enemy.hull = 38;
  enemy.flash = 0.16;
  game.camera.x = ship.x + 140;
  game.camera.y = ship.y - 250;
  game.cannons.state.aim.x = enemy.x;
  game.cannons.state.aim.y = enemy.y;
  game.cannons.state.reloadLeft = 0;
  game.cannons.state.reloadRight = 0;
  game.cannons.state.effects.push(
    { kind: 'smoke', x: ship.x + 26, y: ship.y, life: 0.56, max: 0.85 },
    { kind: 'smoke', x: ship.x + 56, y: ship.y - 8, life: 0.28, max: 0.85 },
    { kind: 'splash', x: enemy.x + 24, y: enemy.y + 26, life: 0.44, max: 0.62 },
    { kind: 'smoke', x: enemy.x - 18, y: enemy.y + 12, life: 0.72, max: 0.85 },
    { kind: 'smoke', x: enemy.x + 34, y: enemy.y - 6, life: 0.48, max: 0.85 },
  );
  game.cannons.state.balls.push({ x: ship.x + 250, y: ship.y - 18, z: 28, vx: 250, vy: -8, vz: 24, life: 0.6, damage: 24, hostile: false, side: 'left' });
  game.state.notices.unshift('Raiders hull breached');
  game.state.noticeTimer = 3.2;
  game.state.screen = SCREEN_PLAY;
  return { screen: SCREEN_PLAY };
}

function stageStart(game) {
  game.reset();
  game.state.screen = SCREEN_TITLE;
  game.wind.state.angle = -0.12;
  game.ship.state.heading = -0.12;
  game.ship.state.sail = SAIL.full;
  run(game, 20);
  game.state.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}

export function stageShot(name, game) {
  if (name === 'sail') return stageSail(game);
  if (name === 'trade') return stageTrade(game);
  if (name === 'battle') return stageBattle(game);
  return stageStart(game);
}
