// heroes.js — the three storm-captains you can sail as. Each has a 10-card
// starting deck built around a different synergy (Tide, Ink, multi-hit
// Strength) and a passive that bends the rules of every battle.

export const HEROES = [
  {
    id: 'mara',
    name: 'Mara Vane',
    title: 'The Tidecaller',
    hp: 72,
    color: '#1b9aaa',
    accent: '#ffd166',
    passiveName: 'Moonpull',
    passive: 'Your first Tide each turn is doubled.',
    blurb: 'Charts currents nobody else can see, then rides them into the fight. Chain Tide into one huge card.',
    deck: ['cutlass', 'cutlass', 'cutlass', 'cutlass', 'brace', 'brace', 'brace', 'surge', 'surge', 'undertow'],
    relic: 'tidepearl',
  },
  {
    id: 'ivo',
    name: 'Ivo Quill',
    title: 'The Inkwarden',
    hp: 68,
    color: '#5e548e',
    accent: '#f4a259',
    passiveName: 'Marginalia',
    passive: 'Enemies start each battle with 2 Ink.',
    blurb: 'Writes enemies into his chart in permanent ink. Every mark makes every later hit land harder.',
    deck: ['cutlass', 'cutlass', 'cutlass', 'brace', 'brace', 'brace', 'inkdart', 'inkdart', 'chartguard', 'chartguard'],
    relic: 'inkpot',
  },
  {
    id: 'sef',
    name: 'Sef Ardent',
    title: 'The Stormherald',
    hp: 80,
    color: '#bc4749',
    accent: '#a7c957',
    passiveName: 'Tailwind',
    passive: 'Gain 1 Strength whenever you play 3 cards in a turn.',
    blurb: 'Sails straight at the weather and shouts back. Many small hits, each one heavier than the last.',
    deck: ['cutlass', 'cutlass', 'cutlass', 'cutlass', 'brace', 'brace', 'brace', 'gale', 'gale', 'staticveil'],
    relic: 'brasscompass',
  },
];

export const HERO_BY_ID = Object.fromEntries(HEROES.map((h) => [h.id, h]));
