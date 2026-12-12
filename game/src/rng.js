// Seeded deterministic RNG (mulberry32). The whole run derives from one
// numeric seed, so the same seed always builds the same map, shuffles the
// same decks and rolls the same enemy intents. No Math.random anywhere.

export function makeRng(seed) {
  return { s: (seed >>> 0) || 1 };
}

export function nextFloat(rng) {
  rng.s = (rng.s + 0x6d2b79f5) >>> 0;
  let t = rng.s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function nextInt(rng, lo, hi) {
  // inclusive both ends
  return lo + Math.floor(nextFloat(rng) * (hi - lo + 1));
}

export function chance(rng, p) {
  return nextFloat(rng) < p;
}

export function pick(rng, arr) {
  return arr[Math.floor(nextFloat(rng) * arr.length)];
}

export function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(nextFloat(rng) * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

export function weightedPick(rng, entries) {
  // entries: [[value, weight], ...]
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = nextFloat(rng) * total;
  for (const [value, w] of entries) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}

export function seedFromText(text) {
  let h = 2166136261 >>> 0;
  const s = String(text || 'emberfall');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
