// race.js — the race itself: grid start, 3-2-1-GO countdown, 3 laps, live
// positions, finish and results. Pure logic (no DOM), so the probe can run a
// whole race headlessly and prove it is finishable and deterministic.
import { CENTER, pointAt, angleAt, nearestSample } from './track.js';
import { CARS } from './cars.js';
import { makeCarState, stepCarPhysics } from './physics.js';
import { makeAiState, aiInput } from './ai.js';

export const TOTAL_LAPS = 3;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRace(seed = 7) {
  const rng = mulberry32(seed);
  const drivers = CARS.map((car, i) => {
    // Grid: two columns behind the start line, rivals by skill at the front,
    // player last (P6) so the race is a fight forward — screenshots show cars
    // ahead to chase. Rows are one car-length apart so cars never overlap.
    const slot = car.isPlayer ? 5 : CARS.filter((c) => !c.isPlayer && c.skill > car.skill).length;
    const row = Math.floor(slot / 2);
    const col = slot % 2;
    const back = 0.02 + row * 0.02;
    const prog = 1 - back;
    const p = pointAt(prog);
    const a = angleAt(prog);
    const lat = col === 0 ? -26 : 26;
    const x = p.x + Math.cos(a + Math.PI / 2) * lat;
    const y = p.y + Math.sin(a + Math.PI / 2) * lat;
    const s = makeCarState(car, x, y, a);
    s._progress = prog - 1; // total progress in laps, start line = 0
    s._lastIndex = Math.floor(prog * CENTER.length);
    s.lap = 1;
    s.finished = false;
    s.finishTime = null;
    s.ai = car.isPlayer ? null : makeAiState(car, i + rng() * 0.6);
    return s;
  });
  const race = {
    seed,
    drivers,
    playerState: drivers.find((d) => d.car.isPlayer),
    time: 0,
    countdown: 3.999, // 3-2-1-GO, cars locked until 0
    go: false,
    over: false,
    results: [],
    bestLap: null,
    lapStartTime: 0,
    lapTimes: [],
    message: '',
  };
  return race;
}

// Autopilot for the player (used by the probe and by ?shot staging): same
// steering brain as the rivals, but at full pace so the race is winnable.
export function probeInput(race, player) {
  const fake = { car: player.car, lane: 0, wobble: 0 };
  return aiInput(fake, player, race, 1 / 60);
}

export function stepRace(race, playerInput, dt) {
  if (race.over) return;
  race.time += dt;
  if (!race.go) {
    race.countdown -= dt;
    if (race.countdown <= 0) { race.go = true; race.time = 0; race.lapStartTime = 0; race.message = 'GO!'; }
    return;
  }
  for (const d of race.drivers) {
    if (d.finished) continue;
    const input = d.car.isPlayer ? playerInput : aiInput(d.ai, d, race, dt);
    stepCarPhysics(d, input, dt);
    // Progress: unwrap the nearest sample index across the start line.
    const n = nearestSample(d.x, d.y);
    let delta = n.index - d._lastIndex;
    if (delta < -CENTER.length / 2) delta += CENTER.length;
    if (delta > CENTER.length / 2) delta -= CENTER.length;
    d._lastIndex = n.index;
    d._progress += delta / CENTER.length;
    const lap = Math.floor(d._progress) + 1;
    if (lap > d.lap && d._progress >= 0) {
      if (d.car.isPlayer) {
        const lapTime = race.time - race.lapStartTime;
        race.lapTimes.push(lapTime);
        if (race.bestLap === null || lapTime < race.bestLap) race.bestLap = lapTime;
        race.lapStartTime = race.time;
      }
      d.lap = lap;
    }
    if (d._progress >= TOTAL_LAPS) {
      d.finished = true;
      d.finishTime = race.time - race.lapStartTime + race.lapTimes.reduce((a, b) => a + b, 0);
      d.finishTime = race.time;
      race.results.push({ name: d.car.name, color: d.car.color, time: d.finishTime, isPlayer: d.car.isPlayer });
      if (d.car.isPlayer) race.message = `FINISH — P${positionOf(race, d)}`;
    }
  }
  if (race.results.length === race.drivers.length) {
    race.over = true;
    race.message = 'RACE OVER';
  }
  // If the player finished but rivals are still out, let them finish quickly:
  // the race ends once the player is done and 3 rivals are in, or 20s later.
  if (race.playerState.finished && !race.over) {
    race._finishTimer = (race._finishTimer ?? 0) + dt;
    if (race.results.length >= 4 || race._finishTimer > 20) {
      for (const d of race.drivers) {
        if (!d.finished) { d.finished = true; d.finishTime = race.time + 0.4 * race.results.length; race.results.push({ name: d.car.name, color: d.car.color, time: d.finishTime, isPlayer: false }); }
      }
      race.over = true;
      race.message = 'RACE OVER';
    }
  }
}

export function positionOf(race, driver) {
  const sorted = [...race.drivers].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b._progress - a._progress;
  });
  return sorted.indexOf(driver) + 1;
}

export function standings(race) {
  return [...race.drivers]
    .sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b._progress - a._progress;
    })
    .map((d, i) => ({ pos: i + 1, name: d.car.name, color: d.car.color, isPlayer: d.car.isPlayer, lap: Math.min(d.lap, TOTAL_LAPS), progress: d._progress }));
}

export function formatTime(t) {
  if (t === null || t === undefined || !isFinite(t)) return '--:--.--';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function speedKmh(driver) {
  return Math.round(Math.abs(driver.speed) * 0.55);
}
