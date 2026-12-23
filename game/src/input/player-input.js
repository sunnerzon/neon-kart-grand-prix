// Keyboard driving: arrows/WASD steer, SPACE fires the item, SHIFT drifts.
'use strict';

function playerInput() {
  const left = keys.ArrowLeft || keys.KeyA, right = keys.ArrowRight || keys.KeyD;
  const up = keys.ArrowUp || keys.KeyW, down = keys.ArrowDown || keys.KeyS;
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: (up ? 1 : 0) - (down ? 1 : 0),
    drift: !!(keys.ShiftLeft || keys.ShiftRight),
  };
}
