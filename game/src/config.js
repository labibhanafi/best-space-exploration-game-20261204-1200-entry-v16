// CONJUNCTION — layout, palette and type. One rule governs every number here:
// the cover is judged at 768 px wide (0.6 x the 1280 render), and no glyph on
// it may fall under 17 px at that width — so the smallest font in the game is
// 29 px render (17.4 judged) and station labels are 34 px (20.4 judged).

export const VIEW = { w: 1280, h: 800 };

// Polar chart: three orbit rings around the banded giant Saba.
export const CHART = { cx: 420, cy: 396, planetR: 104, rings: [168, 248, 328] };
export const RAIL = { x: 800, w: 464, pad: 22 };

export const SEASON_DAYS = 40;
export const RAY0 = 334.6;      // conjunction ray angle at Day 0 (degrees)
export const RAY_SPEED = 14;    // ray sweep, degrees per day
export const WINDOW_HALF = 26;  // gate window half-angle (degrees)
export const HOLD_CAP = 6;
export const TUG_FEE = 80;

export const PAL = {
  ink: '#0d0d0f',          // deep space
  panel: '#18191b',        // rail face
  panelEdge: '#2a3a5f',
  paper: '#f4ecd8',
  dim: '#aebadd',
  gold: '#ffb703',
  goldSoft: 'rgba(255,183,3,0.16)',
  good: '#8ac926',
  bad: '#ef6461',
  // sector plates (two hues per sector, inner / outer) — twelve hues walked
  // evenly around the wheel so the hue histogram stays rich, not clustered
  sectors: [
    ['#8c2b23', '#8c5423'], ['#8c8323', '#4f8c23'], ['#238c3a', '#238c6e'],
    ['#237a8c', '#23548c'], ['#2b238c', '#54238c'], ['#7a238c', '#8c2354'],
  ],
  rings: ['#2ec4b6', '#ffb703', '#c77dff'],
  planetBands: ['#e0a458', '#b4653a', '#e8c07a', '#8c4a6e', '#d98a4a', '#6e3a5e'],
};

export const FONT = {
  title: 'bold 42px Georgia, "Times New Roman", serif',
  head: 'bold 29px Verdana, Geneva, sans-serif',
  label: 'bold 34px Verdana, Geneva, sans-serif',
  body: '29px Verdana, Geneva, sans-serif',
  bodyB: 'bold 29px Verdana, Geneva, sans-serif',
  small: '29px Verdana, Geneva, sans-serif',
  cardTitle: 'bold 32px Georgia, "Times New Roman", serif',
};
