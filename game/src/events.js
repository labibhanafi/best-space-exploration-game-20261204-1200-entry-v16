// The two branching priced decisions. Pure data: world.js interprets the
// effect descriptors, render.js draws the card, input.js takes the answer.
// Every choice has a price and a consequence, and both are inked on the card.

export const EVENTS = {
  drifter: {
    id: 'drifter',
    station: 'drifter',
    title: 'A DRIFTER IN THE RAY',
    body: 'A dead ore-skiff tumbles across the buoy lane, its beacon still warm.',
    choices: [
      { label: 'TOW IT IN', tag: '−60 CR', cons: 'The wardens pay in salvage: 3 crates aboard.', fx: { cr: -60, crates: 3 } },
      { label: 'STRIP IT', tag: '+120 CR', cons: 'Rich pickings — but cutting takes a day.', fx: { cr: 120, days: 1 } },
      { label: 'LEAVE IT', tag: 'FREE', cons: 'The ring keeps its dead. Nothing changes.', fx: {} },
    ],
  },
  tithe: {
    id: 'tithe',
    station: 'widow',
    title: "THE WIDOW'S TITHE",
    body: 'The keeper of the widows holds out a tithe bowl — and a sealed letter.',
    choices: [
      { label: 'PAY THE TITHE', tag: '−40 CR', cons: 'Her blessing: the dock crews gift you 6 burn.', fx: { cr: -40, dv: 6 } },
      { label: 'CARRY HER LETTER', tag: '+100 CR', cons: 'Deliver it to the Gate on any arrival there.', fx: { letter: true } },
      { label: 'DECLINE', tag: 'FREE', cons: 'She nods. The bowl goes back on the shelf.', fx: {} },
    ],
  },
};
