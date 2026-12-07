# CONJUNCTION — The Harbourmaster's Ring of Saba

An original space-exploration game drawn as a radial harbour chart.
Nine stations ride three orbit rings around the banded gas giant Saba —
docks, markets, a chapel, a foundry, an observatory, a buoy, a widow's
anchorage, and the Gate of Saba itself. You fly the harbour tender
**Ledger** for the Harbourmaster: the stations drift at their rings'
own speeds, every transfer is priced in delta-v by ring difference and
phase angle, and a gold conjunction ray sweeps the chart at 14° a day.
Only while the ray lies on the Gate is its window open. Gather the
three Concord Seals, run the ring's priced cargo contracts, answer its
branching decisions — and deliver the seals at the Gate during a
window before Day 40, when the Long Eclipse closes the harbour.

**Play it:** serve `game/` statically (or `node serve.ts`) and open
`index.html` in a desktop browser. No build step, no network.

- **Click a station** to select it; **click again** (or Enter) to burn
  for it — the gold arc quotes the transfer's delta-v and days
- **Number keys / click the rail rows** — work the station you ride
  alongside: buy burn, trade crates at each station's own price, load
  and deliver contracts, seek a station's Concord Seal, deliver the
  seals at the Gate while its window is open, or wait a day and drift
- **1–3** — answer a priced decision when the ring offers one (a
  drifter in the ray; the widow's tithe)
- **Tab** cycles the selection; **F5/F6/F7** keep the season in a
  slot, **F9** recalls it; after 8 idle seconds the harbour's quiet
  autopilot keeps the tender

Run dry within reach of no station and the ring tug will haul you in
for 80 cr — if you cannot pay, you drift. Reach Day 40 undelivered and
the Eclipse takes the season. The score counts your credits, your
burn, your hold, the days you spare and the contracts you close.

Handed in by `main.ts` (Node 22, standard library only), which stages
`game/` and `screenshots/` and writes `dossier.json` with the kit's
vendored library, unchanged.

MIT licensed — see `LICENSE`.
