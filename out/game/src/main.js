// Boot, fixed-step loop and screen flow for Saltwake. The renderer paints what the simulation
// holds; the simulation advances only in 1/60 s steps, however fast the display runs.
import { FIELD, HULL, MAX_FRAME, PALETTE, SAIL, STEP, WORLD } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createWind } from './wind.js';
import { createShip } from './ship.js';
import { createEnemies, drawEnemies } from './enemies.js';
import { createCannons, updateCamera, worldToScreen } from './cannons.js';
import { createEconomy, ACTION_BUY, ACTION_HIRE, ACTION_REPAIR, ACTION_SELL } from './economy.js';
import { drawHud } from './hud.js';
import { drawChart } from './chart.js';
import { createRenderer } from './render.js';
import { ACTION_CONFIRM, ACTION_DOCK, ACTION_FIRE, ACTION_PAUSE, ACTION_TAB, createInput } from './input.js';
import { unlockAudio, boom, coin, creak, splash } from './audio.js';
import { stageShot } from './shots.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_DOCK = 'dock';
export const SCREEN_CHART = 'chart';
export const SCREEN_OVER = 'over';

export function createGame(random) {
  const world = createWorld(random);
  const wind = createWind(random);
  const ship = createShip(world, random);
  const enemies = createEnemies(world, random);
  const cannons = createCannons(random);
  const economy = createEconomy(world);
  const camera = { x: ship.state.x - 640, y: ship.state.y - 250 };
  const state = {
    screen: SCREEN_TITLE,
    time: 0,
    notices: [],
    noticeTimer: 0,
    best: 0,
    kills: 0,
  };

  function toScreen(x, y) {
    return worldToScreen(x, y, camera);
  }

  function aimFromPointer(pointer) {
    return {
      x: pointer.x + camera.x - 640,
      y: (pointer.y - 190) / 0.78 + camera.y,
    };
  }

  function notice(text) {
    state.notices.unshift(text);
    if (state.notices.length > 4) state.notices.pop();
    state.noticeTimer = 3.2;
  }

  function reset() {
    world.state.ports.forEach((port, index) => {
      port.discovered = index === 0;
    });
    Object.assign(ship.state, {
      x: world.state.start.x,
      y: world.state.start.y,
      heading: -Math.PI / 2,
      speed: 0,
      heel: 0,
      sail: SAIL.full,
      hull: 100,
      crew: 6,
      morale: 78,
      gold: 240,
      alive: true,
      wake: [],
      wakeTimer: 0,
      docked: -1,
      payday: 90,
    });
    for (const kind of ['rum', 'spice', 'timber', 'sugar']) ship.state.cargo[kind] = 0;
    ship.state.cargo.rum = 4;
    ship.state.cargo.spice = 2;
    ship.state.cargo.sugar = 3;
    cannons.state.balls.length = 0;
    cannons.state.effects.length = 0;
    cannons.state.reloadLeft = 0;
    cannons.state.reloadRight = 0;
    economy.state.selected = 0;
    economy.state.last = '';
    enemies.reset();
    state.notices.length = 0;
    state.kills = 0;
    state.time = 0;
    camera.x = ship.state.x - 640;
    camera.y = ship.state.y - 250;
  }

  function discover() {
    for (const port of world.state.ports) {
      if (!port.discovered && Math.hypot(port.px - ship.state.x, port.py - ship.state.y) < 640) {
        port.discovered = true;
        notice(`Charted ${port.name}`);
      }
    }
  }

  function nearestPort() {
    let found = -1;
    let best = WORLD.dockRadius;
    for (const port of world.state.ports) {
      const d = Math.hypot(port.px - ship.state.x, port.py - ship.state.y);
      if (d < best) {
        best = d;
        found = port.id;
      }
    }
    return found;
  }

  function step(dt, controls) {
    const actions = controls.actions || 0;
    state.noticeTimer = Math.max(0, state.noticeTimer - dt);
    economy.step(dt);

    if (state.screen === SCREEN_TITLE) {
      wind.step(dt);
      state.time += dt;
      return;
    }
    if (state.screen === SCREEN_PAUSED || state.screen === SCREEN_OVER) return;

    if (state.screen === SCREEN_DOCK) {
      const port = world.state.ports[ship.state.docked];
      if (port) {
        if (actions & ACTION_BUY) economy.apply(ship.state, port, ACTION_BUY);
        if (actions & ACTION_SELL) economy.apply(ship.state, port, ACTION_SELL);
        if (actions & ACTION_HIRE) economy.apply(ship.state, port, ACTION_HIRE);
        if (actions & ACTION_REPAIR) economy.apply(ship.state, port, ACTION_REPAIR);
      }
      if (actions & ACTION_DOCK) {
        state.screen = SCREEN_PLAY;
        ship.state.docked = -1;
      }
      wind.step(dt);
      state.time += dt;
      return;
    }

    if (state.screen === SCREEN_CHART) {
      if (actions & ACTION_TAB) state.screen = SCREEN_PLAY;
      wind.step(dt);
      state.time += dt;
      return;
    }

    state.time += dt;
    wind.step(dt);
    if (controls.throttle > 0) ship.state.sail = SAIL.full;
    else if (controls.throttle < 0) ship.state.sail = SAIL.half;
    if (actions & 16) ship.state.sail = ship.state.sail === SAIL.furled ? SAIL.full : SAIL.furled;
    ship.step(dt, controls, wind);
    discover();

    if (controls.aim) cannons.state.aim.x = controls.aim.x;
    if (controls.aim) cannons.state.aim.y = controls.aim.y;
    if (actions & ACTION_FIRE) {
      const before = cannons.state.balls.length;
      if (cannons.playerFire(ship.state) && cannons.state.balls.length > before) {
        boom();
      }
    }
    enemies.step(dt, ship.state, wind, cannons);
    const kills = enemies.takeKills();
    for (const kill of kills) {
      state.kills += 1;
      ship.state.gold += kill.gold;
      let held = 0;
      for (const kind of ['rum', 'spice', 'timber', 'sugar']) held += ship.state.cargo[kind];
      if (held < HULL.capacity) ship.state.cargo[kill.cargo] += 1;
      ship.state.morale = Math.min(100, ship.state.morale + 5);
      notice(`Raiders sunk! ${kill.gold}g and ${kill.cargo} taken`);
      coin();
    }
    cannons.step(dt, ship.state, enemies);
    updateCamera(camera, ship.state, dt);

    if (actions & ACTION_DOCK) {
      const port = nearestPort();
      if (port >= 0 && Math.abs(ship.state.speed) < 140) {
        ship.state.docked = port;
        ship.state.sail = SAIL.furled;
        state.screen = SCREEN_DOCK;
        economy.state.last = '';
        coin();
      } else notice('Slow down near a dock to berth');
    }
    if (actions & ACTION_TAB) state.screen = SCREEN_CHART;
    if (!ship.state.alive) {
      state.screen = SCREEN_OVER;
      state.best = Math.max(state.best, ship.state.gold);
      notice('The Wake Runner is lost');
    }
  }

  function draw(renderer) {
    renderer.begin();
    renderer.sky(state.time);
    renderer.water(state.time);
    renderer.drawIslands(world, camera, state.time, toScreen);
    wind.draw(renderer.context, camera);
    cannons.drawWorld(renderer.context, toScreen, camera);
    drawEnemies(renderer.context, enemies, camera, wind, toScreen);
    const p = toScreen(ship.state.x, ship.state.y);
    const scale = 1.16 + (p.y - 380) / 2200;
    ship.draw(renderer.context, p.x, p.y, wind, scale);

    if (state.screen === SCREEN_PLAY || state.screen === SCREEN_CHART || state.screen === SCREEN_DOCK || state.screen === SCREEN_PAUSED) {
      cannons.drawArc(renderer.context, ship.state, enemies, toScreen, camera);
      drawHud(renderer.context, ship.state, wind, cannons);
      const port = ship.state.docked >= 0 ? world.state.ports[ship.state.docked] : null;
      const near = nearestPort();
      if (port) economy.drawPortPanel(renderer.context, ship.state, port, true);
      else if (near >= 0 && state.screen === SCREEN_PLAY) {
        renderer.context.fillStyle = PALETTE.text;
        renderer.context.font = 'bold 22px Trebuchet MS, sans-serif';
        renderer.context.textAlign = 'center';
        renderer.context.fillText(`E — berth at ${world.state.ports[near].name}`, FIELD.width / 2, 620);
        renderer.context.textAlign = 'left';
      }
      if (state.noticeTimer > 0) {
        renderer.context.fillStyle = PALETTE.gold;
        renderer.context.font = 'bold 22px Trebuchet MS, sans-serif';
        renderer.context.textAlign = 'center';
        renderer.context.fillText(state.notices[0], FIELD.width / 2, 606);
        renderer.context.textAlign = 'left';
      }
      if (state.screen === SCREEN_CHART) drawChart(renderer.context, ship.state, world);
      if (state.screen === SCREEN_PAUSED) panel(renderer.context, 'PAUSED', ['The sea holds its breath.'], 'Press P to resume');
    }
    if (state.screen === SCREEN_TITLE) title(renderer, wind);
    if (state.screen === SCREEN_OVER) {
      panel(renderer.context, 'SUNK', [`Gold carried: ${ship.state.gold}`, `Raiders sunk: ${state.kills}`], 'Press Space to sail again');
    }
  }

  function panel(context, heading, lines, prompt) {
    context.fillStyle = 'rgba(5, 24, 28, 0.86)';
    context.fillRect(360, 240, 560, 250);
    context.strokeStyle = PALETTE.sand;
    context.lineWidth = 3;
    context.strokeRect(364, 244, 552, 242);
    context.textAlign = 'center';
    context.fillStyle = PALETTE.text;
    context.font = 'bold 48px Trebuchet MS, sans-serif';
    context.fillText(heading, 640, 310);
    context.font = '22px Trebuchet MS, sans-serif';
    lines.forEach((line, i) => context.fillText(line, 640, 356 + i * 32));
    context.fillStyle = PALETTE.gold;
    context.font = '19px Trebuchet MS, sans-serif';
    context.fillText(prompt, 640, 462);
    context.textAlign = 'left';
  }

  function title(renderer, windField) {
    const ctx = renderer.context;
    ctx.fillStyle = 'rgba(4, 28, 33, 0.58)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.save();
    ctx.translate(318, 438);
    ctx.scale(2.2, 2.2);
    const fake = { heading: -0.12, heel: 0.04, bob: 0, wake: [], sail: 1 };
    ship.draw(ctx, 0, 0, windField, 1);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.sail;
    ctx.font = 'bold 104px Trebuchet MS, sans-serif';
    ctx.fillText('SALTWAKE', 556, 292);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 25px Trebuchet MS, sans-serif';
    ctx.fillText('TRADE THE TIDES. BREAK THE RAUDERS.', 562, 334);
    ctx.fillStyle = PALETTE.text;
    ctx.font = '21px Trebuchet MS, sans-serif';
    const hints = [
      'W / S — full / half sail     Q — furl sails',
      'A / D — steer     E — dock and trade     Tab — chart',
      'Mouse — aim guns     Space — fire broadside',
      '',
      'Press Space or click to set sail',
    ];
    hints.forEach((line, i) => ctx.fillText(line, 562, 390 + i * 38));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '17px Trebuchet MS, sans-serif';
    ctx.fillText('Buy low at one port, sell high at another. Sink the rust-sail patrols.', 562, 630);
    ctx.textAlign = 'left';
  }

  reset();
  return { state, world, wind, ship, enemies, cannons, economy, camera, step, draw, reset, toScreen, aimFromPointer, notice };
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

function announce(message) {
  status.textContent = message;
}

if (shot) {
  const game = createGame(createRandom(seed));
  const scene = stageShot(shot, game);
  let painted = 0;
  function paint() {
    game.state.screen = scene.screen;
    game.draw(renderer);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
} else {
  const game = createGame(createRandom(seed));
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();
  let creakTimer = 2;

  function actions() {
    return input.takeActions();
  }

  function handleMeta(flags) {
    if (game.state.screen === SCREEN_TITLE && (flags & ACTION_CONFIRM)) {
      unlockAudio();
      game.reset();
      game.state.screen = SCREEN_PLAY;
      announce('Under way. Trade or fight.');
    } else if (game.state.screen === SCREEN_OVER && (flags & ACTION_CONFIRM)) {
      game.reset();
      game.state.screen = SCREEN_PLAY;
    } else if (flags & ACTION_PAUSE) {
      if (game.state.screen === SCREEN_PLAY) game.state.screen = SCREEN_PAUSED;
      else if (game.state.screen === SCREEN_PAUSED) game.state.screen = SCREEN_PLAY;
    }
  }

  function step() {
    const flags = actions();
    handleMeta(flags);
    const aim = game.aimFromPointer(input.pointer);
    game.step(STEP, { turn: input.turn, throttle: input.throttle, actions: flags, aim });
    if (game.state.screen === SCREEN_PLAY && Math.abs(game.ship.state.speed) > 40) {
      creakTimer -= STEP;
      if (creakTimer <= 0) {
        creakTimer = 3 + Math.random() * 2;
        creak();
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    game.draw(renderer);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.screen === SCREEN_PLAY) game.state.screen = SCREEN_PAUSED;
  });
  canvas.addEventListener('pointerdown', unlockAudio);
  announce('Saltwake. Press Space to begin.');
  requestAnimationFrame(frame);
}
