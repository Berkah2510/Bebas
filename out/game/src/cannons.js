// Mouse-aimed gunnery: physics-driven balls, a dotted predicted arc across the water, hit
// detection against enemy hulls, splashes, smoke and reload timers for both sides.
import { CANNON, PALETTE } from './config.js';

export function createCannons(random) {
  const state = {
    balls: [],
    effects: [],
    reloadLeft: 0,
    reloadRight: 0,
    aim: { x: 900, y: 380 },
    shots: 0,
    hits: 0,
  };

  function fire(fromX, fromY, targetX, targetY, side, damage, hostile) {
    const dx = targetX - fromX;
    const dy = (targetY - fromY) * 0.8;
    const distance = Math.hypot(dx, dy);
    if (distance > CANNON.range * 1.6) return false;
    const flight = Math.min(1.8, Math.max(0.25, distance / CANNON.ballSpeed));
    const vx = dx / flight;
    const vy = dy / flight;
    const vz = CANNON.gravity * flight * 0.5;
    state.balls.push({ x: fromX, y: fromY, z: 4, vx, vy, vz, life: flight, damage, hostile, side });
    state.effects.push({ kind: 'smoke', x: fromX, y: fromY, life: CANNON.smokeLife, max: CANNON.smokeLife });
    if (state.balls.length > CANNON.maxBalls) state.balls.shift();
    if (!hostile) state.shots += 1;
    return true;
  }

  function playerFire(ship) {
    if (state.reloadLeft > 0 || state.reloadRight > 0 || !ship.alive) return false;
    const side = state.reloadLeft <= state.reloadRight ? 'left' : 'right';
    const dx = Math.cos(ship.heading) * 26;
    const dy = Math.sin(ship.heading) * 18;
    const ok = fire(ship.x + dx, ship.y + dy, state.aim.x, state.aim.y, side, CANNON.damage, false);
    if (ok) {
      if (side === 'left') state.reloadLeft = CANNON.reload;
      else state.reloadRight = CANNON.reload;
    }
    return ok;
  }

  function enemyFire(enemy, ship) {
    fire(enemy.x, enemy.y, ship.x, ship.y, 'enemy', CANNON.enemyDamage, true);
  }

  function step(dt, ship, enemies) {
    state.reloadLeft = Math.max(0, state.reloadLeft - dt);
    state.reloadRight = Math.max(0, state.reloadRight - dt);
    for (let i = state.balls.length - 1; i >= 0; i -= 1) {
      const ball = state.balls[i];
      ball.x += ball.vx * dt;
      ball.y += ball.vy * dt;
      ball.z += ball.vz * dt;
      ball.vz -= CANNON.gravity * dt;
      ball.life -= dt;
      if (ball.z <= 0) {
        state.effects.push({ kind: 'splash', x: ball.x, y: ball.y, life: CANNON.splashLife, max: CANNON.splashLife });
        state.balls.splice(i, 1);
        continue;
      }
      if (ball.hostile) {
        if (Math.hypot(ball.x - ship.x, ball.y - ship.y) < CANNON.hitRadius) {
          ship.damage(ball.damage);
          state.effects.push({ kind: 'smoke', x: ball.x, y: ball.y, life: CANNON.smokeLife, max: CANNON.smokeLife });
          state.balls.splice(i, 1);
        }
      } else {
        let struck = false;
        for (const enemy of enemies.state.ships) {
          if (enemy.alive && Math.hypot(ball.x - enemy.x, ball.y - enemy.y) < CANNON.hitRadius) {
            enemies.hit(enemy, ball.damage);
            state.hits += 1;
            state.effects.push({ kind: 'smoke', x: ball.x, y: ball.y, life: CANNON.smokeLife, max: CANNON.smokeLife });
            struck = true;
            break;
          }
        }
        if (struck) state.balls.splice(i, 1);
      }
    }
    for (let i = state.effects.length - 1; i >= 0; i -= 1) {
      state.effects[i].life -= dt;
      if (state.effects[i].life <= 0) state.effects.splice(i, 1);
    }
  }

  function drawWorld(context, toScreen, camera) {
    for (const effect of state.effects) {
      const p = toScreen(effect.x, effect.y, camera);
      const t = 1 - effect.life / effect.max;
      if (effect.kind === 'splash') {
        context.strokeStyle = `rgba(217, 242, 228, ${(1 - t) * 0.8})`;
        context.lineWidth = 2;
        for (let ring = 0; ring < 3; ring += 1) {
          context.beginPath();
          context.ellipse(p.x, p.y + 14, 6 + t * 26 + ring * 6, 3 + t * 10 + ring * 2, 0, 0, 6.283);
          context.stroke();
        }
      } else {
        for (let i = 0; i < 6; i += 1) {
          const a = i * 1.05;
          const r = 8 + t * 34;
          context.fillStyle = `rgba(200, 195, 178, ${(1 - t) * 0.36})`;
          context.beginPath();
          context.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.45 - t * 18, 7 + t * 12, 0, 6.283);
          context.fill();
        }
      }
    }
    for (const ball of state.balls) {
      const p = toScreen(ball.x, ball.y, camera);
      context.fillStyle = PALETTE.text;
      context.beginPath();
      context.arc(p.x, p.y - ball.z * CANNON.zScale, CANNON.ballRadius, 0, 6.283);
      context.fill();
      context.fillStyle = 'rgba(6, 22, 26, 0.3)';
      context.beginPath();
      context.ellipse(p.x, p.y + 12, 7, 3, 0, 0, 6.283);
      context.fill();
    }
  }

  function drawArc(context, ship, enemies, toScreen, camera) {
    if (!ship.alive || (state.reloadLeft > 0 && state.reloadRight > 0)) return;
    const side = state.reloadLeft > 0 ? 'right' : 'left';
    const sx = ship.x + Math.cos(ship.heading) * 26;
    const sy = ship.y + Math.sin(ship.heading) * 18;
    let targetX = state.aim.x;
    let targetY = state.aim.y;
    let best = CANNON.range * 1.7;
    for (const enemy of enemies.state.ships) {
      if (!enemy.alive) continue;
      const d = Math.hypot(enemy.x - state.aim.x, enemy.y - state.aim.y);
      if (d < best) {
        best = d;
        targetX = enemy.x;
        targetY = enemy.y;
      }
    }
    const dx = targetX - sx;
    const dy = (targetY - sy) * 0.8;
    const distance = Math.hypot(dx, dy);
    const flight = Math.min(1.8, Math.max(0.25, distance / CANNON.ballSpeed));
    const vz = CANNON.gravity * flight * 0.5;
    context.save();
    for (let i = 1; i <= CANNON.arcDots; i += 1) {
      const t = (i / CANNON.arcDots) * flight;
      const x = sx + (dx / flight) * t;
      const y = sy + (dy / flight) * t;
      const z = 4 + vz * t - 0.5 * CANNON.gravity * t * t;
      if (z < 0) continue;
      const p = toScreen(x, y, camera);
      const fade = 1 - i / (CANNON.arcDots + 5);
      context.fillStyle = `rgba(255, 244, 216, ${0.25 + fade * 0.68})`;
      context.beginPath();
      context.arc(p.x, p.y - z * CANNON.zScale, 2.4 + fade * 1.7, 0, 6.283);
      context.fill();
    }
    const end = toScreen(targetX, targetY, camera);
    context.strokeStyle = 'rgba(255, 244, 216, 0.72)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(end.x, end.y + 12, 18, 0, 6.283);
    context.moveTo(end.x - 26, end.y + 12);
    context.lineTo(end.x - 11, end.y + 12);
    context.moveTo(end.x + 11, end.y + 12);
    context.lineTo(end.x + 26, end.y + 12);
    context.stroke();
    context.fillStyle = PALETTE.gold;
    context.font = 'bold 15px Trebuchet MS, sans-serif';
    context.textAlign = 'center';
    context.fillText(`${side === 'left' ? 'PORT' : 'STARBOARD'} GUNS`, sx + (end.x - sx) * 0.35, sy + (end.y - sy) * 0.35 - 70);
    context.restore();
  }

  return { state, step, playerFire, enemyFire, drawWorld, drawArc };
}

export function worldToScreen(x, y, camera) {
  return { x: x - camera.x + 640, y: (y - camera.y) * 0.78 + 190 };
}

export function updateCamera(camera, ship, dt) {
  const tx = ship.x - 640;
  const ty = ship.y - 250;
  const k = Math.min(1, dt * 2.8);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
}
