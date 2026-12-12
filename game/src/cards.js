// The card pool: 38 distinct cards plus a wound status card.
// A card definition is data; combat.js interprets the effect fields.
//   dmg/hits   attack damage (per hit), aoe hits every enemy
//   block      gain block          draw    draw cards
//   energy     gain energy         poison  apply poison stacks
//   weak/vuln  apply debuffs       heal    restore HP
//   strength   permanent +damage   thorns  reflect damage when hit
//   ward       block at each turn start
//   exhaust    removed for the rest of the combat after use
//   up         the upgraded version's field overrides

export const CARDS = {
  'ember-slash':    { name: 'Ember Slash', cost: 1, type: 'attack', rarity: 'starter', dmg: 7, art: 'slash', text: 'Deal 7 damage.', up: { dmg: 10, text: 'Deal 10 damage.' } },
  'guard':          { name: 'Guard', cost: 1, type: 'skill', rarity: 'starter', block: 6, art: 'shield', text: 'Gain 6 Block.', up: { block: 9, text: 'Gain 9 Block.' } },
  'twin-fangs':     { name: 'Twin Fangs', cost: 1, type: 'attack', rarity: 'common', dmg: 4, hits: 2, art: 'fangs', text: 'Deal 4 damage twice.', up: { dmg: 5, text: 'Deal 5 damage twice.' } },
  'heavy-cleave':   { name: 'Heavy Cleave', cost: 2, type: 'attack', rarity: 'common', dmg: 15, art: 'axe', text: 'Deal 15 damage.', up: { dmg: 20, text: 'Deal 20 damage.' } },
  'spark-dart':     { name: 'Spark Dart', cost: 0, type: 'attack', rarity: 'common', dmg: 3, draw: 1, art: 'dart', text: 'Deal 3 damage. Draw 1 card.', up: { dmg: 5, text: 'Deal 5 damage. Draw 1 card.' } },
  'iron-stance':    { name: 'Iron Stance', cost: 1, type: 'skill', rarity: 'common', block: 8, art: 'stance', text: 'Gain 8 Block.', up: { block: 11, text: 'Gain 11 Block.' } },
  'quick-step':     { name: 'Quick Step', cost: 0, type: 'skill', rarity: 'common', block: 3, draw: 1, art: 'step', text: 'Gain 3 Block. Draw 1 card.', up: { block: 5, text: 'Gain 5 Block. Draw 1 card.' } },
  'kindle':         { name: 'Kindle', cost: 0, type: 'skill', rarity: 'common', energy: 1, exhaust: true, art: 'flame', text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  'deep-breath':    { name: 'Deep Breath', cost: 1, type: 'skill', rarity: 'common', draw: 3, art: 'breath', text: 'Draw 3 cards.', up: { draw: 4, text: 'Draw 4 cards.' } },
  'venom-coat':     { name: 'Venom Coat', cost: 1, type: 'skill', rarity: 'common', poison: 4, art: 'venom', text: 'Apply 4 Poison.', up: { poison: 6, text: 'Apply 6 Poison.' } },
  'poison-dagger':  { name: 'Poison Dagger', cost: 1, type: 'attack', rarity: 'common', dmg: 4, poison: 3, art: 'dagger', text: 'Deal 4 damage. Apply 3 Poison.', up: { dmg: 6, poison: 4, text: 'Deal 6 damage. Apply 4 Poison.' } },
  'weakening-ash':  { name: 'Weakening Ash', cost: 1, type: 'skill', rarity: 'common', weak: 2, aoe: true, art: 'ash', text: 'ALL enemies gain 2 Weak.', up: { weak: 3, text: 'ALL enemies gain 3 Weak.' } },
  'crack-armor':    { name: 'Crack Armor', cost: 1, type: 'attack', rarity: 'common', dmg: 5, vuln: 2, art: 'crack', text: 'Deal 5 damage. Apply 2 Vulnerable.', up: { dmg: 7, vuln: 3, text: 'Deal 7 damage. Apply 3 Vulnerable.' } },
  'rally':          { name: 'Rally', cost: 1, type: 'skill', rarity: 'common', block: 4, draw: 2, art: 'rally', text: 'Gain 4 Block. Draw 2 cards.', up: { block: 6, text: 'Gain 6 Block. Draw 2 cards.' } },
  'desperate-swing':{ name: 'Desperate Swing', cost: 1, type: 'attack', rarity: 'common', dmg: 11, selfDmg: 2, art: 'swing', text: 'Deal 11 damage. Lose 2 HP.', up: { dmg: 15, text: 'Deal 15 damage. Lose 2 HP.' } },
  'siphon':         { name: 'Siphon', cost: 1, type: 'attack', rarity: 'uncommon', dmg: 6, heal: 3, art: 'siphon', text: 'Deal 6 damage. Heal 3 HP.', up: { dmg: 8, heal: 4, text: 'Deal 8 damage. Heal 4 HP.' } },
  'shield-bash':    { name: 'Shield Bash', cost: 1, type: 'attack', rarity: 'uncommon', dmgFromBlock: true, art: 'bash', text: 'Deal damage equal to your Block.', up: { cost: 0, text: 'Deal damage equal to your Block.' } },
  'fortify':        { name: 'Fortify', cost: 2, type: 'skill', rarity: 'uncommon', block: 15, art: 'fort', text: 'Gain 15 Block.', up: { block: 20, text: 'Gain 20 Block.' } },
  'whirlwind':      { name: 'Whirlwind', cost: 2, type: 'attack', rarity: 'uncommon', dmg: 8, aoe: true, art: 'whirl', text: 'Deal 8 damage to ALL enemies.', up: { dmg: 11, text: 'Deal 11 damage to ALL enemies.' } },
  'toxic-bloom':    { name: 'Toxic Bloom', cost: 2, type: 'skill', rarity: 'uncommon', poison: 5, aoe: true, art: 'bloom', text: 'Apply 5 Poison to ALL enemies.', up: { poison: 7, text: 'Apply 7 Poison to ALL enemies.' } },
  'piercing-lance': { name: 'Piercing Lance', cost: 1, type: 'attack', rarity: 'uncommon', dmg: 8, pierce: true, art: 'lance', text: 'Deal 8 damage. Ignores Block.', up: { dmg: 11, text: 'Deal 11 damage. Ignores Block.' } },
  'stoke':          { name: 'Stoke the Fire', cost: 1, type: 'power', rarity: 'uncommon', strength: 2, art: 'stoke', text: 'Gain 2 Strength.', up: { strength: 3, text: 'Gain 3 Strength.' } },
  'ember-heart':    { name: 'Ember Heart', cost: 2, type: 'power', rarity: 'uncommon', ward: 4, art: 'heart', text: 'At the start of your turn, gain 4 Block.', up: { ward: 6, cost: 1, text: 'At the start of your turn, gain 6 Block.' } },
  'thornmail':      { name: 'Thornmail', cost: 1, type: 'power', rarity: 'uncommon', thorns: 3, art: 'thorns', text: 'Whenever an enemy hits you, it takes 3 damage.', up: { thorns: 5, text: 'Whenever an enemy hits you, it takes 5 damage.' } },
  'blood-pact':     { name: 'Blood Pact', cost: 0, type: 'skill', rarity: 'uncommon', selfDmg: 3, energy: 2, draw: 2, exhaust: true, art: 'pact', text: 'Lose 3 HP. Gain 2 Energy. Draw 2 cards. Exhaust.', up: { draw: 3, text: 'Lose 3 HP. Gain 2 Energy. Draw 3 cards. Exhaust.' } },
  'second-wind':    { name: 'Second Wind', cost: 1, type: 'skill', rarity: 'uncommon', heal: 7, exhaust: true, art: 'wind', text: 'Heal 7 HP. Exhaust.', up: { heal: 10, text: 'Heal 10 HP. Exhaust.' } },
  'surge':          { name: 'Surge', cost: 0, type: 'skill', rarity: 'uncommon', energy: 1, draw: 1, exhaust: true, art: 'surge', text: 'Gain 1 Energy. Draw 1 card. Exhaust.', up: { draw: 2, text: 'Gain 1 Energy. Draw 2 cards. Exhaust.' } },
  'executioner':    { name: 'Executioner', cost: 2, type: 'attack', rarity: 'rare', dmg: 12, executeBonus: 14, art: 'exec', text: 'Deal 12 damage. If the target is below half HP, deal 14 more.', up: { dmg: 16, executeBonus: 18, text: 'Deal 16 damage. If the target is below half HP, deal 18 more.' } },
  'meteor':         { name: 'Meteor Call', cost: 3, type: 'attack', rarity: 'rare', dmg: 19, aoe: true, exhaust: true, art: 'meteor', text: 'Deal 19 damage to ALL enemies. Exhaust.', up: { dmg: 26, text: 'Deal 26 damage to ALL enemies. Exhaust.' } },
  'flurry':         { name: 'Flurry', cost: 1, type: 'attack', rarity: 'rare', dmg: 3, hitsFromPlayed: true, art: 'flurry', text: 'Deal 3 damage once for each card you played this turn.', up: { dmg: 4, text: 'Deal 4 damage once for each card you played this turn.' } },
  'inferno-pact':   { name: 'Inferno Pact', cost: 2, type: 'power', rarity: 'rare', emberFang: 2, art: 'inferno', text: 'Your attacks also apply 2 Poison.', up: { emberFang: 3, cost: 1, text: 'Your attacks also apply 3 Poison.' } },
  'bulwark-oath':   { name: 'Bulwark Oath', cost: 2, type: 'power', rarity: 'rare', retainBlock: true, art: 'oath', text: 'Your Block no longer expires at end of turn.', up: { cost: 1, text: 'Your Block no longer expires at end of turn.' } },
  'cataclysm':      { name: 'Cataclysm', cost: 3, type: 'attack', rarity: 'rare', dmg: 24, art: 'cata', text: 'Deal 24 damage.', up: { dmg: 32, text: 'Deal 32 damage.' } },
  'meditate':       { name: 'Meditate', cost: 1, type: 'skill', rarity: 'uncommon', block: 6, draw: 1, energy: 1, art: 'meditate', text: 'Gain 6 Block. Draw 1 card. Gain 1 Energy.', up: { block: 9, draw: 2, text: 'Gain 9 Block. Draw 2 cards. Gain 1 Energy.' } },
  'grave-chill':    { name: 'Grave Chill', cost: 1, type: 'skill', rarity: 'uncommon', weak: 1, vuln: 1, draw: 1, art: 'chill', text: 'Apply 1 Weak and 1 Vulnerable. Draw 1 card.', up: { weak: 2, vuln: 2, text: 'Apply 2 Weak and 2 Vulnerable. Draw 1 card.' } },
  'ashen-wound':    { name: 'Ashen Wound', cost: 0, type: 'status', rarity: 'status', unplayable: true, art: 'wound', text: 'Unplayable. It only weighs your hand down.', up: {} },
};

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== 'starter' && CARDS[id].rarity !== 'status',
);

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!base) throw new Error('unknown card ' + instance.id);
  if (instance.up && base.up) return Object.assign({}, base, base.up, { id: instance.id, upgraded: true });
  return Object.assign({}, base, { id: instance.id, upgraded: false });
}

export function cardName(instance) {
  const d = cardDef(instance);
  return d.name + (instance.up ? '+' : '');
}

export function starterDeck() {
  const ids = [
    'ember-slash', 'ember-slash', 'ember-slash', 'ember-slash', 'ember-slash',
    'guard', 'guard', 'guard', 'guard',
    'twin-fangs',
  ];
  return ids.map((id, i) => ({ uid: i + 1, id, up: false }));
}

export const RARITY_COLORS = {
  starter: '#9aa3ad', common: '#c8ccd2', uncommon: '#57b6e8',
  rare: '#f2c14e', status: '#8a6d5a',
};

export const TYPE_COLORS = {
  attack: '#b8433a', skill: '#3a6ea8', power: '#7a4fa3', status: '#5a4a3a',
};
