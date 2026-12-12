// Enemy roster. Each enemy has a move pattern; combat.js rolls the next
// intent from it so the player always sees what is coming before it lands.
// Move kinds: attack (dmg x hits), block, buff (strength), debuff (weak/vuln
// on the player), wound (shuffle Ashen Wounds into the discard), charge
// (telegraphs a huge hit next turn), summon handled by the boss pattern.

export const ENEMIES = {
  'cinder-imp': {
    name: 'Cinder Imp', hp: [20, 26], hue: 18, shape: 'imp', tier: 1,
    moves: [
      { kind: 'attack', dmg: 5, weight: 3, label: 'Scratch' },
      { kind: 'attack', dmg: 4, hits: 2, weight: 2, label: 'Double Scratch' },
      { kind: 'buff', strength: 2, weight: 1, label: 'Stoke' },
    ],
  },
  'rust-hound': {
    name: 'Rust Hound', hp: [26, 33], hue: 28, shape: 'hound', tier: 1,
    moves: [
      { kind: 'attack', dmg: 7, weight: 3, label: 'Bite' },
      { kind: 'debuff', vuln: 1, weight: 1, label: 'Snarl' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 1, label: 'Maul' },
    ],
  },
  'hollow-acolyte': {
    name: 'Hollow Acolyte', hp: [22, 29], hue: 265, shape: 'acolyte', tier: 1,
    moves: [
      { kind: 'attack', dmg: 6, weight: 2, label: 'Hex Bolt' },
      { kind: 'wound', count: 1, weight: 1, label: 'Ashen Curse' },
      { kind: 'block', block: 9, weight: 1, label: 'Ward' },
      { kind: 'debuff', weak: 1, weight: 1, label: 'Wither' },
    ],
  },
  'brine-revenant': {
    name: 'Brine Revenant', hp: [36, 45], hue: 195, shape: 'revenant', tier: 2,
    moves: [
      { kind: 'attack', dmg: 9, weight: 3, label: 'Drown Grasp' },
      { kind: 'block', block: 10, weight: 1, label: 'Shell Up' },
      { kind: 'attack', dmg: 5, hits: 2, weight: 2, label: 'Twin Tides' },
    ],
  },
  'thorn-golem': {
    name: 'Thorn Golem', hp: [46, 56], hue: 120, shape: 'golem', tier: 2,
    moves: [
      { kind: 'attack', dmg: 10, weight: 2, label: 'Slam' },
      { kind: 'charge', weight: 1, label: 'Root Deep' },
      { kind: 'block', block: 12, weight: 1, label: 'Bark Skin' },
    ],
    chargedMove: { kind: 'attack', dmg: 19, label: 'Upheaval' },
  },
  'mirror-wraith': {
    name: 'Mirror Wraith', hp: [33, 41], hue: 285, shape: 'wraith', tier: 2,
    moves: [
      { kind: 'attack', dmg: 8, weight: 2, label: 'Shard Cut' },
      { kind: 'debuff', weak: 2, weight: 1, label: 'Dimming' },
      { kind: 'attack', dmg: 4, hits: 3, weight: 2, label: 'Glass Rain' },
    ],
  },
  'furnace-knight': {
    name: 'Furnace Knight', hp: [72, 84], hue: 8, shape: 'knight', tier: 3, elite: true,
    moves: [
      { kind: 'attack', dmg: 11, weight: 3, label: 'Molten Arc' },
      { kind: 'attack', dmg: 6, hits: 2, weight: 2, label: 'Cross Cut' },
      { kind: 'buff', strength: 2, weight: 1, label: 'Feed the Furnace' },
      { kind: 'block', block: 16, weight: 1, label: 'Iron Guard' },
    ],
  },
  'plague-matriarch': {
    name: 'Plague Matriarch', hp: [66, 78], hue: 95, shape: 'matriarch', tier: 3, elite: true,
    moves: [
      { kind: 'attack', dmg: 10, weight: 2, label: 'Brood Bite' },
      { kind: 'wound', count: 2, weight: 1, label: 'Seed the Ash' },
      { kind: 'debuff', weak: 2, vuln: 1, weight: 1, label: 'Miasma' },
      { kind: 'attack', dmg: 6, hits: 3, weight: 2, label: 'Swarm' },
    ],
  },
  'ashen-sovereign': {
    name: 'The Ashen Sovereign', hp: [128, 142], hue: 350, shape: 'sovereign', tier: 4, boss: true,
    moves: [
      { kind: 'attack', dmg: 12, weight: 3, label: 'Sovereign Strike' },
      { kind: 'attack', dmg: 7, hits: 2, weight: 2, label: 'Ashen Edict' },
      { kind: 'charge', weight: 1, label: 'Gather the Fall' },
      { kind: 'debuff', weak: 1, vuln: 2, weight: 1, label: 'Judgement' },
      { kind: 'buff', strength: 2, weight: 1, label: 'Crown of Cinders' },
    ],
    chargedMove: { kind: 'attack', dmg: 25, label: 'Emberfall' },
  },
};

export function encounterFor(rng, row, kind) {
  // Returns a list of enemy ids scaled by how deep into the run we are.
  if (kind === 'boss') return ['ashen-sovereign'];
  if (kind === 'elite') {
    return [row % 2 === 0 ? 'furnace-knight' : 'plague-matriarch'];
  }
  const tier1 = ['cinder-imp', 'rust-hound', 'hollow-acolyte'];
  const tier2 = ['brine-revenant', 'thorn-golem', 'mirror-wraith'];
  const pickFrom = (arr) => arr[Math.floor(next01(rng) * arr.length)];
  if (row <= 3) return [pickFrom(tier1)];
  if (row <= 6) {
    return next01(rng) < 0.35 ? [pickFrom(tier1), pickFrom(tier1)] : [pickFrom(tier2)];
  }
  if (row <= 10) {
    return next01(rng) < 0.45 ? [pickFrom(tier2), pickFrom(tier1)] : [pickFrom(tier2)];
  }
  return next01(rng) < 0.35 ? [pickFrom(tier2), pickFrom(tier2)] : [pickFrom(tier2), pickFrom(tier1)];
}

function next01(rng) {
  // Local copy of the mulberry step so enemies.js stays dependency-light;
  // rng.js owns the canonical implementation and both advance rng.s alike.
  rng.s = (rng.s + 0x6d2b79f5) >>> 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
