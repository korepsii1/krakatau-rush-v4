// input.js — keyboard + mouse. Arrows/WASD drive; mouse clicks the on-screen
// buttons (start, restart); R restarts, P pauses, Enter starts.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    keys,
    clicked: null, // {x, y} of the last click, consumed by main.js
    get steer() {
      const l = keys.has('ArrowLeft') || keys.has('a') || keys.has('A');
      const r = keys.has('ArrowRight') || keys.has('d') || keys.has('D');
      return (r ? 1 : 0) - (l ? 1 : 0);
    },
    get throttle() {
      return (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) ? 1 : 0;
    },
    get brake() {
      return (keys.has('ArrowDown') || keys.has('s') || keys.has('S') || keys.has(' ')) ? 1 : 0;
    },
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key));
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  });
  return input;
}
