// shots.js — deterministic screenshot staging. Each named shot runs the real
// race simulation (autopilot driving the player) for a fixed number of steps
// and then freezes, so the screenshot is a real render of the game's own code
// at a chosen race moment. No randomness beyond the race seed.
import { createRace, stepRace, probeInput } from './race.js';

const DT = 1 / 60;

function simulate(race, seconds) {
  const steps = Math.floor(seconds / DT);
  for (let i = 0; i < steps && !race.over; i++) {
    stepRace(race, probeInput(race, race.playerState), DT);
  }
  return race;
}

// Returns { race, uiState } for the named shot, or null for normal play.
export function stageShot(name) {
  if (name === 'start') {
    const race = createRace(7);
    race.countdown = 2.6; // mid-countdown: "3" big on screen, grid lined up
    return { race, uiState: 'racing' };
  }
  if (name === 'cover') {
    const race = createRace(7);
    simulate(race, 18); // lap 2, pack still together, boost pad in play
    return { race, uiState: 'racing' };
  }
  if (name === 'battle') {
    const race = createRace(11);
    simulate(race, 10); // late lap 1, player fighting through the pack
    return { race, uiState: 'racing' };
  }
  if (name === 'finish') {
    const race = createRace(7);
    simulate(race, 240); // full race to the results table
    return { race, uiState: 'racing' };
  }
  return null;
}
