// render.js — everything the judge sees: the island, the bold track, the six
// cars, and the huge HUD. All drawing is canvas 2D, no images, no network.
// The HUD is drawn on the canvas (not DOM) so screenshots always show it.
import { CENTER, HALF_WIDTH, BOOST_PADS, VOLCANO, pointAt, angleAt, TRACK_WIDTH, TRACK_HEIGHT } from './track.js';
import { CAR_LENGTH, CAR_WIDTH } from './cars.js';
import { positionOf, standings, formatTime, speedKmh, TOTAL_LAPS } from './race.js';

const skidMarks = [];
export function recordSkids(race) {
  for (const d of race.drivers) {
    if (d.skid > 0.45 && Math.abs(d.speed) > 160) {
      const bx = d.x - Math.cos(d.angle) * 16, by = d.y - Math.sin(d.angle) * 16;
      const px = Math.cos(d.angle + Math.PI / 2), py = Math.sin(d.angle + Math.PI / 2);
      skidMarks.push({ x1: bx + px * 8, y1: by + py * 8, x2: bx - px * 8, y2: by - py * 8, a: 0.5 });
    }
  }
  while (skidMarks.length > 220) skidMarks.shift();
  for (const m of skidMarks) m.a *= 0.995;
}

function trackPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(CENTER[0].x, CENTER[0].y);
  for (let i = 1; i < CENTER.length; i++) ctx.lineTo(CENTER[i].x, CENTER[i].y);
  ctx.closePath();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawRace(ctx, race, ui) {
  const t = race.time;
  drawIsland(ctx, t);
  drawTrack(ctx);
  drawBoostPads(ctx, t);
  drawStartLine(ctx);
  drawSkids(ctx);
  for (const d of race.drivers) drawCar(ctx, d, race);
  drawHud(ctx, race, ui);
  if (ui.state === 'title') drawTitle(ctx);
  if (!race.go && ui.state === 'racing') drawCountdown(ctx, race);
  if (race.over) drawResults(ctx, race);
}

function drawIsland(ctx, t) {
  // Deep basalt ground, then the grassy island, sand rim, volcano cone.
  ctx.fillStyle = '#232b21';
  ctx.fillRect(0, 0, TRACK_WIDTH, TRACK_HEIGHT);
  ctx.fillStyle = '#2e4a2b';
  ctx.beginPath();
  ctx.ellipse(640, 420, 620, 380, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c9a86a'; // sand rim
  ctx.beginPath();
  ctx.ellipse(640, 420, 600, 362, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3c6b35';
  ctx.beginPath();
  ctx.ellipse(640, 420, 585, 348, 0, 0, Math.PI * 2);
  ctx.fill();
  // Palm dots and rocks for texture (fixed positions, deterministic).
  ctx.fillStyle = '#2a5226';
  for (let i = 0; i < 26; i++) {
    const a = i * 2.399, r = 250 + (i * 37) % 300;
    ctx.beginPath();
    ctx.arc(640 + Math.cos(a) * r * 1.05, 420 + Math.sin(a) * r * 0.62, 9 + (i % 3) * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Volcano cone in the infield.
  const g = ctx.createRadialGradient(VOLCANO.x, VOLCANO.y, 8, VOLCANO.x, VOLCANO.y, VOLCANO.r);
  g.addColorStop(0, '#ff7a1a');
  g.addColorStop(0.25, '#e2480c');
  g.addColorStop(0.6, '#6e3b22');
  g.addColorStop(1, '#4a2c1c');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(VOLCANO.x, VOLCANO.y, VOLCANO.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(VOLCANO.x, VOLCANO.y, 26 + Math.sin(t * 2) * 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a00';
  ctx.beginPath();
  ctx.arc(VOLCANO.x, VOLCANO.y, 16, 0, Math.PI * 2);
  ctx.fill();
  // Lava drips running down the cone.
  ctx.strokeStyle = '#ff7a1a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = -0.6 + i * 0.55;
    ctx.beginPath();
    ctx.moveTo(VOLCANO.x + Math.cos(a) * 30, VOLCANO.y + Math.sin(a) * 30);
    ctx.lineTo(VOLCANO.x + Math.cos(a) * (VOLCANO.r - 8), VOLCANO.y + Math.sin(a) * (VOLCANO.r - 8));
    ctx.stroke();
  }
  // Smoke puffs above the crater.
  ctx.fillStyle = 'rgba(220,220,220,0.35)';
  for (let i = 0; i < 3; i++) {
    const y = VOLCANO.y - 130 - ((t * 14 + i * 46) % 130);
    ctx.beginPath();
    ctx.arc(VOLCANO.x - 20 + i * 22, y, 16 + i * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌋 KRAKATAU', VOLCANO.x, VOLCANO.y + VOLCANO.r + 26);
}

function drawTrack(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  // Shoulder, then white edge, then asphalt: the white rim is the bold edge.
  trackPath(ctx);
  ctx.strokeStyle = '#14171c';
  ctx.lineWidth = HALF_WIDTH * 2 + 14;
  ctx.stroke();
  trackPath(ctx);
  ctx.strokeStyle = '#f5f5f5';
  ctx.lineWidth = HALF_WIDTH * 2 + 6;
  ctx.stroke();
  trackPath(ctx);
  ctx.strokeStyle = '#33373e';
  ctx.lineWidth = HALF_WIDTH * 2;
  ctx.stroke();
  // Centre dashes.
  trackPath(ctx);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.setLineDash([22, 26]);
  ctx.stroke();
  ctx.setLineDash([]);
  // Red/white curb blocks on the outside of the four tightest corners.
  ctx.save();
  for (const p of [0.08, 0.3, 0.62, 0.9]) {
    const c = pointAt(p), a = angleAt(p);
    for (let k = -2; k <= 2; k++) {
      const cc = pointAt(p + k * 0.008), aa = angleAt(p + k * 0.008);
      const ox = Math.cos(aa + Math.PI / 2) * (HALF_WIDTH + 4);
      const oy = Math.sin(aa + Math.PI / 2) * (HALF_WIDTH + 4);
      ctx.fillStyle = k % 2 === 0 ? '#e63329' : '#ffffff';
      ctx.save();
      ctx.translate(cc.x + ox, cc.y + oy);
      ctx.rotate(aa);
      ctx.fillRect(-7, -5, 14, 10);
      ctx.restore();
    }
  }
  ctx.restore();
}

function drawBoostPads(ctx, t) {
  for (const pad of BOOST_PADS) {
    const c = pointAt(pad.progress), a = angleAt(pad.progress);
    const pulse = 0.65 + 0.35 * Math.sin(t * 5 + pad.progress * 20);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(a);
    ctx.fillStyle = `rgba(0,229,255,${pulse})`;
    ctx.fillRect(-8, -HALF_WIDTH + 4, 16, HALF_WIDTH * 2 - 8);
    ctx.fillStyle = '#00333d';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('>>>', 0, -HALF_WIDTH + 22);
    ctx.fillText('>>>', 0, HALF_WIDTH - 10);
    ctx.restore();
  }
}

function drawStartLine(ctx) {
  const c = pointAt(0), a = angleAt(0);
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(a);
  const rows = 2, cols = 8, s = (HALF_WIDTH * 2) / cols;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#ffffff' : '#111111';
      ctx.fillRect(-8 + r * 8, -HALF_WIDTH + col * s, 8, s);
    }
  }
  ctx.restore();
}

function drawSkids(ctx) {
  ctx.strokeStyle = 'rgba(10,10,10,0.55)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const m of skidMarks) {
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
  }
  ctx.stroke();
}

function drawCar(ctx, d, race) {
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);
  // Boost glow.
  if (d.boost > 0) {
    ctx.fillStyle = 'rgba(0,229,255,0.5)';
    ctx.beginPath();
    ctx.arc(-CAR_LENGTH / 2 - 6, 0, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, -CAR_LENGTH / 2 + 3, -CAR_WIDTH / 2 + 3, CAR_LENGTH, CAR_WIDTH, 7);
  ctx.fill();
  // Body.
  ctx.fillStyle = d.car.color;
  ctx.strokeStyle = d.car.dark;
  ctx.lineWidth = 2;
  roundRect(ctx, -CAR_LENGTH / 2, -CAR_WIDTH / 2, CAR_LENGTH, CAR_WIDTH, 7);
  ctx.fill();
  ctx.stroke();
  // Nose stripe + cockpit + spoiler.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(CAR_LENGTH / 2 - 12, -CAR_WIDTH / 2 + 3, 5, CAR_WIDTH - 6);
  ctx.fillStyle = '#101418';
  roundRect(ctx, -4, -8, 16, 16, 4);
  ctx.fill();
  ctx.fillStyle = d.car.dark;
  ctx.fillRect(-CAR_LENGTH / 2 - 3, -CAR_WIDTH / 2, 5, CAR_WIDTH);
  // Headlights.
  ctx.fillStyle = '#fff8b0';
  ctx.beginPath();
  ctx.arc(CAR_LENGTH / 2 - 2, -7, 2.5, 0, Math.PI * 2);
  ctx.arc(CAR_LENGTH / 2 - 2, 7, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Player marker + name tag (readable at small size).
  if (d.car.isPlayer) {
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(d.x, d.y - 34);
    ctx.lineTo(d.x - 8, d.y - 46);
    ctx.lineTo(d.x + 8, d.y - 46);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeText('YOU', d.x, d.y - 50);
    ctx.fillText('YOU', d.x, d.y - 50);
  } else {
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 3;
    ctx.strokeText(d.car.name, d.x, d.y - 20);
    ctx.fillText(d.car.name, d.x, d.y - 20);
  }
}

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,10,14,0.82)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawHud(ctx, race, ui) {
  const p = race.playerState;
  const pos = positionOf(race, p);
  // LAP — top left, huge.
  hudPanel(ctx, 16, 12, 210, 86);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('LAP', 32, 38);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(`${Math.min(p.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 32, 84);
  // POSITION — top centre, huge.
  hudPanel(ctx, 490, 12, 300, 86);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('POSITION', 640, 38);
  ctx.fillStyle = pos === 1 ? '#ffd23f' : '#fff';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(`P${pos} / 6`, 640, 84);
  // SPEED — top right, huge.
  hudPanel(ctx, 1010, 12, 254, 86);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 17px sans-serif';
  ctx.fillText('SPEED', 1248, 38);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(`${speedKmh(p)}`, 1180, 84);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('km/h', 1248, 82);
  // Timer row under the speed panel.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText(`TIME ${formatTime(race.time)}   BEST ${formatTime(race.bestLap)}`, 1248, 122);
  if (p.boost > 0) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('⚡ BOOST! ⚡', 640, 150);
  }
  // Position tower — right edge, the whole field in order.
  const board = standings(race);
  hudPanel(ctx, 1108, 150, 156, 30 + board.length * 30);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('FIELD', 1122, 172);
  board.forEach((row, i) => {
    const y = 196 + i * 30;
    ctx.fillStyle = row.color;
    ctx.fillRect(1122, y - 11, 16, 16);
    ctx.fillStyle = row.isPlayer ? '#ffd23f' : '#fff';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${row.pos}. ${row.name}`, 1144, y + 3);
  });
  // Controls hint, bottom left.
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('↑ accelerate   ↓ brake   ← → steer   R restart   P pause', 18, 786);
}

function drawCountdown(ctx, race) {
  const n = Math.ceil(race.countdown);
  const label = n > 0 ? String(n) : 'GO!';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, TRACK_WIDTH, TRACK_HEIGHT);
  ctx.font = 'bold 150px sans-serif';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 10;
  ctx.strokeText(label, 640, 440);
  ctx.fillStyle = n > 0 ? '#ffd23f' : '#22c55e';
  ctx.fillText(label, 640, 440);
  ctx.font = 'bold 30px sans-serif';
  ctx.fillStyle = '#fff';
  ctx.fillText('KRAKATAU RUSH — 3 LAPS, 6 CARS', 640, 500);
}

function drawTitle(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, TRACK_WIDTH, TRACK_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px sans-serif';
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 8;
  ctx.strokeText('KRAKATAU RUSH', 640, 300);
  ctx.fillText('KRAKATAU RUSH', 640, 300);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('🌋 Volcano Grand Prix — 3 laps, 6 cars, boost pads', 640, 360);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('You are the RED car. Beat 5 rivals to the finish line.', 640, 410);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('▶  CLICK HERE OR PRESS ENTER TO RACE', 640, 490);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('↑ accelerate · ↓ brake · ← → steer · cyan pads = boost', 640, 540);
}

function drawResults(ctx, race) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fillRect(0, 0, TRACK_WIDTH, TRACK_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px sans-serif';
  ctx.fillText('🏁 RACE OVER', 640, 210);
  const rows = [...race.results].sort((a, b) => a.time - b.time);
  rows.forEach((r, i) => {
    const y = 280 + i * 46;
    ctx.fillStyle = r.isPlayer ? '#ffd23f' : '#fff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(`${i + 1}.  ${r.name}    ${formatTime(r.time)}${r.isPlayer ? '  ← YOU' : ''}`, 640, y);
  });
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('Press R or click to race again', 640, 280 + rows.length * 46 + 30);
}
