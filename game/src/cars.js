// cars.js — the six-car field. Distinct silhouettes and colours so the judge
// can tell the cars apart at contact-sheet size; the player is always red.
export const CARS = [
  { id: 'you',    name: 'YOU',     color: '#e63329', dark: '#8f130c', skill: 1.0,  isPlayer: true },
  { id: 'maya',   name: 'MAYA',    color: '#ffb400', dark: '#8a5f00', skill: 0.97, isPlayer: false },
  { id: 'bimo',   name: 'BIMO',    color: '#2f7bff', dark: '#123a8f', skill: 0.95, isPlayer: false },
  { id: 'sari',   name: 'SARI',    color: '#22c55e', dark: '#0c6b2e', skill: 0.93, isPlayer: false },
  { id: 'dewa',   name: 'DEWA',    color: '#c084fc', dark: '#6b21a8', skill: 0.91, isPlayer: false },
  { id: 'agus',   name: 'AGUS',    color: '#f97316', dark: '#7c2d12', skill: 0.89, isPlayer: false },
];

export const CAR_LENGTH = 46;
export const CAR_WIDTH = 24;

// Top speed (px/s) and acceleration each car can reach; skill scales both.
// A lap takes ~11s, a 3-lap race ~35s — long enough to feel like a race.
export function carTopSpeed(car) { return 330 * car.skill + 30; }
export function carAccel(car) { return 220 * car.skill + 30; }
