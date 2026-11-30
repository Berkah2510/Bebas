// Keyboard and pointer input. Held keys steer; edge-triggered presses are buffered as bit flags
// and taken once by the loop. Mouse position is kept in canvas pixels and turned into a world aim
// by the main loop, so aiming works from any window size.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_DOCK = 4;
export const ACTION_FIRE = 8;
export const ACTION_CYCLE_SAIL = 16;
export const ACTION_TAB = 32;
export const ACTION_BUY = 64;
export const ACTION_SELL = 128;
export const ACTION_HIRE = 256;
export const ACTION_REPAIR = 512;

const TURN_LEFT = new Set(['KeyA', 'ArrowLeft']);
const TURN_RIGHT = new Set(['KeyD', 'ArrowRight']);
const SLOW = new Set(['KeyS', 'ArrowDown']);
const FAST = new Set(['KeyW', 'ArrowUp']);

const ACTIONS = {
  Space: ACTION_FIRE,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyF: ACTION_DOCK,
  KeyE: ACTION_DOCK,
  KeyQ: ACTION_CYCLE_SAIL,
  Tab: ACTION_TAB,
  KeyB: ACTION_BUY,
  KeyS: ACTION_SELL,
  KeyH: ACTION_HIRE,
  KeyR: ACTION_REPAIR,
};

export function createInput(target) {
  let left = false;
  let right = false;
  let slow = false;
  let fast = false;
  let actions = 0;
  let pointerX = 900;
  let pointerY = 340;
  let pointerActive = false;

  function press(code) {
    const action = ACTIONS[code];
    if (action !== undefined) actions |= action;
  }

  window.addEventListener('keydown', (event) => {
    if (TURN_LEFT.has(event.code)) left = true;
    else if (TURN_RIGHT.has(event.code)) right = true;
    else if (SLOW.has(event.code)) slow = true;
    else if (FAST.has(event.code)) fast = true;
    else press(event.code);
    if (!event.repeat) press(event.code);
    event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    if (TURN_LEFT.has(event.code)) left = false;
    else if (TURN_RIGHT.has(event.code)) right = false;
    else if (SLOW.has(event.code)) slow = false;
    else if (FAST.has(event.code)) fast = false;
  });
  window.addEventListener('blur', () => {
    left = false;
    right = false;
    slow = false;
    fast = false;
  });
  target.addEventListener('pointermove', (event) => {
    const rect = target.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) * (1280 / rect.width);
    pointerY = (event.clientY - rect.top) * (720 / rect.height);
    pointerActive = true;
  });
  target.addEventListener('pointerdown', (event) => {
    actions |= ACTION_FIRE | ACTION_CONFIRM;
    const rect = target.getBoundingClientRect();
    pointerX = (event.clientX - rect.left) * (1280 / rect.width);
    pointerY = (event.clientY - rect.top) * (720 / rect.height);
    pointerActive = true;
  });

  return {
    get turn() {
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    get throttle() {
      return (fast ? 1 : 0) - (slow ? 1 : 0);
    },
    get pointer() {
      return { x: pointerX, y: pointerY, active: pointerActive };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
