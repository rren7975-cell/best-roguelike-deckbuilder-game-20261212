// input.js — mouse and keyboard. Every clickable thing in render.js carries
// data-action/data-index; this module is the single switchboard. Card play
// is click-card-then-click-target (number keys 1-9 select too), with a
// targeting arrow following the cursor. After each action it re-renders,
// flushes floating feedback, and schedules the battle-end transition.

import { cardDef } from './cards.js';
import {
  G, newRun, continueRun, enterNode, takeRewardCard, claimTreasure,
  buyShopCard, buyShopRelic, buyShopPotion, removeCardAt,
  restHeal, restUpgrade, chooseEvent, leaveToMap, clearSave,
} from './state.js';
import { playCard, endTurn, usePotion, canPlay } from './combat.js';
import { UI, render, flushFx } from './render.js';
import { sfx, startSea, setMuted } from './audio.js';

let transitioning = false;

function afterAction() {
  render();
  flushFx();
  const b = G.battle;
  if (b && b.over && !transitioning) {
    transitioning = true;
    setTimeout(() => {
      transitioning = false;
      UI.selected = null;
      if (b.over === 'win') {
        sfx.win();
        // finishBattle is imported lazily to keep the module graph simple.
        import('./state.js').then((m) => { m.finishBattle(); render(); });
      } else {
        sfx.lose();
        G.battle = null;
        G.screen = 'over';
        clearSave();
        render();
      }
    }, UI.shotMode ? 0 : 1100);
  }
}

function tryPlayHand(index) {
  const b = G.battle;
  if (!b || b.over || transitioning) return;
  const inst = b.hand[index];
  if (!inst) return;
  if (!canPlay(inst)) { sfx.debuff(); return; }
  const def = cardDef(inst);
  if (def.target === 'enemy') {
    UI.selected = UI.selected === index ? null : index;
    sfx.click();
    render();
    return;
  }
  UI.selected = null;
  if (playCard(index)) { sfx.card(); afterAction(); }
}

function tryTarget(enemyIndex) {
  if (UI.selected === null) return;
  const index = UI.selected;
  UI.selected = null;
  if (playCard(index, enemyIndex)) { sfx.card(); afterAction(); }
  else render();
}

const ACTIONS = {
  'pick-hero': (i) => { UI.heroPick = i; sfx.click(); render(); },
  'start-run': () => {
    const input = document.querySelector('#seed-input');
    const seed = (input && input.value.trim()) || UI.seedInput ||
      String(Math.floor(Math.random() * 900000) + 100000);
    startSea();
    sfx.win();
    newRun(UI.heroPick, seed);
    UI.selected = null; UI.overlay = null;
    render();
  },
  'continue-run': () => { startSea(); if (continueRun()) render(); },
  'to-title': () => { G.screen = 'title'; G.battle = null; UI.overlay = null; render(); },
  'enter-node': (i) => { if (enterNode(i)) { sfx.click(); UI.selected = null; afterAction(); } },
  'hand-card': (i) => tryPlayHand(Number(i)),
  'target-enemy': (i) => tryTarget(Number(i)),
  'end-turn': () => {
    if (transitioning) return;
    UI.selected = null;
    sfx.turn();
    endTurn();
    afterAction();
  },
  'potion': (i) => { if (usePotion(Number(i))) { sfx.heal(); afterAction(); } },
  'reward-card': (i) => { sfx.coin(); takeRewardCard(G.reward.cards[Number(i)]); render(); },
  'reward-skip': () => { takeRewardCard(null); render(); },
  'claim-treasure': () => { sfx.coin(); claimTreasure(); render(); },
  'buy-card': (i) => { if (buyShopCard(Number(i))) { sfx.coin(); render(); } },
  'buy-relic': () => { if (buyShopRelic()) { sfx.coin(); render(); } },
  'buy-potion': () => { if (buyShopPotion()) { sfx.coin(); render(); } },
  'remove-card': (i) => { if (removeCardAt(Number(i))) { sfx.coin(); UI.overlay = null; render(); } },
  'upgrade-card': (i) => { if (restUpgrade(Number(i))) { sfx.buff(); UI.overlay = null; render(); } },
  'rest-heal': () => { restHeal(); sfx.heal(); render(); },
  'event-choice': (i) => { chooseEvent(Number(i)); sfx.click(); render(); },
  'leave': () => { leaveToMap(); render(); },
  'overlay': (i) => { UI.overlay = i; sfx.click(); render(); },
  'close-overlay': () => { UI.overlay = null; render(); },
  'mute': () => { setMuted(!G.muted); render(); },
};

export function initInput() {
  document.addEventListener('click', (ev) => {
    startSea();
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const action = ACTIONS[el.dataset.action];
    if (action) action(el.dataset.index, ev);
  });
  document.addEventListener('contextmenu', (ev) => {
    if (UI.selected !== null) { ev.preventDefault(); UI.selected = null; render(); }
  });
  document.addEventListener('mousemove', (ev) => {
    const arrow = document.querySelector('#arrow');
    if (!arrow) return;
    if (UI.selected === null || G.screen !== 'battle') { arrow.innerHTML = ''; return; }
    const stage = document.querySelector('#stage').getBoundingClientRect();
    const scale = stage.width / 1280;
    const x = (ev.clientX - stage.left) / scale;
    const y = (ev.clientY - stage.top) / scale;
    const cards = document.querySelectorAll('.hand .card');
    const card = cards[UI.selected];
    if (!card) { arrow.innerHTML = ''; return; }
    const r = card.getBoundingClientRect();
    const sx = (r.left - stage.left) / scale + r.width / scale / 2;
    const sy = (r.top - stage.top) / scale;
    const mx = (sx + x) / 2;
    const my = Math.min(sy, y) - 130;
    arrow.setAttribute('viewBox', '0 0 1280 800');
    arrow.innerHTML = `<path d="M ${sx} ${sy} Q ${mx} ${my} ${x} ${y}" fill="none"
      stroke="#ffd166" stroke-width="5" stroke-dasharray="11 8" stroke-linecap="round"/>
      <circle cx="${x}" cy="${y}" r="13" fill="none" stroke="#ffd166" stroke-width="4"/>`;
  });
  document.addEventListener('keydown', (ev) => {
    const key = ev.key.toLowerCase();
    if (ev.target && ev.target.tagName === 'INPUT') {
      if (key === 'enter') ACTIONS['start-run']();
      return;
    }
    if (key === 'escape') {
      if (UI.overlay) { UI.overlay = null; render(); }
      else if (UI.selected !== null) { UI.selected = null; render(); }
      else if (G.screen === 'battle') { UI.overlay = 'pause'; render(); }
    } else if (key === 'm') { setMuted(!G.muted); render(); }
    else if (key === '?' || key === '/') { UI.overlay = UI.overlay === 'help' ? null : 'help'; render(); }
    else if (G.screen === 'battle' && !UI.overlay) {
      if (key === 'e' || key === ' ') { ev.preventDefault(); ACTIONS['end-turn'](); }
      else if (/^[1-9]$/.test(key)) tryPlayHand(Number(key) - 1);
    }
  });
}
