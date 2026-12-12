// Rendering: every screen is an HTML string built from game state.
// main.js owns the state and the click handling (data-action attributes);
// this file only decides what the player sees.

import { RARITY_COLORS, TYPE_COLORS, cardDef } from './cards.js';
import { intentText } from './combat.js';
import { MAP_ROWS, NODE_INFO, RELICS } from './run.js';
import { cardArt, creatureArt } from './art.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function cardHtml(inst, opts) {
  const o = opts || {};
  const def = cardDef(inst);
  const cls = ['card', o.small ? 'small' : '', o.playable ? 'playable' : '',
    o.unplayable ? 'unplayable' : '', o.selected ? 'selected' : '', o.sold ? 'sold' : ''].join(' ');
  const style = `--rarity:${RARITY_COLORS[def.rarity]};--type:${TYPE_COLORS[def.type]};${o.style || ''}`;
  return `<div class="${cls}" style="${style}" ${o.action ? `data-action="${o.action}" data-i="${o.index}"` : ''} title="${esc(def.name)} — ${esc(def.text)}">
    <div class="cost">${def.unplayable ? '—' : def.cost}</div>
    ${o.key ? `<div class="keyhint">${o.key}</div>` : ''}
    <div class="cname">${esc(def.name)}${inst.up ? '+' : ''}</div>
    <div class="cart">${cardArt(def.art, TYPE_COLORS[def.type] === '#b8433a' ? '#ff9a7a' : TYPE_COLORS[def.type] === '#3a6ea8' ? '#9fd4ff' : '#d8b8f0')}</div>
    <div><span class="ctype">${def.type}</span></div>
    <div class="ctext">${esc(def.text)}</div>
    ${o.price !== undefined ? `<div class="price">◈ ${o.price} gold</div>` : ''}
  </div>`;
}

export function topBarHtml(app) {
  const run = app.run;
  if (!run) return '';
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) =>
    `<div class="relic" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${RELICS[id].icon}</div>`).join('');
  return `<div class="topbar">
    <div class="logo">EMBERFALL</div>
    <div class="stat">♥ <b>${run.hp}</b>/${run.maxHp}</div>
    <div class="hpbar"><div style="width:${hpPct}%"></div><span>${run.hp} / ${run.maxHp} HP</span></div>
    <div class="stat">◈ <b>${run.gold}</b> gold</div>
    <div class="stat">Floor <b>${Math.max(1, run.row + 1)}</b>/${MAP_ROWS}</div>
    <div class="stat">Deck <b>${run.deck.length}</b> cards</div>
    <div class="relics">${relics}</div>
    <button class="topbtn" data-action="deck">Deck (D)</button>
    <button class="topbtn" data-action="autoplay">${app.autoplay ? '■ Stop demo' : '▶ Autoplay demo'}</button>
    <button class="topbtn" data-action="mute">${app.muted ? '🔇' : '🔊'}</button>
  </div>`;
}

function chipsHtml(e) {
  const chips = [];
  if (e.block > 0) chips.push(`<span class="chip block">🛡 ${e.block} Block</span>`);
  if (e.poison > 0) chips.push(`<span class="chip poison">☣ ${e.poison} Poison</span>`);
  if (e.weak > 0) chips.push(`<span class="chip weak">Weak ${e.weak}</span>`);
  if (e.vuln > 0) chips.push(`<span class="chip vuln">Vulnerable ${e.vuln}</span>`);
  if (e.strength > 0) chips.push(`<span class="chip str">+${e.strength} Strength</span>`);
  return `<div class="chips">${chips.join('')}</div>`;
}

export function combatHtml(app) {
  const { run, combat } = app;
  const foes = combat.enemies.map((e, i) => {
    const pct = Math.max(0, Math.round((e.hp / e.maxHp) * 100));
    const size = e.boss ? 212 : e.elite ? 192 : 164;
    return `<div class="enemy ${e.dead ? 'dead' : ''} ${app.selected !== null && !e.dead ? 'targetable' : ''}" data-action="enemy" data-i="${i}">
      ${e.dead ? '<div class="intent">✝ fallen</div>' : `<div class="intent" title="Intent: ${esc(e.intent.label)}">${intentText(e)}<small>${esc(e.intent.label)}</small></div>`}
      <div class="body">${creatureArt(e.shape, e.hue, size)}</div>
      <div class="ename">${esc(e.name)}${e.elite ? ' ★' : ''}</div>
      <div class="ehp"><div style="width:${pct}%"></div><span>${e.hp} / ${e.maxHp} HP</span></div>
      ${chipsHtml(e)}
    </div>`;
  }).join('');

  const heroChips = [];
  if (combat.playerBlock > 0) heroChips.push(`<span class="chip block">🛡 ${combat.playerBlock} Block</span>`);
  if (combat.playerWeak > 0) heroChips.push(`<span class="chip weak">Weak ${combat.playerWeak}</span>`);
  if (combat.playerVuln > 0) heroChips.push(`<span class="chip vuln">Vulnerable ${combat.playerVuln}</span>`);
  if (combat.strength > 0) heroChips.push(`<span class="chip str">+${combat.strength} Strength</span>`);
  const powers = [];
  if (combat.thorns) powers.push(`Thornmail ${combat.thorns}`);
  if (combat.ward) powers.push(`Ember Heart ${combat.ward}`);
  if (combat.emberFang) powers.push(`Inferno Pact ${combat.emberFang}`);
  if (combat.retainBlock) powers.push('Bulwark Oath');

  const hand = combat.hand.map((inst, i) => {
    const def = cardDef(inst);
    const playable = !def.unplayable && def.cost <= combat.energy && !combat.over;
    const n = combat.hand.length;
    const rot = n > 1 ? (i - (n - 1) / 2) * 3.2 : 0;
    const lift = n > 1 ? Math.abs(i - (n - 1) / 2) * 5 : 0;
    return cardHtml(inst, {
      action: 'card', index: i, key: i + 1, playable, unplayable: !playable,
      selected: app.selected === i,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
    });
  }).join('');

  const orbs = [0, 1, 2].map((i) =>
    `<div class="orb ${i < combat.energy ? '' : 'spent'}"></div>`).join('')
    + (combat.energy > 3 ? `<div class="orb"></div>` : '');

  const floaters = app.floaters.map((f) =>
    `<div class="floater" style="left:${f.x}%;top:${f.y}%;color:${f.color}">${esc(f.text)}</div>`).join('');

  return `<div class="arena">
    ${floaters}
    <div class="foes">${foes}</div>
    <div class="hero-row">
      <div class="hero">
        <div class="body">${creatureArt('warden', 210, 98)}</div>
        <div class="ename">The Ash Warden</div>
        <div class="chips">${heroChips.join('')}</div>
        <div class="powers">${powers.length ? '✦ ' + powers.join(' · ') : ''}</div>
      </div>
      <div style="flex:1">
        <div class="turnbanner">TURN ${combat.turn} ${combat.enemies.some((e) => e.boss) ? '· BOSS FIGHT' : combat.enemies.some((e) => e.elite) ? '· ELITE FIGHT' : ''}</div>
        <div class="log">${combat.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('')}</div>
        <div class="hintline">${esc(app.hint || '')}</div>
      </div>
    </div>
    <div class="handbar">
      <div class="energy"><div class="orbs">${orbs}</div><div class="elabel">${combat.energy} ENERGY</div></div>
      <div class="hand">${hand || '<div style="color:#b8a4d0;padding-bottom:80px">Hand empty</div>'}</div>
      <div class="piles">
        <div class="pile" title="Draw pile"><b>${combat.drawPile.length}</b><span>Draw</span></div>
        <div class="pile" title="Discard pile"><b>${combat.discard.length}</b><span>Discard</span></div>
        <div class="pile" title="Exhausted this combat"><b>${combat.exhausted.length}</b><span>Exhaust</span></div>
      </div>
      <button class="bigbtn endturn" data-action="end-turn">End Turn ⏎</button>
    </div>
  </div>`;
}

export function mapHtml(app) {
  const run = app.run;
  const open = new Set(app.openNodes.map((n) => n.id));
  const visited = new Set(run.visited);
  const pos = (n) => ({ x: n.x * 100, y: 94 - (n.row / (MAP_ROWS - 1)) * 88 });
  let paths = '';
  for (const row of run.map) for (const n of row) {
    const a = pos(n);
    for (const nextId of n.next) {
      const target = run.map[n.row + 1].find((x) => x.id === nextId);
      if (!target) continue;
      const b = pos(target);
      const lit = visited.has(n.id) && (visited.has(nextId) || open.has(nextId));
      paths += `<line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%" stroke="${lit ? '#ffb45e' : '#5a4070'}" stroke-width="${lit ? 3 : 2}" stroke-dasharray="${lit ? '' : '5 6'}" opacity="${lit ? 0.95 : 0.55}"/>`;
    }
  }
  const nodes = run.map.flat().map((n) => {
    const p = pos(n);
    const info = NODE_INFO[n.type];
    const cls = ['mapnode', n.type === 'boss' ? 'boss' : '',
      visited.has(n.id) ? 'visited' : '', run.nodeId === n.id ? 'here' : '',
      open.has(n.id) ? 'open' : 'locked'].join(' ');
    return `<button class="${cls}" style="left:${p.x}%;top:${p.y}%;--nc:${info.color}"
      ${open.has(n.id) ? `data-action="node" data-id="${n.id}"` : ''}
      title="Floor ${n.row + 1}: ${info.label}">${visited.has(n.id) && run.nodeId !== n.id ? '✓' : info.icon}</button>`;
  }).join('');
  const legend = Object.values(NODE_INFO).map((i) =>
    `<span><b style="color:${i.color}">${i.icon}</b> ${i.label}</span>`).join('');
  return `<div class="screen" style="justify-content:flex-start;padding-top:8px">
    <div class="maphead"><h2 class="screen-title">Choose your road</h2>
    <span style="color:#d8c8f0">Every path ends at the Ashen Sovereign. Glowing rooms are open.</span></div>
    <div class="mapwrap"><svg class="paths">${paths}</svg>${nodes}</div>
    <div class="legend">${legend}</div>
  </div>`;
}

export function titleHtml(app) {
  return `<div class="screen">
    <div style="font-size:15px;letter-spacing:5px;color:#b48ce8;font-weight:800">A ROGUELIKE DECKBUILDER</div>
    <h1 class="title">EMBERFALL</h1>
    <p class="subtitle">The ash is falling and the Sovereign waits at the top of the road.
      Build your deck fight by fight — draft cards, rest, trade, and read every enemy's
      intent before it lands. One run, fifteen floors, no second chances.</p>
    <div class="howto">
      <div><b>⚔ Fight with intent</b>Enemies telegraph their next move. Spend 3 energy a turn on attacks, block, poison and powers.</div>
      <div><b>◈ Draft your deck</b>Pick 1 of 3 cards after every fight. Thin it at shops, upgrade it at rest sites.</div>
      <div><b>♛ Climb the map</b>Choose your road through elites, events and shops to the Ashen Sovereign.</div>
    </div>
    <div style="display:flex;gap:14px;align-items:center">
      <button class="bigbtn" data-action="start">▶ Begin the climb</button>
      <button class="ghostbtn" data-action="start-demo">▶ Watch autoplay demo</button>
    </div>
    <div class="seedrow"><label for="seed">Seed</label>
      <input id="seed" value="${esc(app.seedText)}" maxlength="24" />
      <span>Same seed = same map, same shuffles. Keys: 1–9 play card · Enter end turn · D deck</span>
    </div>
  </div>`;
}

export function rewardHtml(app) {
  const r = app.reward;
  const cards = r.offers.map((offer, i) =>
    cardHtml(offer, { action: 'reward-card', index: i, playable: true, key: i + 1 })).join('');
  return `<div class="screen">
    <h2 class="screen-title">${r.kind === 'boss' ? 'The Sovereign falls!' : r.kind === 'elite' ? 'Elite slain!' : 'Victory!'}</h2>
    <p class="subtitle">You gain <b style="color:#ffd98a">◈ ${r.gold} gold</b>${r.relic ? ` and the relic <b style="color:#ffd98a">${RELICS[r.relic].icon} ${esc(RELICS[r.relic].name)}</b> — ${esc(RELICS[r.relic].text)}` : ''}.
      Draft one card into your deck, or skip to keep it lean.</p>
    <div class="choices">${cards}</div>
    <button class="ghostbtn" data-action="reward-skip">Skip — take no card</button>
  </div>`;
}

export function shopHtml(app) {
  const shop = app.shop;
  const cards = shop.cards.map((c, i) =>
    cardHtml(c, { action: 'shop-card', index: i, small: true, price: c.price, sold: c.sold,
      playable: !c.sold && app.run.gold >= c.price, unplayable: app.run.gold < c.price })).join('');
  const relicBtn = shop.relic
    ? `<button class="optionbtn" data-action="shop-relic" ${shop.relic.sold || app.run.gold < shop.relic.price ? 'disabled' : ''}>
        ${RELICS[shop.relic.id].icon} ${esc(RELICS[shop.relic.id].name)} — ◈ ${shop.relic.price}
        <small>${esc(RELICS[shop.relic.id].text)}${shop.relic.sold ? ' · SOLD' : ''}</small></button>` : '';
  return `<div class="screen" style="justify-content:flex-start;padding-top:10px">
    <h2 class="screen-title">◈ The Ash Merchant</h2>
    <p class="subtitle">"Cards for the climb, warden. You have <b style="color:#ffd98a">◈ ${app.run.gold} gold</b>."</p>
    <div class="shoprow">${cards}</div>
    <div class="panel" style="width:min(680px,94vw);padding:6px 20px 18px">
      ${relicBtn}
      <button class="optionbtn" data-action="shop-remove" ${shop.removeUsed || app.run.gold < shop.removePrice ? 'disabled' : ''}>
        ✂ Remove a card from your deck — ◈ ${shop.removePrice}
        <small>A leaner deck draws its best cards more often.${shop.removeUsed ? ' · USED' : ''}</small></button>
      <button class="optionbtn" data-action="leave">Leave the shop<small>Back to the map.</small></button>
    </div>
  </div>`;
}

export function restHtml(app) {
  const heal = Math.round(app.run.maxHp * 0.3) + (app.run.relics.includes('travellers-map') ? 8 : 0);
  if (app.restMode === 'upgrade') {
    const cards = app.run.deck.filter((c) => !c.up).map((c) =>
      cardHtml(c, { action: 'rest-upgrade', index: c.uid, small: true, playable: true })).join('');
    return `<div class="screen" style="justify-content:flex-start;padding-top:10px">
      <h2 class="screen-title">✦ Upgrade a card</h2>
      <p class="subtitle">Hone one card at the fire. Upgraded cards gain a + and stronger numbers.</p>
      <div class="deckgrid">${cards}</div>
      <button class="ghostbtn" data-action="rest-back">Back</button>
    </div>`;
  }
  return `<div class="screen">
    <div style="font-size:54px">✦</div>
    <h2 class="screen-title">A quiet campfire</h2>
    <p class="subtitle">For a moment the ash stops falling. HP ${app.run.hp}/${app.run.maxHp} · Floor ${app.run.row + 1} of ${MAP_ROWS}.</p>
    <div class="panel" style="width:min(620px,94vw);padding:6px 20px 18px">
      <button class="optionbtn" data-action="rest-heal">♥ Rest — heal ${heal} HP<small>Wake ready for the road ahead.</small></button>
      <button class="optionbtn" data-action="rest-smith">⚒ Smith — upgrade a card<small>Trade rest for a sharper deck.</small></button>
    </div>
  </div>`;
}

export function eventHtml(app) {
  const ev = app.event;
  if (app.eventResult) {
    return `<div class="screen"><div class="panel" style="width:min(640px,94vw)">
      <h2 class="screen-title">${esc(ev.title)}</h2>
      <p class="subtitle" style="margin:14px auto">${esc(app.eventResult)}</p>
      <div style="text-align:center"><button class="bigbtn" data-action="leave">Continue</button></div>
    </div></div>`;
  }
  const choices = ev.choices.map((c, i) =>
    `<button class="optionbtn" data-action="event-choice" data-i="${i}" ${c.can(app.run) ? '' : 'disabled'}>${esc(c.label)}</button>`).join('');
  return `<div class="screen"><div class="panel" style="width:min(640px,94vw)">
    <div style="font-size:40px;text-align:center;color:#b48ce8">?</div>
    <h2 class="screen-title">${esc(ev.title)}</h2>
    <p class="subtitle" style="margin:12px auto">${esc(ev.body)}</p>
    ${choices}
  </div></div>`;
}

export function removeHtml(app) {
  const cards = app.run.deck.map((c) =>
    cardHtml(c, { action: 'remove-card', index: c.uid, small: true, playable: true })).join('');
  return `<div class="screen" style="justify-content:flex-start;padding-top:10px">
    <h2 class="screen-title">✂ Remove one card</h2>
    <p class="subtitle">The merchant's shears wait. This cannot be undone.</p>
    <div class="deckgrid">${cards}</div>
    <button class="ghostbtn" data-action="shop-back">Back to shop</button>
  </div>`;
}

export function endHtml(app) {
  const run = app.run;
  const won = run.victorious;
  const deckList = run.deck.map((c) => {
    const d = cardDef(c);
    return `${d.name}${c.up ? '+' : ''}`;
  }).join(' · ');
  return `<div class="screen">
    <div style="font-size:60px">${won ? '♛' : '✝'}</div>
    <h1 class="title" style="font-size:48px">${won ? 'THE ASH LIFTS' : 'THE ASH TAKES YOU'}</h1>
    <p class="subtitle">${won
      ? 'The Ashen Sovereign crumbles, and for the first time in a century the sky is only sky. Your deck did this.'
      : `You fell on floor ${run.row + 1}. The road remembers wardens who almost made it.`}</p>
    <div class="panel"><div class="summarygrid">
      <span>Floors cleared</span><b>${run.visited.length} / ${MAP_ROWS}</b>
      <span>Fights won</span><b>${run.fightsWon} (${run.elitesWon} elites)</b>
      <span>Cards drafted</span><b>${run.cardsTaken}</b>
      <span>Final deck</span><b>${run.deck.length} cards</b>
      <span>Relics</span><b>${run.relics.length ? run.relics.map((id) => RELICS[id].name).join(', ') : 'none'}</b>
      <span>Seed</span><b>${esc(app.seedText)}</b>
    </div>
    <p style="margin-top:14px;color:#cbb8dd;font-size:13.5px;line-height:1.55;max-width:640px"><b style="color:#ffb45e">Your deck:</b> ${esc(deckList)}</p></div>
    <div style="display:flex;gap:14px">
      <button class="bigbtn" data-action="start">▶ New run</button>
      <button class="ghostbtn" data-action="title">Title screen</button>
    </div>
  </div>`;
}

export function deckOverlayHtml(app) {
  const sorted = app.run.deck.slice().sort((a, b) => cardDef(a).cost - cardDef(b).cost || a.id.localeCompare(b.id));
  const cards = sorted.map((c) => cardHtml(c, { small: true })).join('');
  return `<div class="overlay" data-action="deck-close"><div class="panel">
    <h2 class="screen-title">Your deck — ${app.run.deck.length} cards</h2>
    <div class="deckgrid">${cards}</div>
    <div style="text-align:center;margin-top:10px"><button class="ghostbtn" data-action="deck-close">Close (Esc)</button></div>
  </div></div>`;
}
