// Run structure: a branching map of 15 rows that ends at the boss, the
// deck that grows along the way, gold, relics, rewards, shop and rest.
// Pure logic (no DOM) so the balance bot can play whole runs headlessly.

import { CARDS, REWARD_POOL, starterDeck } from './cards.js';
import { chance, makeRng, nextInt, pick, shuffle, weightedPick } from './rng.js';

export const MAP_ROWS = 15; // rows 0..14, row 14 is the boss
export const NODE_INFO = {
  fight: { icon: '⚔', label: 'Fight', color: '#e06c5a' },
  elite: { icon: '★', label: 'Elite', color: '#f2c14e' },
  rest: { icon: '✦', label: 'Rest', color: '#7fd08a' },
  shop: { icon: '◈', label: 'Shop', color: '#57b6e8' },
  event: { icon: '?', label: 'Unknown', color: '#b48ce8' },
  boss: { icon: '♛', label: 'The Ashen Sovereign', color: '#ff4d6d' },
};

export const RELICS = {
  'whetstone': { name: 'Whetstone', icon: '◆', text: 'Start each combat with 1 Strength.' },
  'iron-skin': { name: 'Iron Skin', icon: '⬢', text: 'Start each combat with 8 Block.' },
  'swift-boots': { name: 'Swift Boots', icon: '≫', text: 'Draw 1 extra card on turn 1.' },
  'ember-lantern': { name: 'Ember Lantern', icon: '✺', text: 'Gain 25 extra gold after elites and the boss.' },
  'blood-vial': { name: 'Blood Vial', icon: '♥', text: 'Heal 4 HP after every fight.' },
  'greedy-purse': { name: 'Greedy Purse', icon: '◈', text: 'Card rewards offer a 4th choice.' },
  'phoenix-feather': { name: 'Phoenix Feather', icon: '♨', text: 'Once per run, survive lethal damage at 12 HP.' },
  'travellers-map': { name: "Traveller's Map", icon: '✧', text: 'Rest sites also heal 8 extra HP.' },
};
export const RELIC_IDS = Object.keys(RELICS);

export function newRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed, rng,
    hp: 80, maxHp: 80, gold: 70,
    deck: starterDeck(), nextUid: 100,
    relics: [], row: -1, nodeId: null,
    map: generateMap(rng),
    visited: [], fightsWon: 0, elitesWon: 0, cardsTaken: 0,
    phoenixUsed: false, dead: false, victorious: false,
  };
  return run;
}

export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    let count;
    if (r === MAP_ROWS - 1) count = 1;
    else if (r === 0) count = 3;
    else count = nextInt(rng, 2, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      nodes.push({
        id: `r${r}n${i}`, row: r, col: i,
        // Nodes sit on a centred 4-column grid so roads stay short.
        x: count === 1 ? 0.5 : 0.2 + 0.2 * ((4 - count) / 2 + i) + (nextInt(rng, -2, 2) / 100),
        type: nodeTypeFor(rng, r), next: [],
      });
    }
    rows.push(nodes);
  }
  // Guarantee a rest before the boss and a shop somewhere mid-run.
  rows[MAP_ROWS - 2].forEach((n) => { n.type = 'rest'; });
  const shopRow = rows[7];
  shopRow[0].type = 'shop';
  // Edges: each node links to the nearest one or two nodes in the next row,
  // and every next-row node gets at least one incoming edge.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const cur = rows[r]; const nxt = rows[r + 1];
    for (const node of cur) {
      // Only link to nearby columns so roads read as roads, not cobwebs.
      const sorted = nxt.slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && Math.abs(sorted[1].x - node.x) < 0.34 && chance(rng, 0.55)) node.next.push(sorted[1].id);
    }
    for (const target of nxt) {
      const hasIncoming = cur.some((n) => n.next.includes(target.id));
      if (!hasIncoming) {
        const nearest = cur.slice().sort((a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x))[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

function nodeTypeFor(rng, row) {
  if (row === MAP_ROWS - 1) return 'boss';
  if (row === 0) return 'fight';
  if (row === MAP_ROWS - 2) return 'rest';
  const weights = [['fight', 48], ['event', 16], ['rest', 16], ['shop', 9]];
  if (row >= 4) weights.push(['elite', 14]);
  return weightedPick(rng, weights);
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}

export function reachableNodes(run) {
  if (run.row < 0) return run.map[0];
  const cur = nodeById(run, run.nodeId);
  if (!cur) return [];
  return cur.next.map((id) => nodeById(run, id)).filter(Boolean);
}

export function travelTo(run, node) {
  run.row = node.row;
  run.nodeId = node.id;
  run.visited.push(node.id);
}

export function rollCardRewards(run, kind) {
  const count = run.relics.includes('greedy-purse') ? 4 : 3;
  const rarityWeights = kind === 'elite' || kind === 'boss'
    ? [['common', 35], ['uncommon', 40], ['rare', 25]]
    : [['common', 60], ['uncommon', 30], ['rare', 10]];
  const offers = [];
  let guard = 0;
  while (offers.length < count && guard++ < 60) {
    const rarity = weightedPick(run.rng, rarityWeights);
    const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity && !offers.includes(id));
    if (pool.length) offers.push(pick(run.rng, pool));
  }
  return offers.map((id) => ({ id, up: chance(run.rng, kind === 'elite' ? 0.25 : 0.08) }));
}

export function addCard(run, id, up) {
  const inst = { uid: run.nextUid++, id, up: !!up };
  run.deck.push(inst);
  run.cardsTaken += 1;
  return inst;
}

export function removeCard(run, uid) {
  const i = run.deck.findIndex((c) => c.uid === uid);
  if (i >= 0) run.deck.splice(i, 1);
  return i >= 0;
}

export function upgradeCard(run, uid) {
  const c = run.deck.find((x) => x.uid === uid);
  if (c && !c.up && CARDS[c.id].rarity !== 'status') { c.up = true; return true; }
  return false;
}

export function rollRelic(run) {
  const owned = new Set(run.relics);
  const pool = RELIC_IDS.filter((id) => !owned.has(id));
  if (!pool.length) return null;
  return pick(run.rng, pool);
}

export function grantRelic(run, id) {
  if (id && !run.relics.includes(id)) run.relics.push(id);
}

export function fightGold(run, kind) {
  if (kind === 'boss') return 120;
  if (kind === 'elite') return nextInt(run.rng, 35, 55) + (run.relics.includes('ember-lantern') ? 25 : 0);
  return nextInt(run.rng, 14, 26);
}

export function shopStock(run) {
  const cards = rollCardRewards(run, 'shop').concat(rollCardRewards(run, 'shop')).slice(0, 5);
  const priceOf = (c) => {
    const base = { common: 45, uncommon: 75, rare: 130 }[CARDS[c.id].rarity] || 60;
    return base + nextInt(run.rng, -8, 12);
  };
  return {
    cards: cards.map((c) => ({ ...c, price: priceOf(c), sold: false })),
    relic: (() => { const id = rollRelic(run); return id ? { id, price: 150, sold: false } : null; })(),
    removePrice: 60, removeUsed: false,
  };
}

export const EVENTS = [
  {
    id: 'shrine', title: 'A Shrine of Cold Ash',
    body: 'A stone bowl holds yesterday\'s embers. Something here still listens.',
    choices: [
      { label: 'Offer 10 gold — heal 14 HP', can: (r) => r.gold >= 10, apply: (r) => { r.gold -= 10; r.hp = Math.min(r.maxHp, r.hp + 14); return 'Warmth returns to your limbs. +14 HP.'; } },
      { label: 'Pray — upgrade a random card', can: () => true, apply: (r) => { const c = pick(r.rng, r.deck.filter((x) => !x.up)); if (c) c.up = true; return c ? `Your ${CARDS[c.id].name} glows, then settles stronger.` : 'Nothing happens.'; } },
      { label: 'Leave it be', can: () => true, apply: () => 'You walk on. The ash keeps its counsel.' },
    ],
  },
  {
    id: 'gambler', title: 'The Lantern Gambler',
    body: 'A masked figure fans three cards face-down. "One coin, one fate, warden."',
    choices: [
      { label: 'Bet 30 gold — double or nothing', can: (r) => r.gold >= 30, apply: (r) => { if (chance(r.rng, 0.5)) { r.gold += 30; return 'The middle card is a sun. You win 30 gold.'; } r.gold -= 30; return 'The middle card is a grave. You lose 30 gold.'; } },
      { label: 'Trade blood — lose 6 HP, gain a rare card', can: (r) => r.hp > 6, apply: (r) => { r.hp -= 6; const rares = REWARD_POOL.filter((id) => CARDS[id].rarity === 'rare'); const id = pick(r.rng, rares); addCard(r, id, false); return `It costs blood. You gain ${CARDS[id].name}.`; } },
      { label: 'Decline', can: () => true, apply: () => '"Wise. Or merely poor." The lantern dims.' },
    ],
  },
  {
    id: 'forge', title: 'An Abandoned Forge',
    body: 'The bellows still breathe on their own. Tools lie ready, handles warm.',
    choices: [
      { label: 'Reforge — remove a card from your deck', can: () => true, apply: (r) => { const c = pick(r.rng, r.deck); removeCard(r, c.uid); return `You melt down ${CARDS[c.id].name}. The deck feels lighter.`; } },
      { label: 'Hammer out a relic — lose 8 HP', can: (r) => r.hp > 8, apply: (r) => { r.hp -= 8; const id = rollRelic(r); if (id) { grantRelic(r, id); return `Sparks bite, but you finish: ${RELICS[id].name}.`; } return 'Nothing left to make.'; } },
      { label: 'Rest by the coals — heal 8 HP', can: () => true, apply: (r) => { r.hp = Math.min(r.maxHp, r.hp + 8); return 'You doze, and wake steadier. +8 HP.'; } },
    ],
  },
];

export function rollEvent(run) {
  return pick(run.rng, EVENTS);
}

export function shuffledDeckView(run) {
  return shuffle(run.rng, run.deck);
}
