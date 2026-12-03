// physics.js — one car's movement: accelerate, brake, steer, skid, boost.
// No drift model (v3's drift physics scored worst); steering is simple, grippy
// and predictable, so the car goes where the player points it.
import { HALF_WIDTH, nearestSample, onBoostPad } from './track.js';
import { carTopSpeed, carAccel } from './cars.js';

export function makeCarState(car, x, y, angle) {
  return {
    car, x, y, angle, speed: 0,
    boost: 0,            // seconds of boost left
    offTrack: false,
    skid: 0,             // 0..1, how hard the car is sliding sideways (for skid marks)
    boostFlash: 0,       // visual timer after hitting a pad
  };
}

// input: { steer: -1..1, throttle: 0..1, brake: 0..1 }
export function stepCarPhysics(s, input, dt) {
  const top = carTopSpeed(s.car);
  if (input.throttle > 0) s.speed += carAccel(s.car) * input.throttle * dt;
  if (input.brake > 0) s.speed -= 520 * input.brake * dt;
  if (input.throttle <= 0 && input.brake <= 0) s.speed -= 60 * dt; // coast drag
  if (s.speed < 0) s.speed = Math.max(s.speed, -90); // short reverse only
  // Off-track (grass/lava rock) drags hard — corners reward braking early.
  const n = nearestSample(s.x, s.y);
  s.offTrack = n.dist > HALF_WIDTH - 2;
  if (s.offTrack) s.speed -= 260 * dt;
  // Boost pad: one hit per pass, big kick.
  if (s.boost <= 0 && onBoostPad(s.x, s.y)) { s.boost = 1.1; s.boostFlash = 1.2; }
  if (s.boost > 0) {
    s.boost -= dt;
    s.speed += 260 * dt;
  }
  const cap = s.boost > 0 ? top * 1.45 : top;
  if (s.speed > cap) s.speed = cap;
  if (s.speed < -90) s.speed = -90;
  // Steering: sharper at low speed, gentle at full speed; skid grows with it.
  const steerAuthority = 2.6 * Math.min(1, Math.abs(s.speed) / 140 + 0.25);
  const dir = s.speed >= 0 ? 1 : -1;
  s.angle += input.steer * steerAuthority * dir * dt * Math.min(1, Math.abs(s.speed) / 60 + 0.15);
  s.skid = Math.min(1, Math.abs(input.steer) * Math.min(1, Math.abs(s.speed) / 300));
  s.x += Math.cos(s.angle) * s.speed * dt;
  s.y += Math.sin(s.angle) * s.speed * dt;
  if (s.boostFlash > 0) s.boostFlash -= dt;
  // Soft island bounds: never leave the canvas.
  s.x = Math.max(24, Math.min(1256, s.x));
  s.y = Math.max(24, Math.min(776, s.y));
}
