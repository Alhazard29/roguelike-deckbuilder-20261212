// A competent greedy bot. It powers the in-game autoplay demo and the
// headless balance simulation: it blocks when the incoming intent would
// hurt, focuses the weakest enemy, values poison against fat targets and
// takes card rewards that shore up whatever the deck is missing.

import { CARDS, cardDef } from './cards.js';
import { attackDamage, canPlay, endTurn, needsTarget, playCard } from './combat.js';

export function incomingDamage(combat) {
  let total = 0;
  for (const e of combat.enemies) {
    if (e.dead || !e.intent) continue;
    if (e.intent.kind === 'attack') total += attackDamage(e, e.intent.dmg) * (e.intent.hits || 1);
  }
  if (combat.playerVuln > 0) total = Math.floor(total * 1.5);
  return total;
}

function cardScore(run, combat, def) {
  const alive = combat.enemies.filter((e) => !e.dead);
  const incoming = incomingDamage(combat);
  const unblocked = Math.max(0, incoming - combat.playerBlock);
  let score = 0;
  if (def.block) score += Math.min(def.block, unblocked) * 1.15 + def.block * 0.12;
  if (def.dmg !== undefined || def.dmgFromBlock) {
    const per = def.dmgFromBlock ? combat.playerBlock : def.dmg + combat.strength;
    const hits = def.hitsFromPlayed ? Math.max(1, combat.playedThisTurn + 1) : (def.hits || 1);
    const targets = def.aoe ? alive.length : 1;
    score += per * hits * targets * 1.0;
    if (def.executeBonus) score += 6;
  }
  if (def.poison) {
    const fattest = Math.max(...alive.map((e) => e.hp), 0);
    score += def.poison * (def.aoe ? alive.length : 1) * (fattest > 40 ? 1.5 : 0.8);
  }
  if (def.weak) score += 5 * (def.aoe ? alive.length : 1);
  if (def.vuln) score += 5;
  if (def.draw) score += def.draw * 3.2;
  if (def.energy) score += def.energy * 4;
  if (def.strength) score += def.strength * 5;
  if (def.thorns) score += def.thorns * 2.2;
  if (def.ward) score += def.ward * 2.6;
  if (def.emberFang) score += def.emberFang * 4;
  if (def.retainBlock) score += 7;
  if (def.heal) score += Math.min(def.heal, run.maxHp - run.hp) * 0.9;
  if (def.selfDmg) score -= def.selfDmg * (run.hp < 18 ? 2.2 : 0.7);
  // Prefer spending energy efficiently, but a 0-cost cantrip is free value.
  score -= def.cost * 1.2;
  return score;
}

export function botChoosePlay(run, combat) {
  let best = null;
  for (let i = 0; i < combat.hand.length; i++) {
    if (!canPlay(combat, i)) continue;
    const def = cardDef(combat.hand[i]);
    const score = cardScore(run, combat, def);
    if (score <= 0.5) continue;
    let target = -1;
    if (needsTarget(def)) {
      // Focus fire: lowest effective HP, but poison goes on the fattest.
      let bestVal = Infinity;
      combat.enemies.forEach((e, idx) => {
        if (e.dead) return;
        const val = def.poison && !def.dmg ? -e.hp : e.hp + e.block;
        if (val < bestVal) { bestVal = val; target = idx; }
      });
    }
    if (!best || score > best.score) best = { handIndex: i, targetIndex: target, score };
  }
  return best;
}

export function botPlayTurn(run, combat) {
  let guard = 0;
  while (!combat.over && guard++ < 30) {
    const choice = botChoosePlay(run, combat);
    if (!choice) break;
    const res = playCard(run, combat, choice.handIndex, choice.targetIndex);
    if (!res.ok) break;
  }
  if (!combat.over) endTurn(run, combat);
}

const REWARD_VALUE = {
  'meteor': 30, 'cataclysm': 28, 'executioner': 26, 'inferno-pact': 26,
  'bulwark-oath': 22, 'flurry': 20, 'stoke': 20, 'ember-heart': 18,
  'whirlwind': 19, 'toxic-bloom': 18, 'heavy-cleave': 16, 'fortify': 15,
  'blood-pact': 17, 'surge': 16, 'thornmail': 14, 'deep-breath': 14,
  'twin-fangs': 13, 'poison-dagger': 13, 'crack-armor': 12, 'rally': 12,
  'meditate': 14, 'iron-stance': 11, 'venom-coat': 11, 'siphon': 12,
  'shield-bash': 11, 'piercing-lance': 12, 'desperate-swing': 12,
  'grave-chill': 12, 'weakening-ash': 11, 'spark-dart': 10, 'quick-step': 10,
  'kindle': 10, 'second-wind': 8,
};

export function botPickReward(run, offers) {
  // Skip weak offers once the deck is already fat; thin decks win runs.
  let best = null;
  for (const offer of offers) {
    let v = REWARD_VALUE[offer.id] || 9;
    if (offer.up) v += 4;
    const def = CARDS[offer.id];
    const attacks = run.deck.filter((c) => CARDS[c.id].type === 'attack').length;
    const skills = run.deck.filter((c) => CARDS[c.id].type === 'skill').length;
    if (def.type === 'attack' && attacks > skills + 4) v -= 5;
    if (def.type === 'skill' && skills > attacks + 3) v -= 5;
    if (!best || v > best.v) best = { offer, v };
  }
  const threshold = run.deck.length >= 22 ? 17 : 10;
  return best && best.v >= threshold ? best.offer : null;
}

export function botPickNode(run, nodes) {
  const hpFrac = run.hp / run.maxHp;
  const score = (n) => {
    if (n.type === 'boss') return 100;
    if (n.type === 'rest') return hpFrac < 0.55 ? 60 : 22;
    if (n.type === 'elite') return hpFrac > 0.62 && run.row >= 4 ? 42 : 4;
    if (n.type === 'shop') return run.gold >= 90 ? 36 : 14;
    if (n.type === 'event') return 26;
    return 30;
  };
  return nodes.slice().sort((a, b) => score(b) - score(a))[0];
}
