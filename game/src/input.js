// Keyboard and mouse. Held keys walk and jump; 1 to 7 pick a hotbar slot; the pointer aims at a cell,
// left click uses the slot and right click pours water. One-shot presses (start, restart, pause,
// mute) are queued as bit flags and taken once by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, view) {
  const held = new Set();
  const pointer = { x: view.width / 2, y: view.height / 2, inside: false };
  const clicks = [];
  let actions = 0;
  let slot = -1;

  const toView = (event) => {
    const box = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - box.left) / box.width) * view.width;
    pointer.y = ((event.clientY - box.top) / box.height) * view.height;
    pointer.inside = pointer.x >= 0 && pointer.y >= 0 && pointer.x <= view.width && pointer.y <= view.height;
  };

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter', 'NumpadEnter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyR'].includes(event.code) && !event.repeat) actions |= ACTION_RESTART;
    if (['KeyM'].includes(event.code) && !event.repeat) actions |= ACTION_MUTE;
    if (/^Digit[1-7]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', toView);
  canvas.addEventListener('pointerleave', () => {
    pointer.inside = false;
  });
  canvas.addEventListener('pointerdown', (event) => {
    toView(event);
    if (event.button === 0) actions |= ACTION_CONFIRM;
    if (event.button === 0 || event.button === 2) clicks.push({ button: event.button === 2 ? 2 : 1, x: pointer.x, y: pointer.y });
  });

  return {
    pointer,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump() {
      return held.has('KeyW') || held.has('ArrowUp') || held.has('Space');
    },
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeClicks() {
      const taken = clicks.slice();
      clicks.length = 0;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
