// Kestrel Run — input. One job: keyboard and mouse state, plus the
// one-shot key presses the game loop consumes (scan, dock, pause...).
export function newInput() {
  return {
    left: false,
    right: false,
    thrust: false,
    brake: false,
    mine: false,
    mouseX: 0,
    mouseY: 0,
    clicked: null, // {x, y} in canvas pixels, consumed by the game
    wheel: 0, // accumulated zoom steps, consumed by the game
    pressed: new Set(), // one-shot keys pressed since last consume
  };
}

const KEYMAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'thrust',
  KeyW: 'thrust',
  ArrowDown: 'brake',
  KeyS: 'brake',
  Space: 'mine',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) {
      if (event.code === 'Space') event.preventDefault();
      return;
    }
    const held = KEYMAP[event.code];
    if (held) {
      input[held] = true;
      event.preventDefault();
    }
    input.pressed.add(event.code);
    if (event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => {
    const held = KEYMAP[event.code];
    if (held) input[held] = false;
  });
  window.addEventListener('blur', () => {
    input.left = input.right = input.thrust = input.brake = input.mine = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = event.clientX - rect.left;
    input.mouseY = event.clientY - rect.top;
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  });
  canvas.addEventListener('wheel', (event) => {
    input.wheel += event.deltaY > 0 ? -1 : 1;
    event.preventDefault();
  }, { passive: false });
}

// True once for each press; the game calls this every frame.
export function wasPressed(input, code) {
  if (!input.pressed.has(code)) return false;
  input.pressed.delete(code);
  return true;
}

export function clearPressed(input) {
  input.pressed.clear();
  input.clicked = null;
  input.wheel = 0;
}
