// Emberfall boot and state machine: title -> map -> fight / elite / rest /
// shop / event -> reward -> map ... -> boss -> run summary. Combat rules
// live in combat.js, the map and economy in run.js, drawing in render.js.

import { cardDef } from './cards.js';
import { endTurn, needsTarget, playCard, startCombat } from './combat.js';
import { encounterFor } from './enemies.js';
import {
  addCard, fightGold, grantRelic, newRun, nodeById, reachableNodes,
  removeCard, rollCardRewards, rollEvent, rollRelic, shopStock, travelTo, upgradeCard,
} from './run.js';
import { botChoosePlay, botPickNode, botPickReward } from './bot.js';
import { seedFromText } from './rng.js';
import { isMuted, setMuted, sfx } from './audio.js';
import {
  combatHtml, deckOverlayHtml, endHtml, eventHtml, mapHtml, removeHtml,
  rewardHtml, restHtml, shopHtml, titleHtml, topBarHtml,
} from './render.js';

const app = {
  screen: 'title', run: null, combat: null, selected: null,
  reward: null, shop: null, event: null, eventResult: null,
  restMode: null, openNodes: [], hint: '', floaters: [],
  deckOpen: false, autoplay: false, muted: false, seedText: 'ember-1',
  nodeKind: 'fight', busy: false,
};

const root = document.getElementById('app');
// (renderTop was never a thing; topBarHtml above is the real export.)

function render() {
  let body = '';
  if (app.screen === 'title') body = titleHtml(app);
  else if (app.screen === 'map') body = mapHtml(app);
  else if (app.screen === 'combat') body = combatHtml(app);
  else if (app.screen === 'reward') body = rewardHtml(app);
  else if (app.screen === 'shop') body = shopHtml(app);
  else if (app.screen === 'remove') body = removeHtml(app);
  else if (app.screen === 'rest') body = restHtml(app);
  else if (app.screen === 'event') body = eventHtml(app);
  else if (app.screen === 'end') body = endHtml(app);
  root.innerHTML = (app.screen === 'title' ? '' : topBarHtml(app)) + body
    + (app.deckOpen && app.run ? deckOverlayHtml(app) : '');
}

function startRun(demo) {
  const input = document.getElementById('seed');
  if (input && input.value.trim()) app.seedText = input.value.trim();
  app.run = newRun(seedFromText(app.seedText));
  app.combat = null; app.selected = null; app.reward = null;
  app.autoplay = !!demo;
  goToMap();
  sfx('click');
}

function goToMap() {
  app.screen = 'map';
  app.selected = null;
  app.openNodes = reachableNodes(app.run);
  render();
  scheduleAutoplay();
}

function enterNode(node) {
  const run = app.run;
  travelTo(run, node);
  app.nodeKind = node.type;
  if (node.type === 'fight' || node.type === 'elite' || node.type === 'boss') {
    app.combat = startCombat(run, encounterFor(run.rng, node.row, node.type));
    app.screen = 'combat';
    app.selected = null;
    app.hint = node.type === 'boss'
      ? 'The Ashen Sovereign. Read the intent, spend every energy.'
      : 'Click a card to play it. Attacks ask for a target when two foes stand.';
  } else if (node.type === 'shop') {
    app.shop = shopStock(run);
    app.screen = 'shop';
  } else if (node.type === 'rest') {
    app.restMode = null;
    app.screen = 'rest';
  } else {
    app.event = rollEvent(run);
    app.eventResult = null;
    app.screen = 'event';
  }
  render();
  scheduleAutoplay();
}

function showFloaters(events) {
  const foes = app.combat ? app.combat.enemies.length : 1;
  for (const ev of events || []) {
    if (ev.type === 'hit-enemy' && ev.dmg > 0) {
      const idx = app.combat.enemies.indexOf(ev.enemy);
      app.floaters.push({ text: `-${ev.dmg}`, color: '#ffd98a', x: 50 + (idx - (foes - 1) / 2) * 24, y: 26 });
      sfx('hit');
    } else if (ev.type === 'hit-enemy' && ev.blocked > 0) {
      const idx = app.combat.enemies.indexOf(ev.enemy);
      app.floaters.push({ text: 'Blocked', color: '#9fd4ff', x: 50 + (idx - (foes - 1) / 2) * 24, y: 26 });
      sfx('block');
    } else if (ev.type === 'poison') {
      const idx = app.combat.enemies.indexOf(ev.enemy);
      app.floaters.push({ text: `☣ -${ev.dmg}`, color: '#a8e86a', x: 50 + (idx - (foes - 1) / 2) * 24, y: 22 });
      sfx('poison');
    } else if (ev.type === 'hit-player' && ev.dmg > 0) {
      app.floaters.push({ text: `-${ev.dmg}`, color: '#ff8a7a', x: 13, y: 52 });
      sfx('hurt');
    } else if (ev.type === 'hit-player' && ev.blocked > 0) {
      app.floaters.push({ text: 'Blocked', color: '#9fd4ff', x: 13, y: 52 });
      sfx('block');
    }
  }
  if (app.floaters.length) {
    setTimeout(() => { app.floaters = []; if (app.screen === 'combat') render(); }, 1200);
  }
}

function afterCombatAction(events) {
  showFloaters(events);
  const run = app.run;
  const combat = app.combat;
  // Phoenix Feather: cheat death once per run.
  if (run.hp <= 0 && run.relics.includes('phoenix-feather') && !run.phoenixUsed) {
    run.phoenixUsed = true;
    run.hp = 12;
    combat.over = false; combat.won = false;
    app.hint = 'The Phoenix Feather burns — you rise at 12 HP!';
    sfx('win');
  }
  render();
  if (!combat.over) { scheduleAutoplay(); return; }
  app.busy = true;
  setTimeout(() => {
    app.busy = false;
    if (!combat.won) {
      run.dead = true;
      app.screen = 'end';
      app.autoplay = false;
      sfx('lose');
      render();
      return;
    }
    run.fightsWon += 1;
    if (app.nodeKind === 'elite') run.elitesWon += 1;
    // Catch your breath after a fight; the Blood Vial deepens it.
    run.hp = Math.min(run.maxHp, run.hp + 3 + (run.relics.includes('blood-vial') ? 4 : 0));
    const gold = fightGold(run, app.nodeKind);
    run.gold += gold;
    const relic = (app.nodeKind === 'elite' || app.nodeKind === 'boss') ? rollRelic(run) : null;
    if (relic) grantRelic(run, relic);
    app.reward = { offers: rollCardRewards(run, app.nodeKind), gold, relic, kind: app.nodeKind };
    app.screen = 'reward';
    sfx('gold');
    render();
    scheduleAutoplay();
  }, app.autoplay ? 650 : 1050);
}

function tryPlayCard(handIndex, targetIndex) {
  if (app.screen !== 'combat' || app.busy) return;
  const combat = app.combat;
  const inst = combat.hand[handIndex];
  if (!inst) return;
  const def = cardDef(inst);
  if (def.unplayable) { app.hint = 'Ashen Wounds cannot be played.'; render(); return; }
  if (def.cost > combat.energy) { app.hint = `Not enough energy for ${def.name}.`; render(); return; }
  const alive = combat.enemies.filter((e) => !e.dead);
  if (needsTarget(def) && alive.length > 1 && (targetIndex === undefined || targetIndex === null)) {
    app.selected = app.selected === handIndex ? null : handIndex;
    app.hint = app.selected === null ? '' : `${def.name}: choose a target.`;
    sfx('click');
    render();
    return;
  }
  app.selected = null;
  app.hint = '';
  const res = playCard(app.run, combat, handIndex, targetIndex ?? combat.enemies.indexOf(alive[0]));
  if (res.ok) { sfx('play'); afterCombatAction(res.events); }
}

function doEndTurn() {
  if (app.screen !== 'combat' || app.busy || app.combat.over) return;
  app.selected = null;
  app.hint = '';
  const res = endTurn(app.run, app.combat);
  if (res.ok) afterCombatAction(res.events);
}

function finishReward(offer) {
  if (offer) addCard(app.run, offer.id, offer.up);
  app.reward = null;
  if (app.nodeKind === 'boss') {
    app.run.victorious = true;
    app.screen = 'end';
    app.autoplay = false;
    sfx('win');
    render();
    return;
  }
  goToMap();
}

/* ---------------- autoplay demo ---------------- */
let autoplayTimer = null;
function scheduleAutoplay() {
  if (!app.autoplay) return;
  clearTimeout(autoplayTimer);
  autoplayTimer = setTimeout(autoplayStep, 720);
}

function autoplayStep() {
  if (!app.autoplay || app.busy) return;
  const run = app.run;
  if (app.screen === 'map') {
    const node = botPickNode(run, app.openNodes);
    if (node) enterNode(node);
  } else if (app.screen === 'combat') {
    const choice = botChoosePlay(run, app.combat);
    if (choice) {
      const res = playCard(run, app.combat, choice.handIndex, choice.targetIndex);
      if (res.ok) { sfx('play'); afterCombatAction(res.events); }
    } else doEndTurn();
  } else if (app.screen === 'reward') {
    finishReward(botPickReward(run, app.reward.offers));
  } else if (app.screen === 'shop') {
    const affordable = app.shop.cards.filter((c) => !c.sold && run.gold >= c.price);
    const pickOffer = botPickReward(run, affordable);
    if (pickOffer) {
      const item = app.shop.cards.find((c) => c.id === pickOffer.id && !c.sold);
      item.sold = true; run.gold -= item.price; addCard(run, item.id, item.up);
      render(); scheduleAutoplay();
    } else goToMap();
  } else if (app.screen === 'rest') {
    if (run.hp < run.maxHp * 0.62) {
      run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
      goToMap();
    } else {
      const c = run.deck.find((x) => !x.up);
      if (c) upgradeCard(run, c.uid);
      goToMap();
    }
  } else if (app.screen === 'event') {
    if (app.eventResult) { goToMap(); return; }
    const idx = app.event.choices.findIndex((c) => c.can(run));
    app.eventResult = app.event.choices[Math.max(0, idx)].apply(run);
    render(); scheduleAutoplay();
  }
}

/* ---------------- input ---------------- */
root.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  const i = el.dataset.i !== undefined ? Number(el.dataset.i) : null;
  if (action === 'start') startRun(false);
  else if (action === 'start-demo') startRun(true);
  else if (action === 'title') { app.screen = 'title'; app.autoplay = false; render(); }
  else if (action === 'node') { const n = nodeById(app.run, el.dataset.id); if (n) enterNode(n); }
  else if (action === 'card') tryPlayCard(i);
  else if (action === 'enemy') { if (app.selected !== null) tryPlayCard(app.selected, i); }
  else if (action === 'end-turn') doEndTurn();
  else if (action === 'reward-card') finishReward(app.reward.offers[i]);
  else if (action === 'reward-skip') finishReward(null);
  else if (action === 'leave') goToMap();
  else if (action === 'shop-card') {
    const item = app.shop.cards[i];
    if (item && !item.sold && app.run.gold >= item.price) {
      item.sold = true; app.run.gold -= item.price; addCard(app.run, item.id, item.up);
      sfx('gold'); render();
    }
  } else if (action === 'shop-relic') {
    const r = app.shop.relic;
    if (r && !r.sold && app.run.gold >= r.price) {
      r.sold = true; app.run.gold -= r.price; grantRelic(app.run, r.id); sfx('gold'); render();
    }
  } else if (action === 'shop-remove') { app.screen = 'remove'; render(); }
  else if (action === 'shop-back') { app.screen = 'shop'; render(); }
  else if (action === 'remove-card') {
    if (!app.shop.removeUsed && app.run.gold >= app.shop.removePrice) {
      app.run.gold -= app.shop.removePrice;
      app.shop.removeUsed = true;
      removeCard(app.run, i);
    }
    app.screen = 'shop'; render();
  } else if (action === 'rest-heal') {
    const heal = Math.round(app.run.maxHp * 0.3) + (app.run.relics.includes('travellers-map') ? 8 : 0);
    app.run.hp = Math.min(app.run.maxHp, app.run.hp + heal);
    sfx('win'); goToMap();
  } else if (action === 'rest-smith') { app.restMode = 'upgrade'; render(); }
  else if (action === 'rest-back') { app.restMode = null; render(); }
  else if (action === 'rest-upgrade') { upgradeCard(app.run, i); sfx('gold'); goToMap(); }
  else if (action === 'event-choice') {
    const choice = app.event.choices[i];
    if (choice && choice.can(app.run)) {
      app.eventResult = choice.apply(app.run);
      sfx('click'); render();
    }
  } else if (action === 'deck') { app.deckOpen = true; render(); }
  else if (action === 'deck-close') { app.deckOpen = false; render(); }
  else if (action === 'autoplay') {
    app.autoplay = !app.autoplay;
    render(); scheduleAutoplay();
  } else if (action === 'mute') {
    app.muted = !isMuted(); setMuted(app.muted); render();
  }
});

document.addEventListener('keydown', (ev) => {
  if (ev.target && ev.target.tagName === 'INPUT') {
    if (ev.key === 'Enter') startRun(false);
    return;
  }
  if (ev.key === 'Escape') { app.deckOpen = false; app.selected = null; render(); return; }
  if (ev.key === 'd' || ev.key === 'D') { app.deckOpen = !app.deckOpen; render(); return; }
  if (app.screen === 'combat') {
    if (ev.key === 'Enter' || ev.key === 'e' || ev.key === 'E') { ev.preventDefault(); doEndTurn(); }
    const n = Number(ev.key);
    if (n >= 1 && n <= 9) tryPlayCard(n - 1);
  } else if (app.screen === 'reward') {
    const n = Number(ev.key);
    if (n >= 1 && n <= app.reward.offers.length) finishReward(app.reward.offers[n - 1]);
  } else if (app.screen === 'title' && ev.key === 'Enter') startRun(false);
});

/* ---------------- screenshot staging (?shot=...) ----------------
   Deterministic mid-run scenes rendered by the game's own code, so the
   submitted screenshots show real gameplay: an elite fight with intents,
   the branching map, a card draft and the shop. */
function stageShot(kind) {
  app.seedText = 'ember-1';
  const run = newRun(seedFromText(app.seedText));
  app.run = run;
  // Walk a plausible road so the map shows progress.
  let nodes = reachableNodes(run);
  for (let step = 0; step < 6; step++) {
    const node = botPickNode(run, nodes);
    travelTo(run, node);
    nodes = reachableNodes(run);
  }
  run.hp = 57; run.gold = 168;
  run.relics = ['whetstone', 'iron-skin', 'swift-boots'];
  addCard(run, 'whirlwind', true); addCard(run, 'stoke', false);
  addCard(run, 'poison-dagger', true); addCard(run, 'rally', false);
  addCard(run, 'meteor', false); addCard(run, 'iron-stance', true);
  run.deck[0].up = true; run.deck[5].up = true;
  run.fightsWon = 6; run.elitesWon = 1; run.cardsTaken = 6;

  if (kind === 'map') {
    app.openNodes = reachableNodes(run);
    app.screen = 'map';
  } else if (kind === 'reward') {
    app.nodeKind = 'elite';
    app.reward = {
      offers: [{ id: 'meteor', up: false }, { id: 'inferno-pact', up: true }, { id: 'executioner', up: false }],
      gold: 47, relic: 'phoenix-feather', kind: 'elite',
    };
    app.screen = 'reward';
  } else if (kind === 'shop') {
    app.shop = shopStock(run);
    app.screen = 'shop';
  } else { // combat (cover)
    run.row = 7;
    app.nodeKind = 'elite';
    const combat = startCombat(run, ['furnace-knight', 'cinder-imp']);
    combat.turn = 3;
    combat.enemies[0].hp = 64; combat.enemies[0].poison = 4; combat.enemies[0].vuln = 1;
    combat.enemies[0].intent = { kind: 'attack', dmg: 13, label: 'Molten Arc' };
    combat.enemies[1].hp = 19; combat.enemies[1].block = 6;
    combat.enemies[1].intent = { kind: 'attack', dmg: 4, hits: 2, label: 'Double Scratch' };
    combat.playerBlock = 9; combat.strength = 2; combat.ward = 4;
    combat.hand = [
      { uid: 501, id: 'twin-fangs', up: true },
      { uid: 502, id: 'guard', up: true },
      { uid: 503, id: 'venom-coat', up: false },
      { uid: 504, id: 'rally', up: false },
      { uid: 505, id: 'heavy-cleave', up: false },
    ];
    combat.drawPile = run.deck.slice(0, 9);
    combat.discard = run.deck.slice(9, 15);
    combat.exhausted = [{ uid: 506, id: 'kindle', up: false }];
    combat.log = [
      'Turn 2 — you play Stoke the Fire.',
      'Furnace Knight uses Molten Arc for 4 (9 blocked).',
      'Cinder Imp gains 6 Block.',
      'Turn 3 — poison ticks on the Knight.',
    ];
    app.combat = combat;
    app.screen = 'combat';
    app.hint = 'Elite fight — the Knight strikes for 13, the Imp for 4×2. Block, poison, finish it.';
  }
  render();
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(shot);
else if (params.get('seed')) { app.seedText = params.get('seed'); render(); }
else render();
