// VOIDCORE — all tuning numbers in one place. Change a value here and the whole
// game retunes: waves, enemies, scoring, pickups, feel.
export const STEP = 1 / 60;
export const FIELD = { width: 1280, height: 720 };
export const CORE = { x: 640, y: 360, radius: 46, hitRadius: 58 };
export const PLAYER = {
  radius: 16,
  speed: 340,
  accel: 2600,
  friction: 6.5,
  fireInterval: 0.16,
  bulletSpeed: 720,
  bulletRadius: 5,
  invulnerableSeconds: 2.0,
};
export const LIVES = 3;
export const BEST_KEY = 'voidcore-best';
// Combo: each kill without taking a hit raises the multiplier one step.
export const COMBO_STEPS = [1, 1.5, 2, 2.5, 3, 4, 5];
// Kills closer than this to the core pay the danger bonus.
export const DANGER_RADIUS = 170;
export const DANGER_BONUS = 0.5;
// Overdrive: full charge (kills without a hit) then press E / right-click.
export const OVERDRIVE_KILLS = 12;
export const OVERDRIVE_SECONDS = 6;
export const OVERDRIVE_FIRE = 0.07;
export const OVERDRIVE_POINTS = 2;
// Pickups: drop chance per kill, lifetime on the field.
export const PICKUP_DROP_CHANCE = 0.09;
export const PICKUP_LIFETIME = 9;
// Enemy table: name, hit points, speed, radius, score, colour, behaviour.
export const ENEMY_TYPES = {
  mite: { hp: 1, speed: 95, radius: 13, score: 10, colour: '#ff5d8f', kind: 'mite' },
  shard: { hp: 2, speed: 68, radius: 18, score: 25, colour: '#ffb347', kind: 'shard' },
  weaver: { hp: 2, speed: 88, radius: 15, score: 40, colour: '#b678ff', kind: 'weaver' },
  splitter: { hp: 3, speed: 58, radius: 21, score: 30, colour: '#4de3ff', kind: 'splitter' },
  brute: { hp: 6, speed: 38, radius: 30, score: 60, colour: '#ff4d4d', kind: 'brute' },
};
// Wave budget: points of "spawn cost" per wave; costs per type.
export const SPAWN_COST = { mite: 1, shard: 2, weaver: 3, splitter: 3, brute: 5 };
export const WAVE_BUDGET_BASE = 6;
export const WAVE_BUDGET_PER_WAVE = 5;
export const WAVE_CLEAR_BONUS = 100;
export const SPAWN_INTERVAL = 0.45;
