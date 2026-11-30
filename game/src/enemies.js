import { ENEMY, PALETTE } from './config.js';

export function createEnemies(world, random) {
  const state = { ships: [], kills: [], time: 0 };

  function spawn(index, awayFrom) {
    const zone = world.state.zones[index % world.state.zones.length];
    let x = zone.x + (random() - 0.5) * zone.radius * 1.6;
    let y = zone.y + (random() - 0.5) * zone.radius * 1.2;
    if (awayFrom && Math.hypot(x - awayFrom.x, y - awayFrom.y) < ENEMY.spawnMin * 0.6) {
      x += ENEMY.spawnMin;
      y -= ENEMY.spawnMin * 0.4;
    }
    return {
      id: index,
      name: ['Rust Gull', 'Black Kite', 'Mire Wraith', 'Cinder Jack', 'Salt Reaver'][index % 5],
      x: Math.max(60, Math.min(world.state.width - 60, x)),
      y: Math.max(60, Math.min(world.state.height - 60, y)),
      heading: random() * Math.PI * 2,
      speed: 60,
      hull: ENEMY.hull,
      alive: true,
      respawn: 0,
      reload: ENEMY.reload * random(),
      flash: 0,
      patrol: random() * 6.28,
    };
  }

  function reset() {
    state.ships.length = 0;
    state.kills.length = 0;
    state.time = 0;
    for (let i = 0; i < ENEMY.count; i += 1) state.ships.push(spawn(i, null));
  }

  function step(dt, ship, wind, cannons) {
    state.time += dt;
    for (const enemy of state.ships) {
      if (!enemy.alive) {
        enemy.respawn -= dt;
        if (enemy.respawn <= 0) Object.assign(enemy, spawn(enemy.id, ship));
        continue;
      }
      enemy.flash = Math.max(0, enemy.flash - dt);
      const dx = ship.x - enemy.x;
      const dy = (ship.y - enemy.y) * 0.8;
      const distance = Math.hypot(dx, dy);
      const chase = ship.alive && distance < ENEMY.sight;
      let desired;
      if (chase) {
        desired = Math.atan2(dy, dx);
        enemy.speed += (ENEMY.speed - enemy.speed) * Math.min(1, dt * 1.2);
      } else {
        enemy.patrol += dt * 0.21;
        desired = enemy.heading + Math.sin(enemy.patrol) * 0.5;
        enemy.speed += (62 - enemy.speed) * Math.min(1, dt);
      }
      let diff = ((desired - enemy.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      enemy.heading += Math.max(-ENEMY.turnRate * dt, Math.min(ENEMY.turnRate * dt, diff));
      enemy.x += Math.cos(enemy.heading) * enemy.speed * dt;
      enemy.y += Math.sin(enemy.heading) * enemy.speed * dt * 0.68;
      enemy.x = Math.max(40, Math.min(world.state.width - 40, enemy.x));
      enemy.y = Math.max(40, Math.min(world.state.height - 40, enemy.y));
      enemy.reload -= dt;
      if (chase && distance < ENEMY.range && enemy.reload <= 0) {
        cannons.enemyFire(enemy, ship);
        enemy.reload = ENEMY.reload + random() * 0.7;
        enemy.flash = 0.18;
      }
    }
  }

  function takeKills() {
    const taken = state.kills.slice();
    state.kills.length = 0;
    return taken;
  }

  function hit(enemy, damage) {
    if (!enemy.alive) return false;
    enemy.hull -= damage;
    enemy.flash = 0.16;
    if (enemy.hull <= 0) {
      enemy.alive = false;
      enemy.respawn = ENEMY.respawn;
      state.kills.push({
        gold: ENEMY.lootGold[0] + Math.floor(random() * (ENEMY.lootGold[1] - ENEMY.lootGold[0])),
        cargo: CARGO_LOOT[Math.floor(random() * CARGO_LOOT.length)],
        x: enemy.x,
        y: enemy.y,
      });
      return true;
    }
    return false;
  }

  const CARGO_LOOT = ['rum', 'spice', 'timber', 'sugar'];
  reset();
  return { state, reset, step, hit, takeKills };
}

export function drawEnemies(context, enemies, camera, wind, toScreen) {
  for (const enemy of enemies.state.ships) {
    if (!enemy.alive) continue;
    const p = toScreen(enemy.x, enemy.y, camera);
    if (p.x < -140 || p.x > 1420 || p.y < 60 || p.y > 780) continue;
    const scale = 0.92 + (p.y - 360) / 2600;
    context.save();
    context.translate(p.x, p.y);
    context.scale(scale, scale);
    context.fillStyle = 'rgba(2, 18, 22, 0.3)';
    context.beginPath();
    context.ellipse(2, 16, 48, 11, 0, 0, 6.283);
    context.fill();
    context.fillStyle = enemy.flash > 0 ? PALETTE.text : PALETTE.enemyHull;
    context.beginPath();
    context.moveTo(-50, -2);
    context.quadraticCurveTo(-26, 20, 30, 17);
    context.quadraticCurveTo(54, 12, 62, -2);
    context.quadraticCurveTo(20, 7, -44, 4);
    context.closePath();
    context.fill();
    context.fillStyle = '#4b3730';
    context.fillRect(-34, -10, 84, 4);
    context.strokeStyle = '#1b1718';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(0, -12);
    context.lineTo(0, -88);
    context.stroke();
    const luff = Math.max(0, -Math.cos(enemy.heading - wind.state.angle) - 0.1);
    context.fillStyle = PALETTE.enemySail;
    context.beginPath();
    context.moveTo(0, -82);
    context.quadraticCurveTo(24 + luff * 18, -50, 26 - luff * 8, -18);
    context.lineTo(-3, -16);
    context.quadraticCurveTo(-14 - luff * 12, -48, 0, -82);
    context.fill();
    context.fillStyle = PALETTE.enemySailDark;
    context.beginPath();
    context.moveTo(0, -82);
    context.quadraticCurveTo(10 + luff * 10, -48, 10 - luff * 4, -18);
    context.lineTo(-3, -16);
    context.quadraticCurveTo(-14 - luff * 12, -48, 0, -82);
    context.fill();
    context.fillStyle = '#1b1718';
    context.fillRect(-2, -96, 24, 11);
    context.fillStyle = PALETTE.enemySail;
    context.fillRect(3, -92, 3, 3);
    context.fillRect(11, -92, 3, 3);
    context.restore();
  }
}
