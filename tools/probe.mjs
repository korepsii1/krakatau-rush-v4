// probe.mjs — headless race probe: autopilot drives the player through a full
// 3-lap race against 5 AI rivals. Checks: race finishes, player finishes,
// no NaN, deterministic across two runs. Usage: node tools/probe.mjs [seed]
import { createRace, stepRace, probeInput, positionOf } from '../game/src/race.js';

const seed = parseInt(process.argv[2] || '7', 10);
const DT = 1 / 60;

function runOnce() {
  const race = createRace(seed);
  let steps = 0;
  let nan = false;
  while (!race.over && steps < 60 * 300) {
    stepRace(race, probeInput(race, race.playerState), DT);
    steps++;
    for (const d of race.drivers) {
      if (!isFinite(d.x) || !isFinite(d.y) || !isFinite(d.speed) || !isFinite(d._progress)) nan = true;
    }
    if (nan) break;
  }
  return {
    steps, over: race.over, nan,
    finished: race.results.length,
    playerPos: race.playerState.finished ? positionOf(race, race.playerState) : null,
    playerTime: race.playerState.finishTime,
    playerLap: race.playerState.lap,
    results: race.results.map((r) => `${r.name}=${r.time.toFixed(2)}`).join(' '),
    bestLap: race.bestLap,
  };
}

const a = runOnce();
const b = runOnce();
const identical = JSON.stringify(a) === JSON.stringify(b);
console.log(`run1: steps=${a.steps} over=${a.over} finished=${a.finished}/6 nan=${a.nan} player=P${a.playerPos} time=${a.playerTime?.toFixed(2)}s laps=${a.playerLap} bestLap=${a.bestLap?.toFixed(2)}s`);
console.log(`results: ${a.results}`);
console.log(`determinism: ${identical ? 'IDENTICAL' : 'MISMATCH'}`);
const ok = a.over && a.finished === 6 && !a.nan && a.playerPos !== null && identical;
console.log(ok ? 'PROBE: PASS — full race finishable and deterministic' : 'PROBE: FAIL');
process.exit(ok ? 0 : 1);
