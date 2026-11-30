// The player's galleon: wind-driven motion, sail trim, hull, crew, cargo and a code-drawn hull
// with a belly/luffing sail and a wake trail.
import { CARGO, HULL, PALETTE, SAIL, SAILING, START_CARGO } from './config.js';

export function createShip(world, random) {
  const state = {
    x: world.state.start.x,
    y: world.state.start.y,
    heading: -Math.PI / 2,
    speed: 0,
    heel: 0,
    bob: 0,
    sail: SAIL.full,
    hull: HULL.startHull,
    crew: HULL.startCrew,
    morale: HULL.startMorale,
    gold: HULL.startGold,
    cargo: { ...START_CARGO },
    wake: [],
    wakeTimer: 0,
    docked: -1,
    payday: HULL.paydaySeconds,
    alive: true,
    name: 'Wake Runner',
  };

  function cargoCount() {
    let n = 0;
    for (const kind of CARGO) n += state.cargo[kind];
    return n;
  }

  function step(dt, input, wind) {
    if (!state.alive) return;
    const turn = input.turn;
    state.heading += turn * SAILING.turnRate * dt * (state.sail === SAIL.furled ? SAILING.turnAtRest / SAILING.turnRate : 1);
    const rel = Math.cos(state.heading - wind.state.angle);
    let thrust = state.sail * SAILING.windForce * (wind.state.speed / 96) * rel;
    if (rel < SAILING.noGoCos) thrust = state.sail * SAILING.noGoThrust;
    state.speed += (thrust * 150 - state.speed * SAILING.drag * 3.1) * dt;
    state.speed = Math.max(-24, Math.min(SAILING.maxSpeed, state.speed));
    state.x += Math.cos(state.heading) * state.speed * dt;
    state.y += Math.sin(state.heading) * state.speed * dt * 0.62;
    state.x = Math.max(40, Math.min(world.state.width - 40, state.x));
    state.y = Math.max(40, Math.min(world.state.height - 40, state.y));
    state.heel += (Math.sin(state.heading - wind.state.angle) * SAILING.heel * state.sail - state.heel) * Math.min(1, dt * 3);
    state.bob += dt * 1.9;

    state.wakeTimer -= dt;
    if (state.wakeTimer <= 0 && Math.abs(state.speed) > 20) {
      state.wakeTimer = 0.09;
      state.wake.push({ x: state.x - Math.cos(state.heading) * 32, y: state.y - Math.sin(state.heading) * 20, life: 1 });
      if (state.wake.length > 66) state.wake.shift();
    }
    for (let i = state.wake.length - 1; i >= 0; i -= 1) {
      state.wake[i].life -= dt * 0.37;
      if (state.wake[i].life <= 0) state.wake.splice(i, 1);
    }

    state.payday -= dt;
    if (state.payday <= 0) {
      state.payday += HULL.paydaySeconds;
      state.gold = Math.max(0, state.gold - state.crew * HULL.wagesPerCrew);
    }
    state.morale = Math.max(0, Math.min(100, state.morale + dt * (state.crew > 0 ? 0.06 : -0.4)));
  }

  function damage(amount) {
    state.hull -= amount;
    state.morale = Math.max(0, state.morale - HULL.moraleLossHit);
    if (state.hull <= 0) {
      state.hull = 0;
      state.alive = false;
    }
  }

  function draw(context, screenX, screenY, wind, scale = 1) {
    const a = state.heading;
    context.save();
    context.translate(screenX, screenY);
    context.scale(scale, scale);
    context.rotate(Math.sin(a) * 0.06 + state.heel * 0.5);

    for (const w of state.wake) {
      const wx = (w.x - state.x) * 1.0;
      const wy = (w.y - state.y) * 1.0;
      context.globalAlpha = w.life * 0.32;
      context.fillStyle = PALETTE.foam;
      context.beginPath();
      context.ellipse(wx, wy + 13, 17 * w.life, 4 * w.life, 0, 0, 6.283);
      context.fill();
    }
    context.globalAlpha = 1;

    context.fillStyle = 'rgba(2, 20, 24, 0.28)';
    context.beginPath();
    context.ellipse(2, 18, 55, 13, 0, 0, 6.283);
    context.fill();

    context.fillStyle = PALETTE.hullDark;
    context.beginPath();
    context.moveTo(-56, -3);
    context.quadraticCurveTo(-38, 24, 32, 20);
    context.quadraticCurveTo(58, 15, 68, -1);
    context.quadraticCurveTo(36, 9, -44, 5);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.hull;
    context.beginPath();
    context.moveTo(-54, -5);
    context.quadraticCurveTo(0, 15, 64, -4);
    context.lineTo(56, -13);
    context.quadraticCurveTo(-6, 4, -50, -13);
    context.closePath();
    context.fill();
    context.fillStyle = PALETTE.deck;
    context.fillRect(-40, -12, 94, 5);

    context.fillStyle = PALETTE.hullDark;
    context.fillRect(-40, -17, 5, 14);
    context.fillRect(18, -17, 5, 13);
    context.fillRect(45, -17, 4, 12);

    const rel = Math.cos(a - wind.state.angle);
    const luff = Math.max(0, -rel - 0.15);
    context.strokeStyle = PALETTE.hullDark;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(4, -14);
    context.lineTo(4, -102);
    context.stroke();
    context.beginPath();
    context.moveTo(-30, -18);
    context.lineTo(2, -86);
    context.stroke();
    context.fillStyle = PALETTE.sail;
    context.beginPath();
    context.moveTo(4, -96);
    context.quadraticCurveTo(24 + luff * 26, -57, 30 - luff * 12, -22);
    context.lineTo(-4, -20);
    context.quadraticCurveTo(-18 - luff * 16, -54, 4, -96);
    context.fill();
    context.fillStyle = PALETTE.sailShade;
    context.beginPath();
    context.moveTo(4, -96);
    context.quadraticCurveTo(12 + luff * 16, -58, 14 - luff * 8, -22);
    context.lineTo(-4, -20);
    context.quadraticCurveTo(-18 - luff * 16, -54, 4, -96);
    context.fill();
    context.strokeStyle = 'rgba(81, 47, 32, 0.45)';
    context.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const y = -96 + i * 19;
      context.beginPath();
      context.moveTo(-12 + i * 2, y);
      context.lineTo(16 + luff * 12 - i * 2, y - 2);
      context.stroke();
    }
    context.fillStyle = PALETTE.enemySail;
    context.beginPath();
    context.moveTo(52, -16);
    context.lineTo(52, -62);
    context.quadraticCurveTo(64, -44, 63, -17);
    context.fill();
    context.restore();
  }

  return { state, step, damage, cargoCount, draw };
}
