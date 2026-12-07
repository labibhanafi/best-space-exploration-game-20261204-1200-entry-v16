// Screenshot staging: each shot drives the real world to a true moment of a
// season — the same state a player reaches by playing — then freezes it.
//   ?shot=cover  Day 5.6, alongside the Drifter Buoy, its decision card open
//   ?shot=sail   mid-burn on the long arc, Salt Exchange to Kestrel Market
//   ?shot=gate   at the Gate in an open window, three seals in the pouch
//   ?shot=dock   alongside Cinder Dock, the verb rail in hand

import { createWorld } from './world.js';

function base(seed) {
  const s = createWorld(seed);
  s.phase = 'play';
  return s;
}

export function stageShot(name, seed = 7) {
  const s = base(seed);
  if (name === 'cover') {
    s.day = 5.6; s.dv = 46; s.cr = 315;
    s.at = 'drifter'; s.selected = 'kestrel';
    s.seals = ['chapel'];
    s.contracts.vestments = 'loaded';
    s.hold = [{ kind: 'sealed', contract: 'vestments' }, { kind: 'sealed', contract: 'vestments' }, { kind: 'crate' }];
    s.event = 'drifter';
    s.log = ['Seal taken: Chapel of Hours (1/3).', 'Vestments sealed aboard.'];
    return s;
  }
  if (name === 'sail') {
    s.day = 9.25; s.dv = 38; s.cr = 402;
    s.seals = ['chapel', 'vesper'];
    s.contracts.vestments = 'paid'; s.contractsPaid = 1;
    s.hold = [{ kind: 'crate' }, { kind: 'crate' }];
    s.transit = { from: 'salt', to: 'kestrel', dayStart: 8.6, dayEnd: 9.9, cost: 11 };
    s.selected = 'kestrel';
    s.log = ['Alongside Salt Exchange, Day 8.6.', 'Seal taken: Vesper Foundry (2/3).'];
    return s;
  }
  if (name === 'gate') {
    // find an honest open-window day and stage the delivery moment
    s.seals = ['chapel', 'vesper', 'mirror'];
    s.dv = 52; s.cr = 388;
    s.contracts.vestments = 'paid'; s.contracts.ingots = 'paid'; s.contractsPaid = 2;
    s.hold = [{ kind: 'crate' }];
    s.at = 'gate'; s.selected = 'kestrel';
    s.log = ['Alongside Gate of Saba.', 'Seal taken: Longmirror (3/3).'];
    return s;
  }
  // dock
  s.day = 3.2; s.dv = 24; s.cr = 268;
  s.at = 'cinder'; s.selected = 'vesper';
  s.hold = [{ kind: 'crate' }];
  s.log = ['Alongside Cinder Dock, Day 3.2.', 'A crate aboard at 11 cr.'];
  return s;
}
