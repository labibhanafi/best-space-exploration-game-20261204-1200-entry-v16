// CONJUNCTION — input: clicks on stations plot a burn, a second click (or
// Enter) flies it; verb rows and event choices are buttons; keys mirror them.

import { STATIONS, stationPos, verbs, startTransfer, answerEvent, saveSlot, loadSlot } from './world.js';
import { verbRects, choiceRects } from './render.js';

export function stationAt(s, x, y) {
  let best = null, bd = 34;
  for (const st of STATIONS) {
    const p = stationPos(st, s.day);
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = st.id; }
  }
  return best;
}

export function handleClick(s, x, y) {
  s.idle = 0;
  if (s.phase === 'title') { s.phase = 'play'; return; }
  if (s.phase === 'won' || s.phase === 'lost') { Object.assign(s, freshSeason(s)); return; }
  if (s.phase !== 'play') return;
  if (s.event) {
    const r = choiceRects(s).find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (r) answerEvent(s, r.idx);
    return;
  }
  if (!s.transit) {
    const vr = verbRects(s).find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (vr) {
      const v = verbs(s).find((v) => v.id === vr.id);
      if (v && v.can) v.run(s);
      return;
    }
    const stId = stationAt(s, x, y);
    if (stId) {
      if (stId === s.selected && stId !== s.at) startTransfer(s, stId);
      else s.selected = stId;
    }
  }
}

// Restart helper kept here to avoid a world->input cycle in main.js.
import { createWorld } from './world.js';
function freshSeason(s) {
  const n = createWorld(s.seed);
  n.phase = 'play';
  return n;
}

export function handleKey(s, key) {
  s.idle = 0;
  if (s.phase === 'title') { s.phase = 'play'; return; }
  if (s.phase !== 'play') return;
  if (key === 'F5') { saveSlot(s, 1); return; }
  if (key === 'F6') { saveSlot(s, 2); return; }
  if (key === 'F7') { saveSlot(s, 3); return; }
  if (key === 'F9') { loadSlot(s, 1); return; }
  if (s.event) {
    const n = parseInt(key, 10);
    if (n >= 1 && n <= 3) answerEvent(s, n - 1);
    return;
  }
  if (s.transit) return;
  if (key === 'Enter') { if (s.selected && s.selected !== s.at) startTransfer(s, s.selected); return; }
  if (key === 'Tab') {
    const ids = STATIONS.map((x) => x.id);
    const i = ids.indexOf(s.selected);
    s.selected = ids[(i + 1) % ids.length];
    return;
  }
  const n = parseInt(key, 10);
  if (n >= 1) {
    const v = verbs(s)[n - 1];
    if (v && v.can) v.run(s);
  }
}
