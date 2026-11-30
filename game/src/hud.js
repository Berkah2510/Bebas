// The ship's status panel: hull integrity, crew and morale, cargo manifest, gold and a large
// compass that shows the wind against the ship's heading.
import { CARGO, FIELD, HULL, PALETTE } from './config.js';

const LABELS = { rum: 'Rum', spice: 'Spice', timber: 'Timber', sugar: 'Sugar' };

function held(ship) {
  let count = 0;
  for (const kind of CARGO) count += ship.cargo[kind];
  return count;
}

export function drawHud(context, ship, wind, cannons) {
  context.fillStyle = PALETTE.panel;
  context.fillRect(18, 16, 386, 180);
  context.strokeStyle = 'rgba(107,185,166,0.6)';
  context.lineWidth = 2;
  context.strokeRect(18, 16, 386, 180);
  context.textBaseline = 'alphabetic';
  context.textAlign = 'left';
  context.fillStyle = PALETTE.text;
  context.font = 'bold 25px Trebuchet MS, sans-serif';
  context.fillText(ship.name.toUpperCase(), 38, 50);
  context.font = '17px Trebuchet MS, sans-serif';
  context.fillStyle = PALETTE.muted;
  context.fillText('CREW / CARGO MANIFEST', 38, 74);
  context.fillStyle = PALETTE.gold;
  context.font = 'bold 24px Trebuchet MS, sans-serif';
  context.fillText(`${ship.gold} GOLD`, 310, 50);

  context.fillStyle = PALETTE.text;
  context.font = '18px Trebuchet MS, sans-serif';
  context.fillText(`Crew ${ship.crew}`, 38, 104);
  context.fillText(`Morale ${Math.round(ship.morale)}%`, 38, 132);
  context.fillText(`Hold ${held(ship)}/${HULL.capacity}`, 190, 104);
  CARGO.forEach((kind, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    context.fillStyle = PALETTE.muted;
    context.font = '16px Trebuchet MS, sans-serif';
    context.fillText(`${LABELS[kind]} ${ship.cargo[kind]}`, 190 + col * 98, 126 + row * 18);
  });
  context.fillStyle = PALETTE.muted;
  context.font = '16px Trebuchet MS, sans-serif';
  context.fillText('HULL', 38, 170);
  context.fillStyle = 'rgba(107,185,166,0.25)';
  context.fillRect(82, 156, 304, 16);
  context.fillStyle = ship.hull > 40 ? PALETTE.good : PALETTE.danger;
  context.fillRect(82, 156, 304 * (ship.hull / HULL.max), 16);
  context.fillStyle = PALETTE.text;
  context.font = 'bold 16px Trebuchet MS, sans-serif';
  context.fillText(`${Math.round(ship.hull)}%`, 330, 170);

  const gx = 1160;
  const gy = 100;
  context.fillStyle = PALETTE.panel;
  context.beginPath();
  context.arc(gx, gy, 76, 0, 6.283);
  context.fill();
  context.strokeStyle = PALETTE.edge;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = PALETTE.muted;
  context.font = '14px Trebuchet MS, sans-serif';
  context.textAlign = 'center';
  context.fillText('WIND', gx, gy - 48);
  context.fillText('N', gx, gy - 22);
  context.save();
  context.translate(gx, gy);
  context.rotate(wind.state.angle + Math.PI / 2);
  context.fillStyle = PALETTE.good;
  context.beginPath();
  context.moveTo(0, -54);
  context.lineTo(-9, -28);
  context.lineTo(9, -28);
  context.closePath();
  context.fill();
  context.restore();
  context.save();
  context.translate(gx, gy);
  context.rotate(ship.heading + Math.PI / 2);
  context.strokeStyle = PALETTE.sail;
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, 14);
  context.lineTo(0, -34);
  context.stroke();
  context.restore();
  context.fillStyle = PALETTE.text;
  context.font = '13px Trebuchet MS, sans-serif';
  context.fillText(`${Math.round(wind.state.speed)} kn`, gx, gy + 66);

  const reload = Math.max(cannons.state.reloadLeft, cannons.state.reloadRight);
  context.fillStyle = PALETTE.panel;
  context.fillRect(490, 16, 280, 50);
  context.fillStyle = reload > 0 ? PALETTE.danger : PALETTE.good;
  context.font = 'bold 20px Trebuchet MS, sans-serif';
  context.textAlign = 'center';
  context.fillText(reload > 0 ? `RELOADING ${reload.toFixed(1)}s` : 'GUNS READY', 630, 47);
  context.textAlign = 'left';
  context.textBaseline = 'top';
  context.fillStyle = PALETTE.muted;
  context.font = '16px Trebuchet MS, sans-serif';
  context.fillText(`SAIL ${ship.sail === 1 ? 'FULL' : ship.sail === 0.55 ? 'HALF' : 'FURLED'}   ·   SPEED ${Math.round(Math.abs(ship.speed))} kn`, 24, FIELD.height - 34);
  context.textAlign = 'right';
  context.fillText('WASD sail · Space fire · Q/E trim · E dock · Tab chart', FIELD.width - 24, FIELD.height - 34);
  context.textAlign = 'left';
}
