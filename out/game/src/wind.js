// The wind field: a slowly rotating global direction, a varying strength, and drifting streaks
// that show the breeze across the water. Pure simulation plus its own water-overlay drawing.
import { FIELD, PALETTE, WIND } from './config.js';

export function createWind(random) {
  const state = {
    angle: -0.6 + random() * 0.6,
    speed: WIND.baseSpeed,
    gust: 0,
    time: 0,
    streaks: [],
  };
  for (let i = 0; i < WIND.streakCount; i += 1) {
    state.streaks.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      len: WIND.streakMin + random() * (WIND.streakMax - WIND.streakMin),
      alpha: 0.08 + random() * 0.18,
      phase: random() * 6.283,
    });
  }

  function step(dt) {
    state.time += dt;
    state.angle += Math.sin(state.time * WIND.rotateRate * 2.1) * WIND.rotateRate * dt;
    state.gust = Math.sin(state.time * WIND.gustRate * 2.4) * 0.5 + Math.sin(state.time * WIND.gustRate * 0.73 + 1.3) * 0.5;
    state.speed = WIND.baseSpeed + WIND.speedRange * 0.5 * state.gust;
    const dx = Math.cos(state.angle);
    const dy = Math.sin(state.angle);
    for (const streak of state.streaks) {
      streak.x += dx * state.speed * 0.72 * dt;
      streak.y += dy * state.speed * 0.28 * dt;
      if (streak.x > FIELD.width + 120) {
        streak.x = -120;
        streak.y = random() * FIELD.height;
      }
      if (streak.x < -140) {
        streak.x = FIELD.width + 120;
        streak.y = random() * FIELD.height;
      }
    }
  }

  function draw(context, camera) {
    const dx = Math.cos(state.angle);
    const dy = Math.sin(state.angle);
    context.save();
    context.lineCap = 'round';
    for (const streak of state.streaks) {
      const x = streak.x - camera.x * 0.24;
      const y = streak.y - camera.y * 0.18 + FIELD.horizon;
      if (x < -120 || x > FIELD.width + 120 || y < FIELD.horizon || y > FIELD.height) continue;
      context.strokeStyle = `rgba(220, 250, 231, ${streak.alpha * (0.7 + 0.3 * state.gust)})`;
      context.lineWidth = 1.4 + streak.alpha * 3;
      context.beginPath();
      context.moveTo(x, y);
      context.lineTo(x + dx * streak.len, y + dy * streak.len * 0.32);
      context.stroke();
    }
    context.fillStyle = PALETTE.foam;
    context.globalAlpha = 0.22;
    for (let i = 0; i < 8; i += 1) {
      const x = ((i * 173 + state.time * WIND.drift) % (FIELD.width + 200)) - 100;
      const y = FIELD.horizon + 24 + (i * 61) % (FIELD.height - FIELD.horizon - 40);
      context.fillRect(x, y, 16, 2);
    }
    context.restore();
  }

  return { state, step, draw };
}
