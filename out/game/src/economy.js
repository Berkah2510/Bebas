// Port commerce: trade in four goods at each port's own prices, hire crew, repair the hull and
// collect wages. Prices never change, so a route can be learned and planned.
import { CARGO, HULL, PALETTE } from './config.js';

const GOODS = {
  rum: { label: 'Rum', color: '#c98a4b' },
  spice: { label: 'Spice', color: '#e0a34f' },
  timber: { label: 'Timber', color: '#9b6f45' },
  sugar: { label: 'Sugar', color: '#f0e3c2' },
};

export const ACTION_BUY = 1;
export const ACTION_SELL = 2;
export const ACTION_HIRE = 4;
export const ACTION_REPAIR = 8;

function held(ship) {
  let count = 0;
  for (const kind of CARGO) count += ship.cargo[kind];
  return count;
}

export function createEconomy(world) {
  const state = { selected: 0, last: '', timer: 0 };

  function price(port, kind) {
    return port.prices[kind];
  }

  function apply(ship, port, action) {
    const kind = CARGO[state.selected];
    const p = price(port, kind);
    let message = '';
    if (action & ACTION_BUY) {
      if (ship.gold < p) message = 'Not enough gold';
      else if (held(ship) >= HULL.capacity) message = 'Hold is full';
      else {
        ship.gold -= p;
        ship.cargo[kind] += 1;
        ship.morale = Math.min(100, ship.morale + HULL.moraleGainTrade * 0.12);
        message = `Bought ${GOODS[kind].label} for ${p}g`;
      }
    } else if (action & ACTION_SELL) {
      if (ship.cargo[kind] <= 0) message = `No ${GOODS[kind].label} to sell`;
      else {
        ship.cargo[kind] -= 1;
        ship.gold += p;
        ship.morale = Math.min(100, ship.morale + HULL.moraleGainTrade * 0.12);
        message = `Sold ${GOODS[kind].label} for ${p}g`;
      }
    } else if (action & ACTION_HIRE) {
      if (ship.crew >= HULL.maxCrew) message = 'Crew is full';
      else if (ship.gold < HULL.hireCost) message = 'Not enough gold';
      else {
        ship.gold -= HULL.hireCost;
        ship.crew += 1;
        ship.morale = Math.min(100, ship.morale + 3);
        message = 'A sailor signed on';
      }
    } else if (action & ACTION_REPAIR) {
      if (ship.hull >= HULL.max) message = 'Hull sound';
      else if (ship.gold < HULL.repairCost) message = 'Not enough gold';
      else {
        ship.gold -= HULL.repairCost;
        ship.hull = Math.min(HULL.max, ship.hull + HULL.repairAmount);
        message = 'Hull patched';
      }
    }
    state.last = message;
    state.timer = 2.2;
  }

  function step(dt) {
    state.timer = Math.max(0, state.timer - dt);
  }

  function drawPortPanel(context, ship, port, wide) {
    const x = wide ? 46 : 250;
    const y = wide ? 96 : 130;
    const w = wide ? 1188 : 780;
    const h = 566;
    context.fillStyle = PALETTE.panelDeep;
    context.fillRect(x, y, w, h);
    context.strokeStyle = PALETTE.edge;
    context.lineWidth = 2;
    context.strokeRect(x + 2, y + 2, w - 4, h - 4);
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
    context.fillStyle = PALETTE.text;
    context.font = 'bold 42px Trebuchet MS, sans-serif';
    context.fillText(port.name, x + 34, y + 62);
    context.fillStyle = PALETTE.muted;
    context.font = '19px Trebuchet MS, sans-serif';
    context.fillText('HARBour MARKET', x + 34, y + 92);
    context.textAlign = 'right';
    context.fillStyle = PALETTE.gold;
    context.font = 'bold 32px Trebuchet MS, sans-serif';
    context.fillText(`${ship.gold} gold`, x + w - 34, y + 66);
    context.textAlign = 'left';

    const col = (wide ? 280 : 190);
    const tableX = x + 34;
    const tableY = y + 132;
    context.fillStyle = PALETTE.muted;
    context.font = '17px Trebuchet MS, sans-serif';
    context.fillText('CARGO', tableX, tableY);
    context.fillText('HELD', tableX + col, tableY);
    context.fillText('PRICE', tableX + col * 2, tableY);
    context.strokeStyle = 'rgba(107,185,166,0.45)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(tableX, tableY + 10);
    context.lineTo(tableX + col * 3 + 30, tableY + 10);
    context.stroke();
    for (let i = 0; i < CARGO.length; i += 1) {
      const kind = CARGO[i];
      const rowY = tableY + 48 + i * 44;
      if (i === state.selected) {
        context.fillStyle = 'rgba(107,185,166,0.17)';
        context.fillRect(tableX - 8, rowY - 29, col * 3 + 50, 40);
      }
      context.fillStyle = GOODS[kind].color;
      context.beginPath();
      context.arc(tableX + 10, rowY - 11, 8, 0, 6.283);
      context.fill();
      context.fillStyle = PALETTE.text;
      context.font = '24px Trebuchet MS, sans-serif';
      context.fillText(GOODS[kind].label, tableX + 28, rowY);
      context.fillText(String(ship.cargo[kind]), tableX + col, rowY);
      context.fillStyle = PALETTE.gold;
      context.fillText(`${price(port, kind)}g`, tableX + col * 2, rowY);
    }

    const sideX = x + (wide ? 810 : 540);
    context.fillStyle = PALETTE.text;
    context.font = 'bold 25px Trebuchet MS, sans-serif';
    context.fillText('THE CREW', sideX, tableY + 4);
    context.fillStyle = PALETTE.muted;
    context.font = '20px Trebuchet MS, sans-serif';
    context.fillText(`${ship.crew} hands aboard`, sideX, tableY + 38);
    context.fillText(`Morale  ${Math.round(ship.morale)}%`, sideX, tableY + 70);
    context.fillText(`Wages  ${ship.crew * HULL.wagesPerCrew}g / watch`, sideX, tableY + 102);
    context.fillStyle = PALETTE.text;
    context.font = 'bold 22px Trebuchet MS, sans-serif';
    context.fillText('HULL', sideX, tableY + 146);
    context.fillStyle = 'rgba(107,185,166,0.24)';
    context.fillRect(sideX, tableY + 158, 230, 20);
    context.fillStyle = ship.hull > 40 ? PALETTE.good : PALETTE.danger;
    context.fillRect(sideX, tableY + 158, 230 * (ship.hull / HULL.max), 20);
    context.fillStyle = PALETTE.text;
    context.font = '18px Trebuchet MS, sans-serif';
    context.fillText(`${Math.round(ship.hull)} / ${HULL.max}`, sideX + 240, tableY + 175);
    if (wide) {
      context.fillStyle = PALETTE.muted;
      context.font = '17px Trebuchet MS, sans-serif';
      const names = ['Mara Vell', 'Old Tallow', 'Fen', 'Bramble', 'Sable', 'Quill'];
      context.fillText('Ship\'s company: ' + names.slice(0, Math.min(6, ship.crew)).join(', '), sideX, tableY + 214);
      context.fillText('Trade low, sell high. Loot raiders for extra coin.', sideX, tableY + 244);
    }

    const bottom = y + h - 58;
    context.fillStyle = state.timer > 0 ? PALETTE.gold : PALETTE.muted;
    context.font = '19px Trebuchet MS, sans-serif';
    context.fillText(state.timer > 0 ? state.last : 'Select cargo: 1-4', x + 34, bottom);
    context.textAlign = 'right';
    context.fillStyle = PALETTE.text;
    context.font = '18px Trebuchet MS, sans-serif';
    context.fillText('B buy  ·  S sell  ·  H hire  ·  R repair  ·  E leave', x + w - 34, bottom);
    context.textAlign = 'left';
  }

  return { state, apply, step, drawPortPanel };
}
