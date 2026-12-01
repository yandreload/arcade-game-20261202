// Guppy Dash: every tuning number and colour in one place. The reef is a fixed
// 1280x720 logical field; the renderer scales it to the window, so no rule below
// depends on the screen size. A wave lasts WAVE_SECONDS; each new wave makes the
// reef faster and busier, and the guppy's snack becomes worth more.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const GUPPY = {
  radius: 22,
  speed: 340,
  /** Seconds of flashing invulnerability after a sting. */
  invulnerable: 1.6,
  /** How quickly the guppy turns toward where it is swimming. */
  turn: 14,
};

export const LIVES = 3;

/** A wave lasts this long, then the next one starts, harder than the last. */
export const WAVE = { seconds: 20, max: 12 };

export const PELLET = {
  radius: 7,
  /** Pellets drift left with the current, slowly. */
  drift: 26,
  points: 10,
  /** Pellets waiting on the reef at once, at most. */
  max: 14,
  interval: 0.65,
};

export const PUFFER = {
  radius: 26,
  speed: 70,
  speedPerWave: 12,
  interval: 2.4,
  intervalScale: 0.9,
  minInterval: 0.9,
  /** Points for slipping past one (it leaves the left edge). */
  dodgePoints: 5,
};

export const JELLY = {
  radius: 20,
  /** Jellies ride the current leftwards and bob up and down. */
  speed: 95,
  speedPerWave: 10,
  bob: 46,
  bobSpeed: 1.7,
  interval: 3.2,
  intervalScale: 0.92,
  minInterval: 1.2,
  dodgePoints: 5,
};

/** Power-ups: a bubble shield that eats one sting, and a star that doubles points. */
export const POWERUP = {
  radius: 16,
  interval: 11,
  intervalJitter: 5,
  shieldSeconds: 0,
  doubleSeconds: 10,
};

/** How many creatures and snacks can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 96;

export const PALETTE = {
  waterTop: '#0a4d6e',
  waterMid: '#0e6b8f',
  waterBottom: '#083049',
  sand: '#d9b380',
  sandDark: '#b98d54',
  coralPink: '#ff7bac',
  coralOrange: '#ff9e5e',
  coralPurple: '#b388ff',
  seaweed: '#2fae6e',
  seaweedDark: '#1e8a52',
  guppy: '#ffb703',
  guppyBelly: '#ffe08a',
  guppyFin: '#fb8500',
  pellet: '#ffd60a',
  pelletGlow: '#fff3b0',
  puffer: '#c77dff',
  pufferBelly: '#e0aaff',
  jelly: '#ff8fa3',
  jellyGlow: '#ffc2d1',
  bubble: '#bde0fe',
  star: '#ffd60a',
  shield: '#90e0ef',
  panel: '#06283d',
  panelEdge: '#1899c2',
  text: '#f4fbff',
  muted: '#a8d3e0',
  danger: '#ff5d5d',
  heart: '#ff5d8f',
  heartEmpty: '#3d6b7d',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'guppy-dash.best';
