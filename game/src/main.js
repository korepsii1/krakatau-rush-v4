// main.js — bootstrap and game loop: title screen, countdown, racing,
// pause, results, restart. Keyboard + mouse. ?shot=cover|start|battle|finish
// stages a frozen deterministic race moment for screenshots.
import { createRace, stepRace, probeInput } from './race.js';
import { createInput } from './input.js';
import { drawRace, recordSkids } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);

const params = new URLSearchParams(location.search);
const shot = stageShot(params.get('shot'));
const autopilot = params.get('auto') === '1';

let race = shot ? shot.race : createRace(7);
let state = shot ? shot.uiState : 'title'; // title | racing
let paused = false;
let last = performance.now();

window.__race = race; // for play-testing from the console

function startRace() {
  race = createRace(7);
  window.__race = race;
  state = 'racing';
  paused = false;
}

function playerInput() {
  if (autopilot) return probeInput(race, race.playerState);
  return { steer: input.steer, throttle: input.throttle, brake: input.brake };
}

function handleKeys() {
  if (input.keys.has('Enter') && state === 'title') { startRace(); input.keys.delete('Enter'); }
  if (input.keys.has('r') || input.keys.has('R')) {
    if (state === 'racing') { startRace(); input.keys.delete('r'); input.keys.delete('R'); }
  }
  if (input.keys.has('p') || input.keys.has('P')) {
    if (state === 'racing') paused = !paused;
    input.keys.delete('p'); input.keys.delete('P');
  }
}

function handleClick() {
  if (!input.clicked) return;
  const c = input.clicked;
  input.clicked = null;
  if (state === 'title') { startRace(); return; }
  if (race.over) { startRace(); return; }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  handleClick();
  if (state === 'racing' && !paused) {
    stepRace(race, playerInput(), dt);
    recordSkids(race);
  }
  drawRace(ctx, race, { state });
  if (paused) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 60px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P', 640, 400);
  }
  requestAnimationFrame(frame);
}

if (shot) {
  // Frozen staged frame: one render, no loop — the screenshot is deterministic.
  drawRace(ctx, race, { state: 'racing' });
  document.title = 'Krakatau Rush — ' + params.get('shot');
} else {
  drawRace(ctx, race, { state });
  requestAnimationFrame(frame);
}
