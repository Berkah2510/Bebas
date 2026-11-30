// The Tab chart: a parchment-style overlay of the discovered archipelago, its trade lanes, the
// player's live position and the raiding zones.
import { PALETTE, WORLD } from './config.js';

export function drawChart(context, ship, world) {
  const x = 190;
  const y = 86;
  const w = 900;
  const h = 558;
  context.fillStyle = 'rgba(31, 71, 69, 0.96)';
  context.fillRect(x, y, w, h);
  context.strokeStyle = PALETTE.sand;
  context.lineWidth = 3;
  context.strokeRect(x + 3, y + 3, w - 6, h - 6);
  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';
  context.fillStyle = PALETTE.text;
  context.font = 'bold 38px Trebuchet MS, sans-serif';
  context.fillText('THE SALTWATER CHART', x + 34, y + 54);
  context.fillStyle = PALETTE.muted;
  context.font = '17px Trebuchet MS, sans-serif';
  context.fillText('Trade lanes in gold · raiding grounds in rust · Tab to close', x + 34, y + 80);

  const mapX = x + 46;
  const mapY = y + 104;
  const mapW = w - 92;
  const mapH = h - 150;
  const px = (v) => mapX + (v / WORLD.width) * mapW;
  const py = (v) => mapY + (v / WORLD.height) * mapH;
  context.strokeStyle = 'rgba(107,185,166,0.25)';
  context.lineWidth = 1;
  for (let i = 1; i < 6; i += 1) {
    context.beginPath();
    context.moveTo(mapX + (mapW * i) / 6, mapY);
    context.lineTo(mapX + (mapW * i) / 6, mapY + mapH);
    context.stroke();
    context.beginPath();
    context.moveTo(mapX, mapY + (mapH * i) / 6);
    context.lineTo(mapX + mapW, mapY + (mapH * i) / 6);
    context.stroke();
  }
  for (const zone of world.state.zones) {
    context.fillStyle = 'rgba(176,84,65,0.14)';
    context.beginPath();
    context.ellipse(px(zone.x), py(zone.y), (zone.radius / WORLD.width) * mapW, (zone.radius / WORLD.height) * mapH, 0, 0, 6.283);
    context.fill();
  }
  const ports = world.state.ports;
  context.strokeStyle = 'rgba(242,193,78,0.55)';
  context.lineWidth = 2;
  context.setLineDash([7, 6]);
  for (const route of world.state.routes) {
    const a = ports[route.a];
    const b = ports[route.b];
    context.beginPath();
    context.moveTo(px(a.px), py(a.py));
    context.lineTo(px(b.px), py(b.py));
    context.stroke();
  }
  context.setLineDash([]);
  for (const port of ports) {
    const cx = px(port.px);
    const cy = py(port.py);
    context.fillStyle = port.discovered ? PALETTE.sand : 'rgba(184,208,202,0.38)';
    context.beginPath();
    context.arc(cx, cy, 8, 0, 6.283);
    context.fill();
    if (port.discovered) {
      context.fillStyle = PALETTE.text;
      context.font = '17px Trebuchet MS, sans-serif';
      context.fillText(port.name, cx + 13, cy + 6);
    }
  }
  context.fillStyle = PALETTE.sail;
  context.beginPath();
  const sx = px(ship.x);
  const sy = py(ship.y);
  context.moveTo(sx + Math.cos(ship.heading) * 10, sy + Math.sin(ship.heading) * 10);
  context.lineTo(sx - Math.cos(ship.heading) * 8 - Math.sin(ship.heading) * 6, sy - Math.sin(ship.heading) * 8 + Math.cos(ship.heading) * 6);
  context.lineTo(sx - Math.cos(ship.heading) * 8 + Math.sin(ship.heading) * 6, sy - Math.sin(ship.heading) * 8 - Math.cos(ship.heading) * 6);
  context.fill();
  context.fillStyle = PALETTE.text;
  context.font = 'bold 17px Trebuchet MS, sans-serif';
  context.fillText('YOU', sx + 14, sy - 10);
}
