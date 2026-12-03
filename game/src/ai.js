// ai.js — rival drivers: follow the centreline with their own racing line,
// brake for tight corners, and rubber-band so the field stays close all race
// (criterion 2: a field that stays close for a whole race).
import { pointAt, angleAt, lateralOffset } from './track.js';
import { carTopSpeed } from './cars.js';

export function makeAiState(car, seedOffset) {
  return {
    car,
    lane: (seedOffset - 2.5) * 26, // preferred lateral offset, px
    wobble: seedOffset * 0.7,
    targetSpeed: 0,
  };
}

// Steer toward a point ahead on the racing line; brake when the corner ahead is tight.
export function aiInput(ai, s, race, dt) {
  const prog = raceProgressOf(s);
  const ahead = 0.022 + Math.min(0.02, Math.abs(s.speed) / 24000);
  const target = pointAt(prog + ahead);
  const lat = lateralOffset(s.x, s.y).lateral;
  // Aim slightly toward our preferred lane, which drifts slowly side to side
  // so rivals spread across the track instead of stacking on one line.
  const laneNow = ai.lane + Math.sin(race.time * 0.45 + ai.wobble * 9) * 20;
  const aimX = target.x + Math.cos(angleAt(prog) + Math.PI / 2) * (laneNow - lat * 0.4);
  const aimY = target.y + Math.sin(angleAt(prog) + Math.PI / 2) * (laneNow - lat * 0.4);
  const want = Math.atan2(aimY - s.y, aimX - s.x);
  let diff = want - s.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 2.2));
  // Corner ahead: compare heading now vs a little further on; brake if it turns hard.
  const turn = Math.abs(angleDiff(angleAt(prog), angleAt(prog + 0.03)));
  let targetSpeed = carTopSpeed(s.car) * (turn > 0.55 ? 0.55 : turn > 0.3 ? 0.78 : 1.0);
  // Rubber-band: leaders ease off, backmarkers push — the pack never spreads out.
  const playerProg = raceProgressOf(race.playerState);
  const gap = raceProgressOf(s) - playerProg; // in laps (can be negative)
  if (gap > 0.06) targetSpeed *= 0.9;
  if (gap < -0.06) targetSpeed *= 1.08;
  if (s.offTrack) targetSpeed *= 0.6;
  const throttle = s.speed < targetSpeed ? 1 : 0;
  const brake = s.speed > targetSpeed + 40 ? 1 : 0;
  return { steer, throttle, brake };
}

export function raceProgressOf(s) {
  return s._progress ?? 0;
}

function angleDiff(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return d;
}
