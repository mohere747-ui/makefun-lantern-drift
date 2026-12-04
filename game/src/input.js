// Keyboard input. Held keys steer; one-shot presses are collected as edges so a press
// between two frames is never lost or doubled. Space is both the scan hold and the map's
// confirm; the game decides by screen. Anything with a browser default (scrolling,
// tabbing, quick-find) is prevented while it is used here.
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const USE = new Set(['KeyE', 'Enter', 'Space']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MAP_KEY = new Set(['Tab']);
const MUTE_KEY = new Set(['KeyM']);

export function createInput(target = window) {
  const held = new Set();
  const edges = new Set();

  function guard(event) {
    if (LEFT.has(event.code) || RIGHT.has(event.code) || UP.has(event.code) || DOWN.has(event.code) ||
      USE.has(event.code) || PAUSE.has(event.code) || MAP_KEY.has(event.code) || MUTE_KEY.has(event.code)) {
      event.preventDefault();
    }
  }

  target.addEventListener('keydown', (event) => {
    guard(event);
    if (!held.has(event.code)) edges.add(event.code);
    held.add(event.code);
  });
  target.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  target.addEventListener('blur', () => {
    held.clear();
  });

  return {
    held,
    edges,

    rotate() {
      return (RIGHT.has('x') ? 0 : 0) + (held.has('ArrowRight') || held.has('KeyD') ? 1 : 0) - (held.has('ArrowLeft') || held.has('KeyA') ? 1 : 0);
    },
    thrust() {
      return held.has('ArrowUp') || held.has('KeyW');
    },
    reverse() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    scanning() {
      return held.has('Space');
    },
    /** True while any of these keys is down: useful for the pause and mute checks. */
    any(codes) {
      for (const code of codes) if (held.has(code)) return true;
      return false;
    },
    /** The presses since the last call, as a Set of event codes. */
    takeEdges() {
      const taken = new Set(edges);
      edges.clear();
      return taken;
    },
    has(code) {
      return held.has(code);
    },
    clearEdges() {
      edges.clear();
    },
  };
}