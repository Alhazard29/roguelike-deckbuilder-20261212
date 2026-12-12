// Combat engine: pure state transitions, no DOM. The browser UI and the
// headless balance bot both drive these same functions, so what is tested
// is exactly what is played.
//
// Turn order, kept strict:
//   player turn start: energy refills, ward block lands, draw 5
//   player plays cards while energy lasts
//   end turn: hand discards, player block expires (unless Bulwark Oath)
//   enemies act on the intents they showed; poison ticks at the START of
//   the poisoned enemy's action, then decrements
//   weak/vulnerable tick down at the end of the owner's turn

import { cardDef } from './cards.js';
import { ENEMIES } from './enemies.js';
import { nextInt, shuffle, weightedPick } from './rng.js';

export const MAX_ENERGY = 3;
export const HAND_SIZE = 5;

export function makeEnemy(rng, id, depthScale) {
  const def = ENEMIES[id];
  const hp = Math.round(nextInt(rng, def.hp[0], def.hp[1]) * (1 + depthScale));
  const enemy = {
    id, name: def.name, shape: def.shape, hue: def.hue,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, poison: 0, weak: 0, vuln: 0, strength: 0,
    intent: null, charged: false, lastMove: null,
  };
  rollIntent(rng, enemy);
  return enemy;
}

export function rollIntent(rng, enemy) {
  const def = ENEMIES[enemy.id];
  if (enemy.charged && def.chargedMove) {
    enemy.intent = Object.assign({}, def.chargedMove);
    enemy.charged = false;
    return enemy.intent;
  }
  let moves = def.moves;
  // Avoid the same non-attack move twice in a row; fights stay readable.
  if (enemy.lastMove) {
    const filtered = moves.filter((m) => m.label !== enemy.lastMove || m.kind === 'attack');
    if (filtered.length) moves = filtered;
  }
  const move = weightedPick(rng, moves.map((m) => [m, m.weight || 1]));
  enemy.intent = Object.assign({}, move);
  enemy.lastMove = move.label;
  return enemy.intent;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const per = attackDamage(enemy, m.dmg);
    return m.hits > 1 ? `⚔ ${per}×${m.hits}` : `⚔ ${per}`;
  }
  if (m.kind === 'block') return `🛡 ${m.block}`;
  if (m.kind === 'buff') return `⬆ +${m.strength} Str`;
  if (m.kind === 'debuff') return '☠ Debuff';
  if (m.kind === 'wound') return `✚ ${m.count} Wound${m.count > 1 ? 's' : ''}`;
  if (m.kind === 'charge') return '◉ Charging…';
  return m.label;
}

export function attackDamage(attacker, base) {
  let dmg = base + (attacker.strength || 0);
  if (attacker.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

export function startCombat(run, enemyIds) {
  const depthScale = Math.min(0.18, run.row * 0.012);
  const combat = {
    enemies: enemyIds.map((id) => makeEnemy(run.rng, id, depthScale)),
    drawPile: shuffle(run.rng, run.deck.map((c) => Object.assign({}, c))),
    hand: [], discard: [], exhausted: [],
    energy: MAX_ENERGY + (run.relics.includes('ember-lantern') ? 0 : 0),
    playerBlock: 0, playerWeak: 0, playerVuln: 0,
    strength: run.relics.includes('whetstone') ? 1 : 0,
    thorns: 0, ward: 0, emberFang: 0, retainBlock: false,
    turn: 1, playedThisTurn: 0, over: false, won: false,
    log: [], events: [],
  };
  if (run.relics.includes('iron-skin')) combat.playerBlock += 8;
  drawCards(run, combat, HAND_SIZE + (run.relics.includes('swift-boots') ? 1 : 0));
  log(combat, `Turn 1 — ${combat.enemies.map((e) => e.name).join(' and ')} block${combat.enemies.length > 1 ? '' : 's'} the way.`);
  return combat;
}

function log(combat, text) {
  combat.log.push(text);
  if (combat.log.length > 40) combat.log.shift();
}

export function drawCards(run, combat, n) {
  for (let i = 0; i < n; i++) {
    if (combat.drawPile.length === 0) {
      if (combat.discard.length === 0) return;
      combat.drawPile = shuffle(run.rng, combat.discard);
      combat.discard = [];
      log(combat, 'Discard pile reshuffled into the draw pile.');
      combat.events.push({ type: 'reshuffle' });
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

function damageEnemy(run, combat, enemy, raw, pierce) {
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (!pierce && enemy.block > 0) {
    blocked = Math.min(enemy.block, dmg);
    enemy.block -= blocked;
    dmg -= blocked;
  }
  enemy.hp -= dmg;
  combat.events.push({ type: 'hit-enemy', enemy, dmg, blocked });
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true;
    enemy.hp = 0;
    log(combat, `${enemy.name} falls.`);
    combat.events.push({ type: 'enemy-died', enemy });
  }
  return dmg;
}

function damagePlayer(run, combat, raw, source) {
  let dmg = raw;
  if (combat.playerVuln > 0) dmg = Math.floor(dmg * 1.5);
  let blocked = 0;
  if (combat.playerBlock > 0) {
    blocked = Math.min(combat.playerBlock, dmg);
    combat.playerBlock -= blocked;
    dmg -= blocked;
  }
  run.hp -= dmg;
  combat.events.push({ type: 'hit-player', dmg, blocked, source });
  if (combat.thorns > 0 && source && !source.dead) {
    damageEnemy(run, combat, source, combat.thorns, true);
  }
  return dmg;
}

export function canPlay(combat, handIndex) {
  const inst = combat.hand[handIndex];
  if (!inst) return false;
  const def = cardDef(inst);
  return !def.unplayable && def.cost <= combat.energy && !combat.over;
}

export function needsTarget(def) {
  return !def.aoe && (def.dmg !== undefined || def.dmgFromBlock || def.poison || def.weak || def.vuln)
    && def.type !== 'power';
}

export function playCard(run, combat, handIndex, targetIndex) {
  if (!canPlay(combat, handIndex)) return { ok: false, reason: 'cannot play' };
  const inst = combat.hand[handIndex];
  const def = cardDef(inst);
  const alive = combat.enemies.filter((e) => !e.dead);
  let target = combat.enemies[targetIndex];
  if (needsTarget(def) && (!target || target.dead)) target = alive[0];
  if (needsTarget(def) && !target) return { ok: false, reason: 'no target' };

  combat.hand.splice(handIndex, 1);
  combat.energy -= def.cost;
  combat.playedThisTurn += 1;
  combat.events = [];
  log(combat, `You play ${def.name}${inst.up ? '+' : ''}.`);

  if (def.selfDmg) {
    run.hp -= def.selfDmg;
    combat.events.push({ type: 'hit-player', dmg: def.selfDmg, blocked: 0 });
  }
  if (def.block) combat.playerBlock += def.block;
  if (def.energy) combat.energy += def.energy;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.strength) combat.strength += def.strength;
  if (def.thorns) combat.thorns += def.thorns;
  if (def.ward) combat.ward += def.ward;
  if (def.emberFang) combat.emberFang += def.emberFang;
  if (def.retainBlock) combat.retainBlock = true;

  const targets = def.aoe ? alive : (target ? [target] : []);
  const isAttack = def.type === 'attack';
  for (const enemy of targets) {
    if (def.dmg !== undefined || def.dmgFromBlock) {
      let per = def.dmgFromBlock ? combat.playerBlock : def.dmg + combat.strength;
      if (combat.playerWeak > 0 && !def.dmgFromBlock) per = Math.floor(per * 0.75);
      let hits = def.hits || 1;
      if (def.hitsFromPlayed) hits = Math.max(1, Math.min(6, combat.playedThisTurn));
      for (let h = 0; h < hits && !enemy.dead; h++) {
        damageEnemy(run, combat, enemy, per, def.pierce);
      }
      if (def.executeBonus && !enemy.dead && enemy.hp < enemy.maxHp / 2) {
        damageEnemy(run, combat, enemy, def.executeBonus, def.pierce);
      }
      if (isAttack && combat.emberFang > 0 && !enemy.dead) {
        enemy.poison += combat.emberFang;
      }
    }
    if (!enemy.dead) {
      if (def.poison) enemy.poison += def.poison;
      if (def.weak) enemy.weak += def.weak;
      if (def.vuln) enemy.vuln += def.vuln;
    }
  }
  if (def.draw) drawCards(run, combat, def.draw);

  if (def.exhaust || def.type === 'power') combat.exhausted.push(inst);
  else combat.discard.push(inst);

  checkCombatEnd(run, combat);
  return { ok: true, events: combat.events };
}

export function endTurn(run, combat) {
  if (combat.over) return { ok: false };
  combat.events = [];
  // Hand discards. Block stays up through the enemy phase and only
  // expires once that phase is over (unless Bulwark Oath retains it).
  combat.discard.push(...combat.hand);
  combat.hand = [];

  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    // Poison ticks before the enemy acts, then decrements.
    if (enemy.poison > 0) {
      const tick = enemy.poison;
      enemy.poison -= 1;
      enemy.hp -= tick;
      combat.events.push({ type: 'poison', enemy, dmg: tick });
      log(combat, `${enemy.name} takes ${tick} poison damage.`);
      if (enemy.hp <= 0) {
        enemy.dead = true; enemy.hp = 0;
        log(combat, `${enemy.name} succumbs to poison.`);
        combat.events.push({ type: 'enemy-died', enemy });
        continue;
      }
    }
    enemy.block = 0; // enemy block lasts only until its own turn
    const move = enemy.intent;
    if (move) {
      if (move.kind === 'attack') {
        const per = attackDamage(enemy, move.dmg);
        const hits = move.hits || 1;
        for (let h = 0; h < hits; h++) {
          const dealt = damagePlayer(run, combat, per, enemy);
          log(combat, `${enemy.name} uses ${move.label} for ${dealt}.`);
          if (run.hp <= 0) break;
        }
      } else if (move.kind === 'block') {
        enemy.block += move.block;
        log(combat, `${enemy.name} gains ${move.block} Block.`);
      } else if (move.kind === 'buff') {
        enemy.strength += move.strength;
        log(combat, `${enemy.name} gains ${move.strength} Strength.`);
      } else if (move.kind === 'debuff') {
        if (move.weak) combat.playerWeak += move.weak;
        if (move.vuln) combat.playerVuln += move.vuln;
        log(combat, `${enemy.name} uses ${move.label} on you.`);
      } else if (move.kind === 'wound') {
        for (let i = 0; i < move.count; i++) {
          combat.discard.push({ uid: 9000 + combat.turn * 10 + i, id: 'ashen-wound', up: false });
        }
        log(combat, `${enemy.name} shuffles ${move.count} Ashen Wound into your discard.`);
      } else if (move.kind === 'charge') {
        enemy.charged = true;
        log(combat, `${enemy.name} is charging a devastating blow!`);
      }
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    if (run.hp <= 0) break;
    rollIntent(run.rng, enemy);
  }

  if (combat.playerWeak > 0) combat.playerWeak -= 1;
  if (combat.playerVuln > 0) combat.playerVuln -= 1;

  checkCombatEnd(run, combat);
  if (combat.over) return { ok: true, events: combat.events };

  if (!combat.retainBlock) combat.playerBlock = 0;
  combat.turn += 1;
  combat.energy = MAX_ENERGY;
  combat.playedThisTurn = 0;
  if (combat.ward > 0) combat.playerBlock += combat.ward;
  drawCards(run, combat, HAND_SIZE);
  log(combat, `Turn ${combat.turn}.`);
  return { ok: true, events: combat.events };
}

function checkCombatEnd(run, combat) {
  if (run.hp <= 0) {
    run.hp = 0;
    combat.over = true; combat.won = false;
    log(combat, 'You fall. The ash takes another warden.');
  } else if (combat.enemies.every((e) => e.dead)) {
    combat.over = true; combat.won = true;
    log(combat, 'Victory. The way onward opens.');
  }
}
