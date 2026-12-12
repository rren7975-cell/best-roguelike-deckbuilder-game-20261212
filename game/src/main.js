// main.js — boot: scale the 1280x800 stage to the window, wire combat
// feedback to sound, read URL params (?seed=, ?shot=) and show the title.

import { G } from './state.js';
import { UI, render, fxHandler } from './render.js';
import { initInput } from './input.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  document.querySelector('#stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// Combat events drive both the floating numbers and the sound design.
G.onFx = (type, data) => {
  fxHandler(type, data);
  if (type === 'damage') sfx[data.who === 'hero' ? 'hurt' : 'hit']();
  else if (type === 'blocked' || type === 'block') sfx.blocked();
  else if (type === 'heal') sfx.heal();
  else if (type === 'buff' || type === 'summon') sfx.buff();
  else if (type === 'debuff') sfx.debuff();
  else if (type === 'death') sfx.death();
};

initInput();

const params = new URLSearchParams(window.location.search);
if (params.get('seed')) UI.seedInput = params.get('seed');
const shot = params.get('shot');
if (!shot || !stageShot(shot, params.get('seed'))) {
  render();
}
