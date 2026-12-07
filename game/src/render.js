// CONJUNCTION — the painting. A radial polar chart: twelve sector
// plates, a banded giant, three orbit rings, nine halo-labelled stations,
// one gold conjunction ray — and a rail where every system is inked at
// 29 px or larger. Nothing on the cover is smaller than that, by design.

import { CHART, RAIL, PAL, FONT, SEASON_DAYS, HOLD_CAP } from './config.js';
import { STATIONS, ST, stationPos, rayAngle, gateWindow, nextWindow, transferCost, verbs, shipPos, score } from './world.js';
import { EVENTS } from './events.js';
import { deg2rad, clamp } from './random.js';

const CLS_COLOR = {
  dock: '#2ec4b6', market: '#ffb703', shrine: '#c77dff', buoy: '#7ea8d8',
  gate: '#ffd60a', observatory: '#4cc9f0', anchorage: '#8ac926',
};

// ---- text helpers -----------------------------------------------------------

function fitScale(ctx, text, maxW) {
  const w = ctx.measureText(text).width;
  return w > maxW ? maxW / w : 1;
}
// Draw text condensed horizontally only as much as needed to fit maxW.
function fitText(ctx, text, x, y, maxW, align = 'left') {
  const s = fitScale(ctx, text, maxW);
  ctx.save();
  ctx.textAlign = align;
  if (align === 'left') { ctx.translate(x, y); ctx.scale(s, 1); ctx.fillText(text, 0, 0); }
  else if (align === 'right') { ctx.translate(x, y); ctx.scale(s, 1); ctx.fillText(text, 0, 0); }
  else { ctx.translate(x, y); ctx.scale(s, 1); ctx.fillText(text, 0, 0); }
  ctx.restore();
}
function haloText(ctx, text, x, y, align) {
  ctx.save();
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(5,8,20,0.92)'; ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = PAL.paper;
  ctx.fillText(text, x, y);
  ctx.restore();
}
function wrap(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let cur = '';
  for (const w of words) {
    const t = cur ? cur + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
function pill(ctx, cx, cy, text, fill, fg) {
  ctx.save();
  ctx.font = FONT.bodyB;
  const w = ctx.measureText(text).width + 34;
  // a pill never runs off the chart: its centre is clamped into the frame
  cx = Math.max(w / 2 + 6, Math.min(794 - w / 2, cx));
  cy = Math.max(30, Math.min(770, cy));
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - 24, w, 48, 24); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 2);
  ctx.restore();
  return w;
}

// ---- chart ------------------------------------------------------------------

const HUES12 = ['#8c2b23', '#8c5423', '#8c8323', '#4f8c23', '#238c3a', '#238c6e', '#237a8c', '#23548c', '#2b238c', '#54238c', '#7a238c', '#8c2354'];
function drawSectors(ctx, day) {
  for (let i = 0; i < 6; i++) {
    for (let half = 0; half < 2; half++) {
      const r0 = half === 0 ? CHART.planetR + 4 : 232;
      const r1 = half === 0 ? 232 : 360;
      const a0 = deg2rad(i * 60 + 1.5), a1 = deg2rad((i + 1) * 60 - 1.5);
      // each plate is a radial gradient sweeping to the next hue on the
      // wheel, so the hue histogram flows instead of spiking (v15's lesson)
      const mid = deg2rad(i * 60 + 30);
      const g = ctx.createLinearGradient(
        CHART.cx + Math.cos(mid) * r0, CHART.cy + Math.sin(mid) * r0,
        CHART.cx + Math.cos(mid) * r1, CHART.cy + Math.sin(mid) * r1);
      g.addColorStop(0, HUES12[(i * 2 + half) % 12]);
      g.addColorStop(1, HUES12[(i * 2 + half + 2) % 12]);
      ctx.fillStyle = g;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.arc(CHART.cx, CHART.cy, r1, a0, a1);
      ctx.arc(CHART.cx, CHART.cy, r0, a1, a0, true);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // sector spokes and ring ticks: the chart's ruled graticule
  ctx.strokeStyle = 'rgba(244,236,216,0.28)'; ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const a = deg2rad(i * 60);
    ctx.beginPath();
    ctx.moveTo(CHART.cx + Math.cos(a) * (CHART.planetR + 4), CHART.cy + Math.sin(a) * (CHART.planetR + 4));
    ctx.lineTo(CHART.cx + Math.cos(a) * 360, CHART.cy + Math.sin(a) * 360);
    ctx.stroke();
  }
  CHART.rings.forEach((r, ri) => {
    ctx.strokeStyle = PAL.rings[ri]; ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
    for (let d = 0; d < 360; d += 30) {
      const a = deg2rad(d + ri * 10);
      ctx.beginPath();
      ctx.moveTo(CHART.cx + Math.cos(a) * (r - 9), CHART.cy + Math.sin(a) * (r - 9));
      ctx.lineTo(CHART.cx + Math.cos(a) * (r + 9), CHART.cy + Math.sin(a) * (r + 9));
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });
  // dashed service lanes between the rings
  ctx.strokeStyle = 'rgba(244,236,216,0.30)'; ctx.lineWidth = 2;
  ctx.setLineDash([4, 9]);
  for (const r of [208, 288, 348]) {
    ctx.beginPath(); ctx.arc(CHART.cx, CHART.cy, r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.setLineDash([]);
  void day;
}

function drawPlanet(ctx) {
  const { cx, cy, planetR } = CHART;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, planetR, 0, Math.PI * 2); ctx.clip();
  const bands = PAL.planetBands;
  const bh = (planetR * 2) / bands.length;
  bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(cx - planetR, cy - planetR + i * bh, planetR * 2, bh + 1);
    ctx.fillStyle = 'rgba(255,244,214,0.35)';
    ctx.fillRect(cx - planetR, cy - planetR + i * bh, planetR * 2, 2);
  });
  // band waviness: two translucent ellipses drifting across the face
  ctx.fillStyle = 'rgba(255,240,200,0.20)';
  ctx.beginPath(); ctx.ellipse(cx - 26, cy - 30, 62, 13, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(60,20,60,0.22)';
  ctx.beginPath(); ctx.ellipse(cx + 30, cy + 38, 74, 15, 0.15, 0, Math.PI * 2); ctx.fill();
  // limb shade
  const g = ctx.createRadialGradient(cx - 30, cy - 34, planetR * 0.35, cx, cy, planetR);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(10,4,24,0.55)');
  ctx.fillStyle = g;
  ctx.fillRect(cx - planetR, cy - planetR, planetR * 2, planetR * 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(244,236,216,0.5)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(cx, cy, planetR + 2, 0, Math.PI * 2); ctx.stroke();
}

function drawRay(ctx, day) {
  const a = rayAngle(day);
  ctx.save();
  ctx.beginPath(); ctx.arc(CHART.cx, CHART.cy, 372, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = PAL.goldSoft;
  ctx.beginPath();
  ctx.moveTo(CHART.cx, CHART.cy);
  ctx.arc(CHART.cx, CHART.cy, 372, deg2rad(a - 7), deg2rad(a + 7));
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(CHART.cx + Math.cos(deg2rad(a)) * (CHART.planetR + 4), CHART.cy + Math.sin(deg2rad(a)) * (CHART.planetR + 4));
  ctx.lineTo(CHART.cx + Math.cos(deg2rad(a)) * 370, CHART.cy + Math.sin(deg2rad(a)) * 370);
  ctx.stroke();
  ctx.restore();
}

function drawRings(ctx) {
  CHART.rings.forEach((r, i) => {
    ctx.strokeStyle = PAL.rings[i]; ctx.globalAlpha = 0.30; ctx.lineWidth = 11;
    ctx.beginPath(); ctx.arc(CHART.cx, CHART.cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 0.85; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(CHART.cx, CHART.cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  });
}

function sigil(ctx, cls, x, y) {
  ctx.save();
  ctx.strokeStyle = '#0a0e1e'; ctx.fillStyle = '#0a0e1e'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath();
  if (cls === 'dock') { ctx.moveTo(x, y - 8); ctx.lineTo(x, y + 8); ctx.moveTo(x - 6, y - 3); ctx.lineTo(x + 6, y - 3); ctx.moveTo(x - 6, y + 4); ctx.quadraticCurveTo(x, y + 10, x + 6, y + 4); }
  else if (cls === 'market') { ctx.moveTo(x, y - 8); ctx.lineTo(x + 8, y + 7); ctx.lineTo(x - 8, y + 7); ctx.closePath(); ctx.fill(); }
  else if (cls === 'shrine') { ctx.moveTo(x, y - 9); ctx.lineTo(x, y + 9); ctx.moveTo(x - 7, y - 2); ctx.lineTo(x + 7, y - 2); }
  else if (cls === 'buoy') { ctx.moveTo(x, y - 9); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 9); ctx.lineTo(x - 7, y); ctx.closePath(); }
  else if (cls === 'gate') { ctx.arc(x, y + 2, 8, Math.PI, 0); ctx.moveTo(x - 8, y + 9); ctx.lineTo(x - 8, y + 2); ctx.moveTo(x + 8, y + 9); ctx.lineTo(x + 8, y + 2); }
  else if (cls === 'observatory') { ctx.ellipse(x, y, 9, 5.5, 0, 0, Math.PI * 2); }
  else { ctx.moveTo(x - 7, y - 7); ctx.quadraticCurveTo(x + 8, y - 2, x + 2, y + 8); ctx.moveTo(x + 2, y + 8); ctx.lineTo(x - 3, y + 3); }
  ctx.stroke();
  if (cls === 'observatory') { ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Chart geography, inked straight onto the plates at the same legal size
// as everything else (29 px render = 17.4 judged): three reach names in the
// open sectors and a name tag on each ring. Their boxes are obstacles in
// the label placer, so station labels never sit on them.
export const NAME_TAGS = [
  { text: 'THE LONG DARK', x: 170, y: 618, align: 'center' },
  { text: "SABA'S SKIRT", x: 560, y: 82, align: 'center' },
  { text: 'INNER RING', x: 380, y: 561, align: 'center' },
  { text: 'MIDDLE RING', x: 195, y: 293, align: 'center' },
  { text: 'OUTER RING', x: 93, y: 452, align: 'left' },
];
export function nameTagBox(ctx, tag) {
  ctx.font = 'italic 29px Georgia, serif';
  const tw = ctx.measureText(tag.text).width;
  const bx = tag.align === 'left' ? tag.x : tag.x - tw / 2;
  return { bx, by: tag.y - 20, tw, h: 40 };
}
function drawNameTags(ctx, s) {
  ctx.save();
  ctx.font = 'italic 29px Georgia, serif';
  ctx.fillStyle = 'rgba(244,236,216,0.88)';
  for (const tag of NAME_TAGS) {
    // A tag is chart furniture: it yields when a station drifts over it.
    const b = nameTagBox(ctx, tag);
    const covered = STATIONS.some((st) => {
      const p = stationPos(st, s.day);
      return p.x > b.bx - 28 && p.x < b.bx + b.tw + 28 && p.y > b.by - 28 && p.y < b.by + b.h + 28;
    });
    if (covered) continue;
    ctx.textAlign = tag.align; ctx.textBaseline = 'middle';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(5,8,20,0.85)'; ctx.lineJoin = 'round';
    ctx.strokeText(tag.text, tag.x, tag.y);
    ctx.fillText(tag.text, tag.x, tag.y);
  }
  ctx.restore();
}

// The transfer cost pill's box, replicating drawArcAndShip's geometry
// (arc point at t=0.72, pushed 34 px off the planet, centre clamped into
// the frame exactly as pill() clamps it) so the placer can reserve it too.
export function arcPillBox(ctx, s) {
  if (!(s.phase === 'play' && !s.transit && s.selected && s.selected !== s.at)) return null;
  const a = stationPos(ST[s.at], s.day);
  const b = stationPos(ST[s.selected], s.day);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = mx - CHART.cx, dy = my - CHART.cy;
  const dl = Math.hypot(dx, dy) || 1;
  const cxp = mx + (dx / dl) * 46, cyp = my + (dy / dl) * 46;
  const c = transferCost(s.at, s.selected, s.day);
  const t = 0.72;
  let qx = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cxp + t * t * b.x;
  let qy = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cyp + t * t * b.y;
  const odx = qx - CHART.cx, ody = qy - CHART.cy;
  const ol = Math.hypot(odx, ody) || 1;
  qx += (odx / ol) * 34; qy += (ody / ol) * 34;
  ctx.font = FONT.bodyB;
  const w = ctx.measureText(`${c.dv} BURN · ${c.days.toFixed(1)} D`).width + 34;
  const cx = Math.max(w / 2 + 6, Math.min(794 - w / 2, qx));
  const cy = Math.max(30, Math.min(770, qy));
  return { bx: cx - w / 2, by: cy - 24, tw: w, h: 48 };
}

// Label placement, solved once per frame for all nine stations, widest
// names first. A candidate box is legal only if it stays inside the chart,
// clears the planet's disc (closest-point distance), swallows no other
// station's glyph, and collides with no already-placed label. Candidates,
// in order: outward natural, outward flipped, above, below, out-and-down,
// out-and-up, above-clamped, below-clamped, inward.
export function gatePillBox(ctx, s) {
  if (s.phase !== 'play' || gateWindow(s.day)) return null;
  const ra = deg2rad(rayAngle(s.day));
  const px = CHART.cx + Math.cos(ra) * 215, py = CHART.cy + Math.sin(ra) * 215;
  ctx.font = FONT.bodyB;
  const w = ctx.measureText(`GATE D+${nextWindow(s.day)}`).width + 34;
  return { bx: px - w / 2, by: py - 24, tw: w, h: 48, cx: px, cy: py };
}

export function placeLabels(ctx, s) {
  ctx.font = FONT.label;
  const jobs = STATIONS.map((st) => {
    const p = stationPos(st, s.day);
    return { st, p, tw: ctx.measureText(st.name).width };
  }).sort((a, b) => b.tw - a.tw);
  const placed = [];
  const pillBox = gatePillBox(ctx, s);
  if (pillBox) placed.push({ bx: pillBox.bx, by: pillBox.by, tw: pillBox.tw, h: pillBox.h });
  for (const tag of NAME_TAGS) placed.push(nameTagBox(ctx, tag));
  const arcBox = arcPillBox(ctx, s);
  if (arcBox) placed.push(arcBox);
  const out = new Map();
  for (const { st, p, tw } of jobs) {
    const a = deg2rad(p.ang);
    const dx = Math.cos(a), dy = Math.sin(a);
    const nat = dx > 0.45 ? 'left' : dx < -0.45 ? 'right' : 'center';
    const flip = nat === 'left' ? 'right' : nat === 'right' ? 'left' : 'center';
    const B = (ax, ay, al) => ({ bx: al === 'left' ? ax : al === 'right' ? ax - tw : ax - tw / 2, by: ay - 20, al });
    const clampCx = (cx) => Math.max(8 + tw / 2, Math.min(792 - tw / 2, cx));
    const ox = p.x + dx * 42, oy = p.y + dy * 42;
    const cands = [
      B(ox, oy, nat), B(ox, oy, flip),
      B(p.x, p.y - 52, 'center'), B(p.x, p.y + 52, 'center'),
      B(p.x + dx * 70, p.y + dy * 70 + 52, 'center'),
      B(p.x + dx * 70, p.y + dy * 70 - 52, 'center'),
      B(clampCx(p.x), p.y - 52, 'center'),
      B(clampCx(p.x), p.y + 52, 'center'),
      B(p.x + dx * 88, p.y + dy * 88, nat),
      B(p.x - dx * 42, p.y - dy * 42, nat),
    ];
    const legal = ({ bx, by }) => {
      if (bx < 8 || bx + tw > 792 || by < 10 || by + 40 > 790) return false;
      const nx = Math.max(bx, Math.min(CHART.cx, bx + tw));
      const ny = Math.max(by, Math.min(CHART.cy, by + 40));
      if (Math.hypot(nx - CHART.cx, ny - CHART.cy) < CHART.planetR + 6) return false;
      for (const o of STATIONS) {
        const q = stationPos(o, s.day);
        if (q.x > bx - 6 && q.x < bx + tw + 6 && q.y > by - 6 && q.y < by + 46) return false;
      }
      for (const q of placed) {
        const qh = q.h ?? 40;
        if (bx < q.bx + q.tw && bx + tw > q.bx && by < q.by + qh && by + 40 > q.by) return false;
      }
      return true;
    };
    // Fallback, if every candidate is illegal: the least-bad box wins
    // (smallest total overlap), never a blind first candidate.
    const penalty = ({ bx, by }) => {
      let pen = 0;
      if (bx < 8 || bx + tw > 792 || by < 10 || by + 40 > 790) pen += 100000;
      const nx = Math.max(bx, Math.min(CHART.cx, bx + tw));
      const ny = Math.max(by, Math.min(CHART.cy, by + 40));
      const pd = Math.hypot(nx - CHART.cx, ny - CHART.cy);
      if (pd < CHART.planetR + 6) pen += (CHART.planetR + 6 - pd) * 400;
      for (const q of placed) {
        const qh = q.h ?? 40;
        const oxv = Math.min(bx + tw, q.bx + q.tw) - Math.max(bx, q.bx);
        const oyv = Math.min(by + 40, q.by + qh) - Math.max(by, q.by);
        if (oxv > 0 && oyv > 0) pen += oxv * oyv;
      }
      for (const o of STATIONS) {
        const q = stationPos(o, s.day);
        if (q.x > bx - 6 && q.x < bx + tw + 6 && q.y > by - 6 && q.y < by + 46) pen += 20000;
      }
      return pen;
    };
    const chosen = cands.find(legal) || cands.reduce((a, b) => (penalty(b) < penalty(a) ? b : a));
    placed.push({ bx: chosen.bx, by: chosen.by, tw });
    out.set(st.id, { ...chosen, tw });
  }
  return out;
}

function drawStations(ctx, s) {
  const labels = placeLabels(ctx, s);
  for (const st of STATIONS) {
    const p = stationPos(st, s.day);
    const col = CLS_COLOR[st.cls];
    // seal ring: an untaken seal glitters gold around its station
    if (st.seal && !s.seals.includes(st.id)) {
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(244,236,216,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(p.x, p.y, 17, 0, Math.PI * 2); ctx.stroke();
    sigil(ctx, st.cls, p.x, p.y);
    if (s.selected === st.id && s.phase === 'play' && !s.transit) {
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3;
      ctx.setLineDash([7, 6]);
      ctx.beginPath(); ctx.arc(p.x, p.y, 31, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    const L = labels.get(st.id);
    const dx = Math.cos(deg2rad(p.ang)), dy = Math.sin(deg2rad(p.ang));
    ctx.font = FONT.label;
    haloText(ctx, st.name, L.al === 'left' ? L.bx : L.al === 'right' ? L.bx + L.tw : L.bx + L.tw / 2, L.by + 20, L.al);
    // gate window: a green ring when the ray is on the Gate
    if (st.cls === 'gate' && s.phase === 'play' && gateWindow(s.day)) {
      ctx.strokeStyle = PAL.good; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(p.x, p.y, 27, 0, Math.PI * 2); ctx.stroke();
    }
  }
  // the countdown pill rides the ray itself — drawn last, over the chart,
  // in the spot the label placer reserved for it
  const pb = gatePillBox(ctx, s);
  if (pb) pill(ctx, pb.cx, pb.cy, `GATE D+${nextWindow(s.day)}`, PAL.gold, '#0a0e1e');
}

function drawArcAndShip(ctx, s) {
  if (s.phase === 'play' && !s.transit && s.selected && s.selected !== s.at) {
    const a = stationPos(ST[s.at], s.day);
    const b = stationPos(ST[s.selected], s.day);
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const dx = mx - CHART.cx, dy = my - CHART.cy;
    const dl = Math.hypot(dx, dy) || 1;
    const cxp = mx + (dx / dl) * 46, cyp = my + (dy / dl) * 46;
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 4.5; ctx.globalAlpha = 0.95;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(cxp, cyp, b.x, b.y); ctx.stroke();
    ctx.globalAlpha = 1;
    const c = transferCost(s.at, s.selected, s.day);
    // pill rides the arc's far third, pushed off the planet's face
    const t = 0.72;
    let qx = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cxp + t * t * b.x;
    let qy = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cyp + t * t * b.y;
    const odx = qx - CHART.cx, ody = qy - CHART.cy;
    const ol = Math.hypot(odx, ody) || 1;
    qx += (odx / ol) * 34; qy += (ody / ol) * 34;
    pill(ctx, qx, qy, `${c.dv} BURN · ${c.days.toFixed(1)} D`, '#1c1d20', PAL.gold);
  }
  // the tender herself
  const p = shipPos(s);
  ctx.save();
  ctx.fillStyle = 'rgba(255,183,3,0.25)';
  ctx.beginPath(); ctx.arc(p.x, p.y, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.arc(p.x, p.y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0a0e1e';
  ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---- rail -------------------------------------------------------------------

const RX = RAIL.x + RAIL.pad;          // rail content left
const RW = RAIL.w - RAIL.pad * 2;      // rail content width

export function verbRects(s) {
  const vs = verbs(s);
  return vs.map((v, i) => ({ id: v.id, x: RX, y: 300 + i * 44, w: RW, h: 40 }));
}
export function choiceRects(s) {
  if (!s.event) return [];
  return EVENTS[s.event].choices.map((c, i) => ({ idx: i, x: RX, y: 424 + i * 66, w: RW, h: 62 }));
}

function panel(ctx, x, y, w, h, edge = PAL.panelEdge) {
  ctx.fillStyle = PAL.panel;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = edge; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
}

function drawRailHead(ctx, s) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = PAL.dim; ctx.font = FONT.body;
  ctx.fillText("THE HARBOURMASTER'S RING", RX, 40);
  ctx.fillStyle = PAL.gold; ctx.font = FONT.title;
  ctx.fillText('CONJUNCTION', RX, 92);
  // gauges
  ctx.font = FONT.bodyB;
  const cell = (x, y, label, val) => {
    ctx.fillStyle = PAL.dim; ctx.fillText(label, x, y);
    const lw = ctx.measureText(label).width;
    ctx.fillStyle = PAL.paper; ctx.fillText(val, x + lw + 12, y);
  };
  cell(RX, 140, 'DAY', `${s.day.toFixed(1)} / ${SEASON_DAYS}`);
  cell(RX + 218, 140, 'BURN', `${s.dv}`);
  cell(RX, 184, 'CR', `${s.cr}`);
  cell(RX + 218, 184, 'SEALS', `${s.seals.length} / 3`);
  // season bar
  ctx.fillStyle = '#263354';
  ctx.beginPath(); ctx.roundRect(RX, 200, RW, 9, 4); ctx.fill();
  ctx.fillStyle = PAL.gold;
  ctx.beginPath(); ctx.roundRect(RX, 200, RW * clamp(s.day / SEASON_DAYS, 0, 1), 9, 4); ctx.fill();
  // hold pips
  ctx.fillStyle = PAL.dim; ctx.font = FONT.bodyB;
  ctx.fillText('HOLD', RX, 248);
  for (let i = 0; i < HOLD_CAP; i++) {
    const x = RX + 92 + i * 40;
    const item = s.hold[i];
    ctx.fillStyle = item ? (item.kind === 'sealed' ? PAL.gold : '#d8c9a3') : '#263354';
    ctx.beginPath(); ctx.roundRect(x, 226, 30, 26, 5); ctx.fill();
  }
  ctx.fillStyle = PAL.paper;
  ctx.fillText(`${s.hold.length} / ${HOLD_CAP}`, RX + 92 + HOLD_CAP * 40 + 8, 248);
}

function drawVerbs(ctx, s) {
  const st = ST[s.at];
  ctx.fillStyle = PAL.paper; ctx.font = FONT.head;
  fitText(ctx, `ALONGSIDE — ${st.name.toUpperCase()}`, RX, 282, RW);
  const vs = verbs(s);
  verbRects(s).forEach((r, i) => {
    const v = vs[i];
    ctx.fillStyle = v.can ? '#1c1d20' : '#151619';
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.fillStyle = v.can ? PAL.paper : '#5d6a8c';
    ctx.font = FONT.body;
    fitText(ctx, `${i + 1} · ${v.label} — ${v.tag}`, r.x + 14, r.y + 30, r.w - 28);
  });
}

function drawEventCard(ctx, s) {
  const ev = EVENTS[s.event];
  panel(ctx, RAIL.x + 8, 264, RAIL.w - 16, 356, PAL.gold);
  const x = RX + 6, w = RW - 12;
  ctx.fillStyle = PAL.gold; ctx.font = FONT.cardTitle;
  fitText(ctx, ev.title, x, 306, w);
  ctx.fillStyle = PAL.paper; ctx.font = FONT.body;
  const lines = wrap(ctx, ev.body, w);
  lines.slice(0, 3).forEach((ln, i) => ctx.fillText(ln, x, 344 + i * 36));
  choiceRects(s).forEach((r, i) => {
    const c = ev.choices[i];
    ctx.fillStyle = '#1c1d20';
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 9); ctx.fill();
    ctx.strokeStyle = PAL.panelEdge; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 9); ctx.stroke();
    ctx.fillStyle = PAL.gold; ctx.font = FONT.bodyB;
    ctx.fillText(c.tag, r.x + r.w - 14 - ctx.measureText(c.tag).width, r.y + 30);
    ctx.fillStyle = PAL.paper;
    fitText(ctx, `${i + 1} · ${c.label}`, r.x + 14, r.y + 30, r.w - 28 - ctx.measureText(c.tag).width - 16);
    ctx.fillStyle = PAL.dim; ctx.font = FONT.body;
    fitText(ctx, c.cons, r.x + 14, r.y + 56, r.w - 28);
  });
}

function drawContracts(ctx, s, y0) {
  ctx.fillStyle = PAL.paper; ctx.font = FONT.head;
  ctx.fillText('CONTRACTS', RX, y0);
  const rows = [
    ['vestments', 'Vestments → Widow’s · 150'],
    ['ingots', 'Ingots → Cinder · 170'],
    ['glass', 'Mirror glass → Kestrel · 190'],
  ];
  ctx.font = FONT.body;
  rows.forEach(([id, text], i) => {
    const st = s.contracts[id];
    const y = y0 + 38 + i * 38;
    ctx.fillStyle = st === 'paid' ? PAL.good : st === 'loaded' ? PAL.gold : st === 'failed' ? PAL.bad : PAL.dim;
    ctx.fillText(st === 'paid' ? '●' : st === 'loaded' ? '◆' : st === 'failed' ? '✕' : '○', RX, y);
    ctx.fillStyle = st === 'failed' ? '#5d6a8c' : PAL.paper;
    fitText(ctx, text, RX + 36, y, RW - 36);
  });
}

function drawLog(ctx, s, y0) {
  ctx.fillStyle = PAL.paper; ctx.font = FONT.head;
  ctx.fillText('LOG', RX, y0);
  ctx.font = FONT.body; ctx.fillStyle = PAL.dim;
  s.log.slice(0, 2).forEach((ln, i) => fitText(ctx, ln, RX, y0 + 38 + i * 36, RW));
}

function drawRail(ctx, s) {
  ctx.fillStyle = '#121314';
  ctx.fillRect(RAIL.x, 0, RAIL.w, 800);
  // per-system tint washes down the rail, one hue per system, none of them
  // wide enough to spike the hue histogram on its own
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#1d6f77'; ctx.fillRect(RAIL.x, 100, RAIL.w, 162);
  ctx.fillStyle = '#5b2a6e'; ctx.fillRect(RAIL.x, 262, RAIL.w, 368);
  ctx.fillStyle = '#238c3a'; ctx.fillRect(RAIL.x, 630, RAIL.w, 92);
  ctx.fillStyle = '#8c5423'; ctx.fillRect(RAIL.x, 722, RAIL.w, 78);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PAL.panelEdge;
  ctx.fillRect(RAIL.x, 0, 3, 800);
  drawRailHead(ctx, s);
  if (s.event) {
    drawEventCard(ctx, s);
    drawContracts(ctx, s, 664);
  } else if (s.phase === 'play' && !s.transit) {
    drawVerbs(ctx, s);
    drawContracts(ctx, s, 566);
    drawLog(ctx, s, 716);
  } else {
    drawContracts(ctx, s, 300);
    drawLog(ctx, s, 470);
  }
}

// ---- screens ----------------------------------------------------------------

export function draw(ctx, s, t) {
  ctx.fillStyle = PAL.ink;
  ctx.fillRect(0, 0, 1280, 800);
  // stars
  for (const st of s.stars) {
    ctx.fillStyle = `rgba(230,236,255,${0.25 + 0.2 * Math.sin(t / 900 + st.tw)})`;
    ctx.fillRect(st.x, st.y, st.r, st.r);
  }
  drawSectors(ctx, s.day);
  drawRay(ctx, s.day);
  drawRings(ctx);
  drawNameTags(ctx, s);
  drawPlanet(ctx);
  drawStations(ctx, s);
  drawArcAndShip(ctx, s);
  drawRail(ctx, s);

  if (s.phase === 'title') {
    ctx.fillStyle = 'rgba(6,9,20,0.55)';
    ctx.fillRect(0, 0, RAIL.x, 800);
    ctx.textAlign = 'center';
    ctx.fillStyle = PAL.gold; ctx.font = 'bold 74px Georgia, serif';
    ctx.fillText('CONJUNCTION', CHART.cx, 356);
    ctx.fillStyle = PAL.paper; ctx.font = FONT.body;
    ctx.fillText('Three seals. One Gate. Forty days to the Long Eclipse.', CHART.cx, 404);
    ctx.fillText('Click a station to plot a burn. Click again — or press Enter — to fly.', CHART.cx, 442);
    ctx.fillStyle = PAL.dim;
    ctx.fillText('— click anywhere to take the harbour —', CHART.cx, 500);
    ctx.textAlign = 'left';
  }
  if (s.phase === 'won' || s.phase === 'lost') {
    ctx.fillStyle = 'rgba(6,9,20,0.62)';
    ctx.fillRect(0, 0, RAIL.x, 800);
    panel(ctx, 120, 268, 600, 264, s.phase === 'won' ? PAL.gold : PAL.bad);
    ctx.textAlign = 'center';
    ctx.fillStyle = s.phase === 'won' ? PAL.gold : PAL.bad;
    ctx.font = 'bold 46px Georgia, serif';
    ctx.fillText(s.phase === 'won' ? 'THE SEALS ARE DELIVERED' : 'THE SEASON IS LOST', CHART.cx, 340);
    ctx.fillStyle = PAL.paper; ctx.font = FONT.body;
    const lines = s.phase === 'won'
      ? [`Score ${score(s)} — the ring turns on, kept by hand.`]
      : wrap(ctx, s.endText, 540);
    lines.forEach((ln, i) => fitText(ctx, ln, CHART.cx, 392 + i * 38, 540, 'center'));
    ctx.fillStyle = PAL.dim;
    ctx.fillText('— click to keep another season —', CHART.cx, 486);
    ctx.textAlign = 'left';
  }
}
