// CONJUNCTION — the world: nine stations on three rings around Saba, the
// harbour tender Ledger, three Concord Seals, three cargo contracts, two
// priced decisions, and a gold conjunction ray that sweeps the chart and
// opens the Gate's window. All state lives here; render.js only draws it.

import { CHART, SEASON_DAYS, RAY0, RAY_SPEED, WINDOW_HALF, HOLD_CAP, TUG_FEE } from './config.js';
import { mulberry32, angDiff, clamp } from './random.js';
import { EVENTS } from './events.js';

// ring: 0 inner (fast) · 1 middle · 2 outer (slow). angle = base + day*speed.
export const STATIONS = [
  { id: 'cinder', name: 'Cinder Dock', ring: 0, base: 205, cls: 'dock', price: 11 },
  { id: 'chapel', name: 'Chapel of Hours', ring: 0, base: 320, cls: 'shrine', price: 10, seal: true },
  { id: 'salt', name: 'Salt Exchange', ring: 0, base: 95, cls: 'market', price: 8 },
  { id: 'vesper', name: 'Vesper Foundry', ring: 1, base: 150, cls: 'dock', price: 12, seal: true },
  { id: 'kestrel', name: 'Kestrel Market', ring: 1, base: 262, cls: 'market', price: 15 },
  { id: 'drifter', name: 'Drifter Buoy', ring: 1, base: 30, cls: 'buoy', price: 9 },
  { id: 'gate', name: 'Gate of Saba', ring: 2, base: 78, cls: 'gate', price: 13 },
  { id: 'mirror', name: 'Longmirror', ring: 2, base: 195, cls: 'observatory', price: 14, seal: true },
  { id: 'widow', name: "Widow's Anchorage", ring: 2, base: 20, cls: 'anchorage', price: 9 },
];
export const RING_SPEED = [9, 5.5, 3];
export const ST = Object.fromEntries(STATIONS.map((s) => [s.id, s]));

export const CONTRACTS = [
  { id: 'vestments', name: 'Vestments', from: 'chapel', to: 'widow', n: 2, pay: 150, by: 30 },
  { id: 'ingots', name: 'Foundry ingots', from: 'vesper', to: 'cinder', n: 2, pay: 170, by: 34 },
  { id: 'glass', name: 'Mirror glass', from: 'mirror', to: 'kestrel', n: 2, pay: 190, by: 36 },
];

export function stationAngle(st, day) { return (st.base + day * RING_SPEED[st.ring]) % 360; }
export function stationPos(st, day) {
  const a = (stationAngle(st, day) * Math.PI) / 180;
  const r = CHART.rings[st.ring];
  return { x: CHART.cx + r * Math.cos(a), y: CHART.cy + r * Math.sin(a), ang: stationAngle(st, day) };
}
export function rayAngle(day) { return ((RAY0 + day * RAY_SPEED) % 360 + 360) % 360; }
export function gateWindow(day) {
  const g = stationAngle(ST.gate, day);
  return angDiff(g, rayAngle(day)) <= WINDOW_HALF;
}
// Days until the next window opens (0 if open now), scanned honestly forward.
export function nextWindow(day) {
  if (gateWindow(day)) return 0;
  for (let d = 0.1; d < SEASON_DAYS + 40; d += 0.1) {
    if (gateWindow(day + d)) return Math.ceil(d);
  }
  return null;
}

export function transferCost(fromId, toId, day) {
  const a = ST[fromId], b = ST[toId];
  const ringDiff = Math.abs(a.ring - b.ring);
  const phase = angDiff(stationAngle(a, day), stationAngle(b, day));
  return { dv: 4 + ringDiff * 7 + Math.ceil(phase / 30), days: 0.6 + ringDiff * 0.5 + phase / 180 };
}

export function createWorld(seed = 7) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 170; i++) stars.push({ x: rng() * 1280, y: rng() * 800, r: 0.6 + rng() * 1.5, tw: rng() * 6.28 });
  const s = {
    seed, stars,
    phase: 'title', // title | play | won | lost
    day: 1, dv: 60, cr: 220,
    at: 'salt', transit: null, selected: 'kestrel',
    hold: [], // {kind:'crate'} | {kind:'sealed', contract:id}
    seals: [], delivered: false, letter: false, letterPaid: false,
    contracts: Object.fromEntries(CONTRACTS.map((c) => [c.id, 'open'])), // open|loaded|paid|failed
    eventsDone: {}, event: null, // pending event id
    log: ['Season opens: 3 seals, 1 Gate, 40 days.'],
    moves: 0, contractsPaid: 0,
    saves: {}, idle: 0, endText: '',
  };
  return s;
}

export function log(s, text) { s.log.unshift(text); s.log = s.log.slice(0, 3); }
export function holdCount(s) { return s.hold.length; }
export function plainCrates(s) { return s.hold.filter((h) => h.kind === 'crate').length; }

function arrive(s, destId) {
  s.at = destId; s.transit = null; s.moves += 1;
  const st = ST[destId];
  log(s, `Alongside ${st.name}, Day ${s.day.toFixed(1)}.`);
  // contract deliveries
  for (const c of CONTRACTS) {
    if (s.contracts[c.id] === 'loaded' && c.to === destId) {
      if (s.day <= c.by) {
        s.hold = s.hold.filter((h) => !(h.kind === 'sealed' && h.contract === c.id));
        s.cr += c.pay; s.contracts[c.id] = 'paid'; s.contractsPaid += 1;
        log(s, `${c.name} delivered — ${c.pay} cr paid.`);
      } else {
        s.contracts[c.id] = 'failed';
        log(s, `${c.name} arrived too late. The contract is void.`);
      }
    }
  }
  if (destId === 'gate' && s.letter && !s.letterPaid) {
    s.cr += 100; s.letterPaid = true;
    log(s, "The Widow's letter is delivered — 100 cr.");
  }
  // events fire once, on first arrival
  for (const ev of Object.values(EVENTS)) {
    if (ev.station === destId && !s.eventsDone[ev.id]) { s.event = ev.id; break; }
  }
  checkEnd(s);
}

export function startTransfer(s, toId) {
  if (s.phase !== 'play' || s.transit || s.event || toId === s.at) return false;
  const c = transferCost(s.at, toId, s.day);
  if (s.dv < c.dv) { log(s, `Not enough burn — the hop to ${ST[toId].name} needs ${c.dv}.`); return false; }
  s.dv -= c.dv;
  s.transit = { from: s.at, to: toId, dayStart: s.day, dayEnd: s.day + c.days, cost: c.dv };
  s.selected = toId;
  return true;
}

export function update(s, dt) {
  if (s.phase !== 'play') return;
  if (s.transit) {
    const t = s.transit;
    s.day += (t.dayEnd - t.dayStart) * (dt / 1.4);
    if (s.day >= t.dayEnd) { s.day = t.dayEnd; const to = t.to; arrive(s, to); }
  }
  if (s.day >= SEASON_DAYS && s.phase === 'play') {
    s.phase = 'lost';
    s.endText = 'The Long Eclipse closed over the ring, the seals undelivered.';
  }
  // adrift: docked, cannot afford any hop — the tug decides
  if (s.phase === 'play' && !s.transit && !s.event) {
    const minDv = Math.min(...STATIONS.filter((x) => x.id !== s.at).map((x) => transferCost(s.at, x.id, s.day).dv));
    if (s.dv < minDv) {
      if (s.cr >= TUG_FEE) {
        s.cr -= TUG_FEE;
        const near = STATIONS.filter((x) => x.id !== s.at)
          .sort((a, b) => transferCost(s.at, a.id, s.day).dv - transferCost(s.at, b.id, s.day).dv)[0];
        log(s, `The ring tug hauls the Ledger to ${near.name} — ${TUG_FEE} cr.`);
        s.at = near.id;
      } else {
        s.phase = 'lost';
        s.endText = 'Adrift on a dead tank, too poor for the tug. The ring sails on.';
      }
    }
  }
}

function checkEnd(s) {
  if (s.phase !== 'play') return;
  if (s.day >= SEASON_DAYS) {
    s.phase = 'lost';
    s.endText = 'The Long Eclipse closed over the ring, the seals undelivered.';
  }
}

export function score(s) {
  return s.cr + s.dv * 3 + plainCrates(s) * 10
    + Math.max(0, Math.floor(SEASON_DAYS - s.day)) * 30 + s.contractsPaid * 25;
}

// ---- verbs at the current station ------------------------------------------
// Each verb: {id, label, tag, can(state), run(state)} — render draws them,
// input fires them. Tags are inked beside the label, never hidden.
export function verbs(s) {
  if (s.phase !== 'play' || s.transit || s.event) return [];
  const st = ST[s.at];
  const out = [];
  const fuelPrice = st.cls === 'dock' || st.cls === 'anchorage' ? 2 : 3;
  out.push({
    id: 'refuel', label: 'Buy burn', tag: `${fuelPrice} cr/unit`, can: s.cr >= fuelPrice && s.dv < 99,
    run: (w) => { const n = Math.min(99 - w.dv, Math.floor(w.cr / fuelPrice)); w.dv += n; w.cr -= n * fuelPrice; log(w, `Tanks topped: +${n} burn.`); },
  });
  out.push({
    id: 'buy', label: 'Buy a crate', tag: `${st.price} cr`, can: holdCount(s) < HOLD_CAP && s.cr >= st.price,
    run: (w) => { w.cr -= st.price; w.hold.push({ kind: 'crate' }); log(w, `A crate aboard at ${st.price} cr.`); },
  });
  out.push({
    id: 'sell', label: 'Sell a crate', tag: `${st.price} cr`, can: plainCrates(s) > 0,
    run: (w) => { const i = w.hold.findIndex((h) => h.kind === 'crate'); w.hold.splice(i, 1); w.cr += st.price; log(w, `A crate sold at ${st.price} cr.`); },
  });
  for (const c of CONTRACTS) {
    if (c.from === s.at && s.contracts[c.id] === 'open') {
      out.push({
        id: 'load-' + c.id, label: `Load: ${c.name}`, tag: `${c.n} crates`, can: holdCount(s) + c.n <= HOLD_CAP,
        run: (w) => { for (let i = 0; i < c.n; i++) w.hold.push({ kind: 'sealed', contract: c.id }); w.contracts[c.id] = 'loaded'; log(w, `${c.name} sealed aboard for ${ST[c.to].name}.`); },
      });
    }
  }
  if (st.seal && !s.seals.includes(st.id)) {
    out.push({
      id: 'seal', label: 'Take the Concord Seal', tag: 'FREE', can: true,
      run: (w) => { w.seals.push(st.id); log(w, `Seal taken: ${st.name} (${w.seals.length}/3).`); },
    });
  }
  if (st.cls === 'gate') {
    const open = gateWindow(s.day);
    out.push({
      id: 'deliver', label: 'Deliver the seals', tag: open ? 'OPEN' : `D+${nextWindow(s.day)}`,
      can: open && s.seals.length === 3,
      run: (w) => { w.delivered = true; w.phase = 'won'; },
    });
  }
  out.push({
    id: 'wait', label: 'Wait a day', tag: 'drift', can: true,
    run: (w) => { w.day += 1; log(w, `Day ${Math.floor(w.day)}: a day drifts by.`); checkEnd(w); },
  });
  return out;
}

export function answerEvent(s, idx) {
  const ev = EVENTS[s.event];
  if (!ev) return;
  const ch = ev.choices[idx];
  if (!ch) return;
  const fx = ch.fx;
  if (fx.cr) s.cr = Math.max(0, s.cr + fx.cr);
  if (fx.dv) s.dv = clamp(s.dv + fx.dv, 0, 99);
  if (fx.days) s.day += fx.days;
  if (fx.crates) for (let i = 0; i < fx.crates && holdCount(s) < HOLD_CAP; i++) s.hold.push({ kind: 'crate' });
  if (fx.letter) s.letter = true;
  log(s, `${ev.title}: ${ch.label.toLowerCase()}.`);
  s.eventsDone[ev.id] = true;
  s.event = null;
  checkEnd(s);
}

export function shipPos(s) {
  if (!s.transit) return stationPos(ST[s.at], s.day);
  const a = stationPos(ST[s.transit.from], s.day);
  const b = stationPos(ST[s.transit.to], s.day);
  const t = clamp((s.day - s.transit.dayStart) / (s.transit.dayEnd - s.transit.dayStart), 0, 1);
  // arc bulges away from the planet
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = mx - CHART.cx, dy = my - CHART.cy;
  const dl = Math.hypot(dx, dy) || 1;
  const bulge = 46;
  const cxp = mx + (dx / dl) * bulge, cyp = my + (dy / dl) * bulge;
  const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cxp + t * t * b.x;
  const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cyp + t * t * b.y;
  return { x, y, ang: 0 };
}

export function saveSlot(s, n) { s.saves[n] = JSON.stringify({ ...s, saves: {}, stars: undefined }); log(s, `Season kept in slot ${n}.`); }
export function loadSlot(s, n) {
  if (!s.saves[n]) return;
  const keep = s.saves; const stars = s.stars;
  Object.assign(s, JSON.parse(s.saves[n]));
  s.saves = keep; s.stars = stars;
  log(s, `Slot ${n} recalled.`);
}
