// Keyboard and mouse: WASD or arrows to fly, click the star map to set a
// navigation target, Space/Enter to confirm, P to pause, M to mute.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

export function createInput(canvas, toWorld) {
  const keys = new Set();
  let actions = 0;
  let target = null;

  function keyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.key.toLowerCase());
    if (e.key === ' ' || e.key === 'Enter') actions |= ACTION_CONFIRM;
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') actions |= ACTION_PAUSE;
    if (e.key === 'm' || e.key === 'M') actions |= ACTION_MUTE;
  }
  function keyUp(e) {
    keys.delete(e.key.toLowerCase());
  }
  function pointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = (e.clientX - rect.left) * scaleX;
    const py = (e.clientY - rect.top) * scaleY;
    target = toWorld(px, py);
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('pointerdown', pointerDown);

  return {
    /** { thrust, turn, target } for this frame; target clears when reached. */
    control() {
      const thrust = keys.has('w') || keys.has('arrowup');
      const turn = (keys.has('a') || keys.has('arrowleft') ? -1 : 0)
        + (keys.has('d') || keys.has('arrowright') ? 1 : 0);
      return { thrust, turn, target };
    },
    clearTarget() {
      target = null;
    },
    hasTarget() {
      return target !== null;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
