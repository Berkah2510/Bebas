// Sea and atmosphere: a warm sky over layered teal water, rows of moving swell crests, island
// silhouettes with palms and jetties, circling gulls. Draws the world beneath all other layers.
import { FIELD, PALETTE, WORLD } from './config.js';

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function sky(time) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.horizon + 40);
    gradient.addColorStop(0, PALETTE.skyTop);
    gradient.addColorStop(0.55, PALETTE.skyMid);
    gradient.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.horizon + 40);
    context.fillStyle = PALETTE.sun;
    context.globalAlpha = 0.42;
    context.beginPath();
    context.arc(FIELD.width * 0.76, FIELD.horizon - 26, 55, 0, 6.283);
    context.fill();
    context.globalAlpha = 1;
    for (let i = 0; i < 5; i += 1) {
      const gx = (i * 271 + time * 9) % (FIELD.width + 200) - 100;
      const gy = 42 + (i * 31) % 60 + Math.sin(time * 0.6 + i) * 5;
      context.strokeStyle = 'rgba(255,244,216,0.42)';
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(gx, gy);
      context.quadraticCurveTo(gx + 9, gy - 7, gx + 18, gy);
      context.quadraticCurveTo(gx + 27, gy - 7, gx + 36, gy);
      context.stroke();
    }
  }

  function water(time) {
    const gradient = context.createLinearGradient(0, FIELD.horizon, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.seaFar);
    gradient.addColorStop(0.42, PALETTE.sea);
    gradient.addColorStop(1, PALETTE.seaDeep);
    context.fillStyle = gradient;
    context.fillRect(0, FIELD.horizon, FIELD.width, FIELD.height - FIELD.horizon);
    for (let row = 0; row < 16; row += 1) {
      const y = FIELD.horizon + 16 + row * 34;
      const phase = time * (0.7 + row * 0.055);
      context.strokeStyle = row < 6 ? 'rgba(154,219,201,0.20)' : 'rgba(217,242,228,0.15)';
      context.lineWidth = row < 6 ? 1.6 : 2.3;
      context.beginPath();
      for (let x = -20; x <= FIELD.width + 20; x += 12) {
        const wave = Math.sin(x * 0.014 + phase + row * 0.8) * (3 + row * 0.7);
        if (x === -20) context.moveTo(x, y + wave);
        else context.lineTo(x, y + wave);
      }
      context.stroke();
    }
  }

  function drawIsland(context2, port, p, time, near) {
    const scale = near ? 1.6 : 0.75;
    const w = port.radius * 0.44 * scale;
    const h = 32 * scale;
    const y = p.y + 13;
    context2.fillStyle = 'rgba(3, 26, 29, 0.25)';
    context2.beginPath();
    context2.ellipse(p.x, y + h * 0.4, w * 1.15, h * 0.6, 0, 0, 6.283);
    context2.fill();
    context2.fillStyle = PALETTE.sand;
    context2.beginPath();
    context2.moveTo(p.x - w, y);
    context2.quadraticCurveTo(p.x - w * 0.3, y - h, p.x + w * 0.35, y - h * 0.8);
    context2.quadraticCurveTo(p.x + w, y - h * 0.2, p.x + w * 1.1, y + 5);
    context2.quadraticCurveTo(p.x, y + h * 0.55, p.x - w, y);
    context2.fill();
    context2.fillStyle = PALETTE.green;
    context2.beginPath();
    context2.moveTo(p.x - w * 0.76, y - h * 0.3);
    context2.quadraticCurveTo(p.x - w * 0.2, y - h * 1.5, p.x + w * 0.42, y - h * 0.85);
    context2.quadraticCurveTo(p.x + w * 0.8, y - h * 0.4, p.x + w * 0.72, y - h * 0.18);
    context2.closePath();
    context2.fill();
    for (let i = 0; i < 3; i += 1) {
      const tx = p.x + (i - 1) * w * 0.42;
      const sway = Math.sin(time * 0.8 + i + port.id) * 2;
      context2.strokeStyle = PALETTE.palm;
      context2.lineWidth = near ? 4 : 2;
      context2.beginPath();
      context2.moveTo(tx, y - h * 0.35);
      context2.quadraticCurveTo(tx + 5 + sway, y - h * 1.25, tx + sway, y - h * 1.85);
      context2.stroke();
      for (let f = 0; f < 5; f += 1) {
        const a = (f / 5) * Math.PI * 2;
        context2.beginPath();
        context2.moveTo(tx + sway, y - h * 1.85);
        context2.quadraticCurveTo(tx + sway + Math.cos(a) * 13, y - h * 1.96 + Math.sin(a) * 5, tx + sway + Math.cos(a) * 22, y - h * 1.75 + Math.sin(a) * 9);
        context2.stroke();
      }
    }
    if (near) {
      context2.strokeStyle = PALETTE.hullDark;
      context2.lineWidth = 6;
      context2.beginPath();
      context2.moveTo(p.x + w * 0.45, y + 14);
      context2.lineTo(p.x + w * 0.45 + 92, y + 55);
      context2.stroke();
      for (let i = 1; i < 4; i += 1) {
        context2.lineWidth = 3;
        context2.beginPath();
        context2.moveTo(p.x + w * 0.45 + i * 22, y + 14 + i * 10);
        context2.lineTo(p.x + w * 0.45 + i * 22, y + 24 + i * 10);
        context2.stroke();
      }
      context2.fillStyle = PALETTE.text;
      context2.font = 'bold 22px Trebuchet MS, sans-serif';
      context2.textAlign = 'center';
      context2.fillText(port.name.toUpperCase(), p.x, y - h * 2.3);
      context2.textAlign = 'left';
    }
  }

  function drawIslands(world, camera, time, toScreen) {
    const ports = world.state.ports;
    const order = ports
      .map((port) => ({ port, p: toScreen(port.px, port.py, camera) }))
      .filter((item) => item.p.x > -400 && item.p.x < FIELD.width + 400)
      .sort((a, b) => a.p.y - b.p.y);
    for (const item of order) {
      const near = Math.hypot(item.port.px - (camera.x + 640), item.port.py - (camera.y + 250)) < 1000;
      drawIsland(context, item.port, item.p, time, near);
    }
  }

  function begin() {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
  }

  resize();
  window.addEventListener('resize', resize);
  return { context, view, begin, sky, water, drawIslands };
}
