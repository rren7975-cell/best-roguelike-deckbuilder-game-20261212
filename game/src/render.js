// render.js — turns G into DOM. One render() rebuilds the current screen
// from state; combat consequences arrive via fxHandler (floating numbers,
// shakes, banners) queued during an action and flushed after the rebuild,
// so animations always land on the fresh elements. All clicks are
// data-action attributes handled in input.js.

import { KEYWORDS } from './config.js';
import { cardDef, cardFx, cardCost, cardName, cardText } from './cards.js';
import { HEROES } from './heroes.js';
import { RELIC_BY_ID, POTION_BY_ID } from './relics.js';
import { NODE_TYPES } from './map.js';
import { G, currentFloor, reachableIds, score, loadSave } from './state.js';
import { intentOf, canPlay } from './combat.js';
import { icon, cardArt, enemyArt, heroArt, backdrop } from './art.js';

export const UI = {
  selected: null,       // hand index awaiting a target
  overlay: null,        // deck|draw|discard|exhaust|help|pause|remove|upgrade
  heroPick: 'mara',
  seedInput: '',
  shotMode: false,      // screenshots: freeze ambient animation
};

const $ = (sel) => document.querySelector(sel);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- floating feedback ----------
let fxQueue = [];
export function fxHandler(type, data) {
  fxQueue.push({ type, data });
}
export function flushFx() {
  const queue = fxQueue;
  fxQueue = [];
  queue.forEach((item, i) => {
    setTimeout(() => showFx(item.type, item.data), UI.shotMode ? 0 : i * 130);
  });
}
function anchorEl(who) {
  if (who === 'hero') return $('.hero-slot');
  const idx = G.battle ? G.battle.enemies.indexOf(who) : -1;
  return idx >= 0 ? document.querySelectorAll('.enemy-slot')[idx] : null;
}
function showFx(type, data) {
  if (type === 'banner') return showBanner(data.text);
  if (type === 'play') return;
  const el = anchorEl(data.who);
  if (!el) return;
  const stage = $('#stage').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scale = stage.width / 1280;
  const x = (r.left - stage.left) / scale + r.width / scale / 2;
  const y = (r.top - stage.top) / scale + 30;
  const texts = {
    damage: [`-${data.amount}`, 'dmg'],
    blocked: ['Blocked', 'blocked'],
    heal: [`+${data.amount}`, 'heal'],
    block: [`+${data.amount} Block`, 'block'],
    buff: [data.text, 'buff'],
    debuff: ['Debuffed!', 'debuff'],
    death: ['Sunk!', 'death'],
    summon: ['Reinforcements!', 'buff'],
    enemyAct: [null, ''],
  };
  const [text, cls] = texts[type] || [null, ''];
  if (type === 'damage' || type === 'death') {
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
    burst(x, y + 60, type === 'death' ? '#ffd166' : '#ef476f');
  }
  if (!text) return;
  const div = document.createElement('div');
  div.className = `floater ${cls}`;
  div.textContent = text;
  div.style.left = `${x + (Math.random() * 36 - 18)}px`;
  div.style.top = `${y}px`;
  $('#floaters').appendChild(div);
  setTimeout(() => div.remove(), 1500);
}
function burst(x, y, color) {
  for (let i = 0; i < 12; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.style.background = color;
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    const ang = (i / 12) * Math.PI * 2;
    p.style.setProperty('--dx', `${Math.cos(ang) * (34 + Math.random() * 30)}px`);
    p.style.setProperty('--dy', `${Math.sin(ang) * (34 + Math.random() * 30) - 14}px`);
    $('#floaters').appendChild(p);
    setTimeout(() => p.remove(), 700);
  }
}
export function showBanner(text) {
  const b = $('#banner');
  b.textContent = text;
  b.classList.remove('show');
  void b.offsetWidth;
  b.classList.add('show');
}

// ---------- shared pieces ----------
export function cardHTML(inst, opts = {}) {
  const def = cardDef(inst);
  const fx = cardFx(inst);
  const cost = cardCost(inst);
  const playable = opts.playable !== false;
  const classes = ['card', `type-${def.type}`, `rarity-${def.rarity}`,
    playable ? '' : 'unplayable', opts.selected ? 'selected' : '',
    opts.small ? 'small' : '', opts.big ? 'big' : ''].join(' ');
  const kw = def.kw.map((k) => `<span class="kw" title="${esc(KEYWORDS[k] || '')}">${k}</span>`).join('');
  return `<div class="${classes}" ${opts.action ? `data-action="${opts.action}" data-index="${opts.index}"` : ''}
      style="${opts.style || ''}" title="${esc(cardName(inst))} — ${esc(cardText(inst))}">
    <div class="card-cost ${cost === 0 ? 'free' : ''}">${cost}</div>
    <div class="card-name">${esc(cardName(inst))}</div>
    <div class="card-artwrap">${cardArt(def.motif)}</div>
    <div class="card-type">${def.type}${def.target === 'all' ? ' · ALL' : ''}</div>
    <div class="card-text">${esc(cardText(inst))}</div>
    <div class="card-kw">${kw}</div>
    ${inst.up ? '<div class="card-up" title="Upgraded">+</div>' : ''}
    ${fx.innate ? '<div class="card-innate">Innate</div>' : ''}
  </div>`;
}

function hpBar(hp, maxHp, block = 0) {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div>
    <span class="hptext">${hp} / ${maxHp}</span>
    ${block > 0 ? `<span class="blockchip" title="Block">${icon('shield', 15)}${block}</span>` : ''}</div>`;
}

const STATUS_META = [
  ['str', 'STR', '#f4a259', 'Strength: +damage per attack hit'],
  ['dex', 'DEX', '#a7c957', 'Dexterity: +Block when you gain Block'],
  ['vuln', 'VULN', '#ef476f', KEYWORDS.Vulnerable],
  ['weak', 'WEAK', '#adb5bd', KEYWORDS.Weak],
  ['brine', 'BRINE', '#48cae4', KEYWORDS.Brine],
  ['ink', 'INK', '#b8b8ff', KEYWORDS.Ink],
];
function statusChips(unit) {
  const chips = STATUS_META
    .filter(([key]) => unit[key] > 0)
    .map(([key, label, color, tip]) =>
      `<span class="chip" style="--chip:${color}" title="${esc(tip)}">${label} ${unit[key]}</span>`)
    .join('');
  return chips ? `<div class="chips">${chips}</div>` : '';
}

function relicBar() {
  return `<div class="relicbar">${G.relics.map((id) => {
    const r = RELIC_BY_ID[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${icon(r.icon, 21)}</span>`;
  }).join('')}</div>`;
}

function potionBelt() {
  return `<div class="potions">${G.potions.map((id, i) => {
    if (!id) return '<span class="potion empty" title="Empty potion slot"></span>';
    const p = POTION_BY_ID[id];
    return `<button class="potion" data-action="potion" data-index="${i}"
      title="${esc(p.name)} — ${esc(p.text)}${G.screen === 'battle' ? ' (click to drink)' : ''}">${icon(p.icon, 20)}</button>`;
  }).join('')}</div>`;
}

function topBar() {
  if (!G.hero) return '';
  const floor = currentFloor();
  return `<div class="topbar">
    <div class="tb-hero"><span class="tb-name">${esc(G.hero.name)}</span>
      <span class="tb-title">${esc(G.hero.title)}</span></div>
    <div class="tb-hp">${icon('heart', 19)} ${G.hp}/${G.maxHp}</div>
    <div class="tb-gold">${icon('coin', 19)} ${G.gold}</div>
    <div class="tb-floor">${floor ? `Floor ${floor} / 16` : 'Harbour'}</div>
    ${relicBar()}
    ${potionBelt()}
    <div class="tb-seed" title="Run seed">Seed ${esc(G.seed)}</div>
    <button class="tb-btn" data-action="overlay" data-index="deck" title="View deck">${icon('deck', 20)} ${G.deck.length}</button>
    <button class="tb-btn" data-action="overlay" data-index="help" title="Help (?)">?</button>
    <button class="tb-btn" data-action="mute" title="Mute (M)">${icon(G.muted ? 'mute' : 'sound', 20)}</button>
  </div>`;
}

// ---------- screens ----------
function titleScreen() {
  const save = loadSave();
  const heroes = HEROES.map((h) => `
    <div class="hero-card ${UI.heroPick === h.id ? 'picked' : ''}" data-action="pick-hero" data-index="${h.id}"
         style="--hero:${h.color};--accent:${h.accent}">
      <div class="hero-card-art">${heroArt(h)}</div>
      <h3>${h.name}</h3><div class="hero-card-title">${h.title}</div>
      <div class="hero-card-hp">${icon('heart', 16)} ${h.hp} HP</div>
      <p>${h.blurb}</p>
      <div class="hero-passive"><b>${h.passiveName}:</b> ${h.passive}</div>
    </div>`).join('');
  return `${backdrop('title')}<div class="title-wrap">
    <h1 class="logo">SALT <span>&amp;</span> SIGILS</h1>
    <div class="tagline">Chart the Drowned Coast — a roguelike deckbuilder</div>
    <div class="hero-row">${heroes}</div>
    <div class="title-controls">
      <label class="seed-label">Seed <input id="seed-input" maxlength="24"
        placeholder="random" value="${esc(UI.seedInput)}"></label>
      <button class="btn primary big-btn" data-action="start-run">Set Sail</button>
      ${save ? `<button class="btn big-btn" data-action="continue-run">Continue Voyage (Floor ${save.stats.floors})</button>` : ''}
      <button class="btn big-btn" data-action="overlay" data-index="help">How to Play</button>
    </div>
    <div class="title-foot">15 chart rows · elites, harbours, chandlers and strange waters · one Hollow Lighthouse</div>
  </div>`;
}

function mapScreen() {
  const map = G.map;
  const reach = new Set(reachableIds());
  const pos = (n) => ({
    x: 110 + n.col * 115,
    y: n.type === 'boss' ? 94 : 692 - n.row * 38,
  });
  let lanes = '';
  for (const n of map.nodes) {
    for (const nextId of n.next) {
      const a = pos(n);
      const b = pos(map.byId[nextId]);
      const sailed = G.visited.includes(n.id) && G.visited.includes(nextId);
      const open = G.position === n.id && reach.has(nextId);
      lanes += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"
        class="lane ${sailed ? 'sailed' : ''} ${open ? 'open' : ''}"/>`;
    }
  }
  const nodes = map.nodes.map((n) => {
    const p = pos(n);
    const meta = NODE_TYPES[n.type];
    const cls = ['map-node', `node-${n.type}`,
      reach.has(n.id) ? 'reachable' : '',
      G.position === n.id ? 'current' : '',
      G.visited.includes(n.id) ? 'visited' : ''].join(' ');
    return `<button class="${cls}" style="left:${p.x}px;top:${p.y}px"
      ${reach.has(n.id) ? `data-action="enter-node" data-index="${n.id}"` : 'disabled'}
      title="${meta.label} — floor ${n.row + 1}">${icon(meta.icon, n.type === 'boss' ? 34 : 23)}
      ${G.visited.includes(n.id) && G.position !== n.id ? `<span class="node-check">${icon('check', 13)}</span>` : ''}
    </button>`;
  }).join('');
  const legend = Object.entries(NODE_TYPES).map(([type, meta]) =>
    `<div class="legend-row"><span class="legend-dot node-${type}">${icon(meta.icon, 17)}</span>${meta.label}</div>`).join('');
  return `${backdrop()}${topBar()}<div class="map-wrap">
    <svg class="map-lanes" viewBox="0 0 900 800">${lanes}</svg>
    ${nodes}
    <div class="map-side">
      <h2>The Drowned Coast</h2>
      <p>Choose a glowing node to sail there. Every lane leads, eventually, to the light.</p>
      ${legend}
      <div class="map-stats">
        <div>Deck <b>${G.deck.length}</b> cards</div>
        <div>Relics <b>${G.relics.length}</b></div>
        <div>Slain <b>${G.stats.slain}</b></div>
        <div>Score <b>${score()}</b></div>
      </div>
    </div>
  </div>`;
}

function intentBadge(enemy) {
  const move = intentOf(enemy);
  const map = {
    attack: ['sword', `${move.dmg + enemy.str}${move.hits > 1 ? `×${move.hits}` : ''}`,
      `Attacks for ${move.dmg + enemy.str}${move.hits > 1 ? `, ${move.hits} times` : ''}`],
    defend: ['shield', `${move.block}`, `Gains ${move.block} Block`],
    buff: ['buff', `+${move.str}`, `Gains ${move.str} Strength`],
    debuff: ['debuff', '', 'Debuffs you'],
    summon: ['summon', '', 'Calls reinforcements'],
    charge: ['charge', '!', 'Charging a huge attack'],
  };
  const [ic, num, label] = map[move.kind];
  return `<div class="intent intent-${move.kind}" title="Intent: ${label}">
    ${icon(ic, 24)}${num ? `<span class="intent-num">${num}</span>` : ''}
    <span class="intent-label">${label}</span></div>`;
}

function battleScreen() {
  const b = G.battle;
  const n = b.enemies.length;
  const enemies = b.enemies.map((enemy, i) => {
    const boss = enemy.id === 'hollowlighthouse';
    const x = n === 1 ? 830 : 640 + i * (360 / Math.max(1, n - 1)) - (n === 3 ? 40 : 0);
    const targetable = UI.selected !== null &&
      cardDef(b.hand[UI.selected]).target === 'enemy';
    return `<div class="enemy-slot ${boss ? 'boss-slot' : ''} ${targetable ? 'targetable' : ''}"
        style="left:${x}px" data-action="target-enemy" data-index="${i}">
      ${intentBadge(enemy)}
      ${enemyArt(enemy.shape, enemy.hue, boss)}
      <div class="unit-name">${esc(enemy.name)}</div>
      ${hpBar(enemy.hp, enemy.maxHp, enemy.block)}
      ${statusChips(enemy)}
    </div>`;
  }).join('');

  const hand = b.hand.map((inst, i) => {
    const mid = (b.hand.length - 1) / 2;
    const rot = (i - mid) * 4.5;
    const lift = Math.abs(i - mid) * 7;
    return cardHTML(inst, {
      action: 'hand-card', index: i,
      playable: canPlay(inst), selected: UI.selected === i,
      style: `transform:rotate(${rot}deg) translateY(${lift}px);z-index:${i + 1}`,
    });
  }).join('');

  const orbs = Array.from({ length: Math.max(b.maxEnergy, b.energy) }, (_, i) =>
    `<span class="orb ${i < b.energy ? 'full' : ''}"></span>`).join('');
  const hint = b.turn === 1 && G.stats.floors <= 1 && !G.helpSeen
    ? `<div class="hint">Click a card, then click an enemy to strike. Watch intent badges — shield up before big hits. <b>E</b> ends turn.</div>` : '';
  const logLines = G.log.slice(-3).map((l) => `<div>${esc(l)}</div>`).join('');

  return `${backdrop()}${topBar()}<div class="battle-wrap">
    <div class="floor-tag">${b.kind === 'boss' ? 'THE HOLLOW LIGHTHOUSE' : b.kind === 'elite' ? `Elite — Floor ${b.floor}` : `Floor ${b.floor} / 16`} · Turn ${b.turn}</div>
    <div class="battle-log">${logLines}</div>
    <div class="hero-slot">
      ${b.tide > 0 ? `<div class="tide-badge" title="${esc(KEYWORDS.Tide)}">${icon('wave', 20)} Tide ${b.tide}</div>` : ''}
      ${heroArt(G.hero)}
      <div class="unit-name">${esc(G.hero.name)}</div>
      ${hpBar(G.hp, G.maxHp, b.block)}
      ${statusChips(b)}
    </div>
    ${enemies}
    ${hint}
    <div class="energy-box" title="Energy: spend it on cards">
      <div class="orbs">${orbs}</div>
      <div class="energy-num">${b.energy}<span>/${b.maxEnergy}</span></div>
      <div class="energy-label">ENERGY</div>
    </div>
    <button class="pile draw-pile" data-action="overlay" data-index="draw" title="Draw pile">
      ${icon('draw', 26)}<span>${b.drawPile.length}</span><label>Draw</label></button>
    <button class="pile discard-pile" data-action="overlay" data-index="discard" title="Discard pile">
      ${icon('discard', 26)}<span>${b.discard.length}</span><label>Discard</label></button>
    <button class="pile exhaust-pile" data-action="overlay" data-index="exhaust" title="Exhaust pile">
      ${icon('exhaust', 22)}<span>${b.exhaustPile.length}</span><label>Exhaust</label></button>
    <div class="hand">${hand}</div>
    <button class="btn primary end-turn" data-action="end-turn">End Turn <span class="key">E</span></button>
    ${UI.selected !== null ? '<div class="target-hint">Choose a target — right-click / Esc to cancel</div>' : ''}
  </div>`;
}

function rewardScreen() {
  const r = G.reward;
  const extras = [];
  if (r.relic) extras.push(`<div class="reward-extra">${icon(RELIC_BY_ID[r.relic].icon, 26)}
    <div><b>${RELIC_BY_ID[r.relic].name}</b><br>${RELIC_BY_ID[r.relic].text}</div></div>`);
  if (r.extraRelic) extras.push(`<div class="reward-extra">${icon(RELIC_BY_ID[r.extraRelic].icon, 26)}
    <div><b>${RELIC_BY_ID[r.extraRelic].name}</b><br>${RELIC_BY_ID[r.extraRelic].text}</div></div>`);
  if (r.potion) extras.push(`<div class="reward-extra">${icon(POTION_BY_ID[r.potion].icon, 26)}
    <div><b>${POTION_BY_ID[r.potion].name}</b><br>${POTION_BY_ID[r.potion].text}</div></div>`);
  return `${backdrop()}${topBar()}<div class="panel-wrap">
    <h2 class="panel-title">Spoils of the Tide</h2>
    <div class="reward-gold">${icon('coin', 24)} +${r.gold} gold</div>
    ${extras.length ? `<div class="reward-extras">${extras.join('')}</div>` : ''}
    <p class="panel-sub">Choose a card for your deck (${G.deck.length} cards), or skip.</p>
    <div class="card-row">${r.cards.map((inst, i) =>
      cardHTML(inst, { big: true, action: 'reward-card', index: i })).join('')}</div>
    <button class="btn" data-action="reward-skip">Skip — keep the deck lean</button>
  </div>`;
}

function treasureScreen() {
  const r = G.reward;
  return `${backdrop()}${topBar()}<div class="panel-wrap">
    <h2 class="panel-title">Sunken Cache</h2>
    <div class="treasure-chest">${icon('chest', 90)}</div>
    <div class="reward-gold">${icon('coin', 24)} +${r.gold} gold</div>
    ${r.relic ? `<div class="reward-extras"><div class="reward-extra">
      ${icon(RELIC_BY_ID[r.relic].icon, 26)}
      <div><b>${RELIC_BY_ID[r.relic].name}</b><br>${RELIC_BY_ID[r.relic].text}</div></div></div>` : ''}
    <button class="btn primary big-btn" data-action="claim-treasure">Claim and Sail On</button>
  </div>`;
}

function shopScreen() {
  const s = G.shop;
  const cards = s.cards.map((item, i) => `
    <div class="shop-item ${item.sold ? 'sold' : ''}">
      ${cardHTML(item.inst, { small: true, playable: !item.sold && G.gold >= item.price })}
      <button class="btn price-btn" data-action="buy-card" data-index="${i}"
        ${item.sold || G.gold < item.price ? 'disabled' : ''}>
        ${item.sold ? 'Sold' : `${icon('coin', 16)} ${item.price}`}</button>
    </div>`).join('');
  return `${backdrop()}${topBar()}<div class="panel-wrap shop-wrap">
    <h2 class="panel-title">The Chandler's Barge</h2>
    <p class="panel-sub">"Sigils, tonics, and I take cards off your hands too." — You have ${icon('coin', 16)} ${G.gold}</p>
    <div class="shop-cards">${cards}</div>
    <div class="shop-row">
      ${s.relic ? `<div class="shop-box">${icon(RELIC_BY_ID[s.relic.id].icon, 34)}
        <div><b>${RELIC_BY_ID[s.relic.id].name}</b><br>${RELIC_BY_ID[s.relic.id].text}</div>
        <button class="btn price-btn" data-action="buy-relic" ${s.relic.sold || G.gold < s.relic.price ? 'disabled' : ''}>
          ${s.relic.sold ? 'Sold' : `${icon('coin', 16)} ${s.relic.price}`}</button></div>` : ''}
      <div class="shop-box">${icon(POTION_BY_ID[s.potion.id].icon, 34)}
        <div><b>${POTION_BY_ID[s.potion.id].name}</b><br>${POTION_BY_ID[s.potion.id].text}</div>
        <button class="btn price-btn" data-action="buy-potion" ${s.potion.sold || G.gold < s.potion.price ? 'disabled' : ''}>
          ${s.potion.sold ? 'Sold' : `${icon('coin', 16)} ${s.potion.price}`}</button></div>
      <div class="shop-box">${icon('x', 34)}
        <div><b>Card Removal</b><br>Thin the deck. A lean deck draws its best cards.</div>
        <button class="btn price-btn" data-action="overlay" data-index="remove"
          ${s.removed || G.gold < s.removePrice ? 'disabled' : ''}>
          ${s.removed ? 'Done' : `${icon('coin', 16)} ${s.removePrice}`}</button></div>
    </div>
    <button class="btn primary big-btn" data-action="leave">Sail On</button>
  </div>`;
}

function restScreen() {
  const heal = Math.round(G.maxHp * 0.3);
  return `${backdrop()}${topBar()}<div class="panel-wrap">
    <h2 class="panel-title">Harbour Rest</h2>
    <div class="treasure-chest">${icon('anchor', 80)}</div>
    <p class="panel-sub">Gulls, tar, hot tea. The chart can wait an hour.</p>
    ${G.restMsg ? `<div class="event-result">${esc(G.restMsg)}</div>
      <button class="btn primary big-btn" data-action="leave">Sail On</button>`
    : `<div class="choice-row">
        <button class="btn choice" data-action="rest-heal">${icon('heart', 26)}
          <b>Rest</b><span>Heal ${heal} HP (${G.hp}/${G.maxHp})</span></button>
        <button class="btn choice" data-action="overlay" data-index="upgrade">${icon('up', 26)}
          <b>Re-ink a Card</b><span>Upgrade one card permanently</span></button>
      </div>`}
  </div>`;
}

function eventScreen() {
  const ev = G.event;
  return `${backdrop()}${topBar()}<div class="panel-wrap">
    <h2 class="panel-title">${esc(ev.title)}</h2>
    <p class="event-text">${esc(ev.text)}</p>
    ${ev.resolved ? `<div class="event-result">${esc(ev.resolved)}</div>
      <button class="btn primary big-btn" data-action="leave">Sail On</button>`
    : `<div class="choice-col">${ev.choices.map((c, i) => `
        <button class="btn choice wide" data-action="event-choice" data-index="${i}" ${c.can() ? '' : 'disabled'}>
          <b>${esc(c.label)}</b><span>${esc(c.hint)}</span></button>`).join('')}</div>`}
  </div>`;
}

function endScreen(won) {
  const s = G.stats;
  return `${backdrop()}<div class="panel-wrap end-wrap">
    <h2 class="panel-title ${won ? 'win-title' : 'lose-title'}">
      ${won ? 'THE LIGHT GOES OUT' : 'THE SEA KEEPS THE CHART'}</h2>
    <p class="event-text">${won
      ? `${G.hero.name} douses the Hollow Lighthouse and charts the coast whole. The drowned bell rings once, politely, and stops.`
      : `${G.hero.name}'s chart drifts down to join the others. Somewhere, a reef-spirit is learning to read.`}</p>
    <div class="end-stats">
      <div><span>Floors charted</span><b>${s.floors} / 16</b></div>
      <div><span>Enemies sunk</span><b>${s.slain}</b></div>
      <div><span>Elites beaten</span><b>${s.elites}</b></div>
      <div><span>Cards drafted</span><b>${s.drafted}</b></div>
      <div><span>Gold earned</span><b>${s.goldEarned}</b></div>
      <div><span>Turns fought</span><b>${s.turns}</b></div>
      <div><span>Seed</span><b>${esc(G.seed)}</b></div>
      <div class="end-score"><span>Score</span><b>${score()}</b></div>
    </div>
    <button class="btn primary big-btn" data-action="to-title">New Voyage</button>
  </div>`;
}

// ---------- overlays ----------
function overlayHTML() {
  const kind = UI.overlay;
  if (!kind) return '';
  const close = '<button class="btn overlay-close" data-action="close-overlay">Close (Esc)</button>';
  if (kind === 'help') {
    const kw = Object.entries(KEYWORDS).map(([k, v]) =>
      `<div class="help-kw"><b>${k}</b><span>${v}</span></div>`).join('');
    return `<div class="overlay"><div class="overlay-box help-box">
      <h2>How to Play</h2>
      <p>Sail the branching chart to the Hollow Lighthouse on floor 16. Win battles to draft
      cards, gather relics and gold, rest, trade, and brave strange waters. Death ends the run;
      the seed replays the same voyage.</p>
      <p><b>Combat:</b> you draw 5 cards and get 3 energy each turn. Click a card, then a target
      (or press 1–9). Enemy intent badges show exactly what they will do — block the big hits,
      race the buffs. <b>E</b> ends turn, <b>M</b> mutes, <b>?</b> opens this help.</p>
      <p><b>Synergies:</b> Tide empowers your next card, Ink makes every hit hurt more, Brine
      melts armored foes over time, and multi-hit cards multiply Strength.</p>
      <div class="help-grid">${kw}</div>${close}</div></div>`;
  }
  if (kind === 'pause') {
    return `<div class="overlay"><div class="overlay-box small-box">
      <h2>Paused</h2><p>The tide waits for no one. Well — just this once.</p>
      <button class="btn primary big-btn" data-action="close-overlay">Resume</button>
      <button class="btn big-btn" data-action="to-title">Abandon Voyage</button></div></div>`;
  }
  // Card-list overlays: deck / piles / pickers.
  let title = 'Deck';
  let cards = G.deck;
  let action = null;
  if (kind === 'draw') { title = 'Draw Pile'; cards = G.battle ? G.battle.drawPile : []; }
  if (kind === 'discard') { title = 'Discard Pile'; cards = G.battle ? G.battle.discard : []; }
  if (kind === 'exhaust') { title = 'Exhaust Pile'; cards = G.battle ? G.battle.exhaustPile : []; }
  if (kind === 'remove') { title = 'Choose a card to remove'; action = 'remove-card'; }
  if (kind === 'upgrade') { title = 'Choose a card to upgrade'; action = 'upgrade-card'; }
  const sorted = [...cards].sort((a, b) => cardName(a).localeCompare(cardName(b)));
  const grid = sorted.map((inst) => {
    const realIndex = cards.indexOf(inst);
    const disabled = kind === 'upgrade' && inst.up;
    return `<div class="${disabled ? 'dimmed' : ''}">${cardHTML(inst, {
      small: true, action: disabled ? null : action, index: realIndex,
      playable: !disabled,
    })}</div>`;
  }).join('');
  return `<div class="overlay"><div class="overlay-box">
    <h2>${title} <span class="overlay-count">(${cards.length})</span></h2>
    <div class="card-grid">${grid || '<p class="panel-sub">Empty.</p>'}</div>${close}</div></div>`;
}

export function render() {
  const screens = {
    title: titleScreen, map: mapScreen, battle: battleScreen,
    reward: rewardScreen, shop: shopScreen, rest: restScreen,
    event: eventScreen, treasure: treasureScreen,
    over: () => endScreen(false), win: () => endScreen(true),
  };
  $('#screen').innerHTML = (screens[G.screen] || titleScreen)();
  $('#overlay').innerHTML = overlayHTML();
  document.body.classList.toggle('shot-mode', UI.shotMode);
}
