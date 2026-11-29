// Ember Clash — shared constants, fighter definitions and move data.
// Original game: Bara (ember fox) vs Nila (tide heron) in a sunset dojo.

export const VIEW_W = 960;
export const VIEW_H = 540;
export const FLOOR_Y = 472;
export const GRAVITY = 0.7;
export const WALK_SPEED = 3.4;
export const JUMP_VELOCITY = -13.5;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// Frame counts are in 60fps ticks.
export const HITSTOP_JAB = 4;
export const HITSTOP_HEAVY = 7;
export const HITSTOP_UPPERCUT = 6;

// Move table: startup / active / recovery frames, reach, damage, hitstun, knockback.
export const MOVES = {
  jab: { startup: 4, active: 3, recovery: 9, reach: 58, damage: 6, hitstun: 13, knockback: 2.2, height: 62, lift: 0 },
  heavy: { startup: 12, active: 4, recovery: 19, reach: 88, damage: 14, hitstun: 19, knockback: 5.5, height: 46, lift: 0 },
  uppercut: { startup: 8, active: 5, recovery: 21, reach: 54, damage: 12, hitstun: 22, knockback: 3.0, height: 96, lift: -9.5 },
};

export const FIGHTERS = {
  bara: {
    id: 'bara',
    name: 'BARA',
    title: 'Ember Fox',
    body: '#e8542f',
    dark: '#a83218',
    trim: '#ffc53d',
    accent: '#ff7a3d',
    skin: '#f2b28c',
    // Bara is the rushdown fighter: quicker jab, shorter heavy.
    speed: 3.6,
    jab: { ...MOVES.jab, reach: 60, damage: 6 },
    heavy: { ...MOVES.heavy, reach: 80, damage: 13 },
    uppercut: { ...MOVES.uppercut, reach: 56, damage: 12 },
    blurb: 'A quick ember fox who fights up close and never backs down.',
  },
  nila: {
    id: 'nila',
    name: 'NILA',
    title: 'Tide Heron',
    body: '#3d5afe',
    dark: '#1e2f9e',
    trim: '#7fe7ff',
    accent: '#5aa2ff',
    skin: '#cfe3ff',
    // Nila is the range fighter: longer limbs, slower jab, harder heavy kick.
    speed: 3.2,
    jab: { ...MOVES.jab, reach: 66, damage: 5, startup: 5 },
    heavy: { ...MOVES.heavy, reach: 96, damage: 15, startup: 14 },
    uppercut: { ...MOVES.uppercut, reach: 58, damage: 11 },
    blurb: 'A calm tide heron who keeps foes at leg\u2019s length.',
  },
};

export const STAGE = {
  name: 'Sunset Dojo',
  skyTop: '#2b1a4d',
  skyMid: '#c2415a',
  skyLow: '#ff9a4d',
  sun: '#ffd76a',
  mountainFar: '#5b2d63',
  mountainNear: '#3a1f4d',
  floorTop: '#8a5a33',
  floorDark: '#5f3a1e',
};
