// Keyboard and mouse, read once a frame. Movement keys give a unit vector;
// the mouse gives the aim point; Space fires, E (or right-click) triggers
// overdrive, P pauses, M mutes, R restarts, Enter/Space/click confirms.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;
export const ACTION_RESTART = 8;
export const ACTION_OVERDRIVE = 16;

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, down: false, rightDown: false };
  let clicked = false;
  let actions = 0;

  function keyName(event) {
    return event.code;
  }

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(keyName(event));
    keys.add(keyName(event));
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  canvas.addEventListener('mousemove', canvasPoint);
  canvas.addEventListener('mousedown', (event) => {
    canvasPoint(event);
    if (event.button === 0) { mouse.down = true; clicked = true; }
    if (event.button === 2) mouse.rightDown = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.down = false;
    if (event.button === 2) mouse.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    mouse,
    moveVector() {
      let x = 0;
      let y = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) y -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) y += 1;
      if (x !== 0 && y !== 0) {
        const inv = 1 / Math.hypot(x, y);
        x *= inv;
        y *= inv;
      }
      return { x, y };
    },
    firing() {
      return mouse.down || keys.has('Space');
    },
    takeActions() {
      let out = actions;
      actions = 0;
      if (pressed.has('Enter') || pressed.has('Space')) out |= ACTION_CONFIRM;
      if (pressed.has('KeyP') || pressed.has('Escape')) out |= ACTION_PAUSE;
      if (pressed.has('KeyM')) out |= ACTION_MUTE;
      if (pressed.has('KeyR')) out |= ACTION_RESTART;
      if (pressed.has('KeyE') || mouse.rightDown) out |= ACTION_OVERDRIVE;
      if (clicked) out |= ACTION_CONFIRM;
      pressed.clear();
      clicked = false;
      mouse.rightDown = false;
      return out;
    },
  };
}
