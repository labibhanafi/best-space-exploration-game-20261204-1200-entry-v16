// CONJUNCTION — boot: canvas, the frame loop, mouse + keys, the staged
// screenshot hook (?shot=<name>&seed=<n>), the play-test hook (?test=win),
// and a quiet attract autopilot that keeps the harbour after 8 idle seconds.

import { createWorld, update, startTransfer, verbs, answerEvent, ST } from './world.js';
import { draw } from './render.js';
import { handleClick, handleKey, stationAt } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;

let state = params.has('shot') ? stageShot(params.get('shot'), seed) : createWorld(seed);
if (params.has('shot') && params.get('shot') === 'gate') {
  // stage the gate shot on a real open-window day
  const { gateWindow } = await import('./world.js');
  for (let d = 10; d < 40; d += 0.05) { if (gateWindow(d)) { state.day = Math.round(d * 10) / 10; break; } }
}
window.__game = state;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!params.has('shot')) {
    update(state, dt);
    state.idle += dt;
    if (state.idle > 8 && state.phase === 'play' && !state.transit) autopilot();
  }
  draw(ctx, state, now);
  requestAnimationFrame(frame);
}

// The harbour keeps itself, quietly: wait for windows, take seals, drift home.
function autopilot() {
  state.idle = 0;
  if (state.event) { answerEvent(state, 2); return; }
  const vs = verbs(state);
  const seal = vs.find((v) => v.id === 'seal');
  if (seal) { seal.run(state); return; }
  const deliver = vs.find((v) => v.id === 'deliver');
  if (deliver && deliver.can) { deliver.run(state); return; }
  const target = ['chapel', 'vesper', 'mirror', 'gate'].find((id) => id !== state.at && !state.seals.includes(id))
    || (state.seals.length === 3 ? 'gate' : 'salt');
  if (target !== state.at) { state.selected = target; startTransfer(state, target); }
}

function toStage(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (1280 / r.width), y: (e.clientY - r.top) * (800 / r.height) };
}
canvas.addEventListener('click', (e) => {
  const p = toStage(e);
  // a shot page is a still: clicks there still drive the real handlers
  handleClick(state, p.x, p.y);
  window.__game = state;
});
addEventListener('keydown', (e) => {
  if (['Tab', 'F5', 'F6', 'F7', 'F9', 'Enter'].includes(e.key)) e.preventDefault();
  handleKey(state, e.key);
});

// ---- headless win-path test (?test=win) -------------------------------------
// Plays a full season through the same calls a player's clicks produce and
// reports where a test harness can read it.
if (params.get('test') === 'win') {
  const s = createWorld(7);
  window.__game = s;
  const log = [];
  const check = (name, ok) => log.push(`${name}:${ok ? 'ok' : 'FAIL'}`);
  s.phase = 'play';
  const go = (to) => { s.selected = to; const ok = startTransfer(s, to); let g = 0; while (s.transit && g++ < 400) update(s, 0.1); return ok; };
  const verb = (id) => { const v = verbs(s).find((v) => v.id === id); if (v && v.can) { v.run(s); return true; } return false; };
  check('sail-salt-chapel', go('chapel'));
  if (s.event) answerEvent(s, 2);
  check('seal-1', verb('seal') && s.seals.length === 1);
  check('load-vestments', verb('load-vestments'));
  check('sail-chapel-widow', go('widow'));
  if (s.event) answerEvent(s, 2);
  check('vestments-paid', s.contracts.vestments === 'paid');
  verb('refuel');
  check('sail-widow-vesper', go('vesper'));
  check('seal-2', verb('seal') && s.seals.length === 2);
  verb('refuel');
  check('sail-vesper-mirror', go('mirror'));
  check('seal-3', verb('seal') && s.seals.length === 3);
  // wait for a window, then run for the Gate
  let guard = 0;
  const { gateWindow } = await import('./world.js');
  while (!gateWindow(s.day + 2.5) && guard++ < 30) verb('wait');
  check('sail-mirror-gate', go('gate'));
  if (s.event) answerEvent(s, 2);
  guard = 0;
  while (!gateWindow(s.day) && guard++ < 30) verb('wait');
  check('deliver', verb('deliver'));
  check('won', s.phase === 'won');
  const result = `TEST ${log.join(' ')} day=${s.day.toFixed(1)} cr=${s.cr} dv=${s.dv}`;
  document.title = result;
  window.__TEST_RESULT__ = result;
  const el = document.getElementById('status');
  if (el) el.textContent = result;
}

requestAnimationFrame(frame);
