// art.js — all of the game's drawing as inline SVG: UI icons, card motifs,
// enemy silhouettes and the three captains. Flat shapes with bold outlines
// so everything reads at thumbnail size; no image files, no emoji fonts.

const P = {
  swords: 'M4 20 L16 8 M14 4 l6 6 M20 4 l-6 6 M8 12 L4 16 l4 4 4-4 M16 12 l4 4-4 4-4-4',
  sword: 'M5 19 L17 7 M14 4 h6 v6 M4 14 l6 6 M7 21 l-3-3 3-3 3 3z',
  shield: 'M12 3 l7 3 v6 c0 4.5-3 7.5-7 9 c-4-1.5-7-4.5-7-9 V6 z',
  skull: 'M12 3 a8 8 0 1 0 0 16 a8 8 0 0 0 0-16 M9 11 h.1 M15 11 h.1 M9 21 v-3 M12 21 v-3 M15 21 v-3',
  anchor: 'M12 3 v14 M5 12 a7 7 0 0 0 14 0 M5 12 l-2-3 M5 12 l4-1 M19 12 l2-3 M19 12 l-4-1 M9 6 h6 M12 3 a2 2 0 1 0 .1 0',
  coin: 'M12 4 a8 8 0 1 0 0 16 a8 8 0 0 0 0-16 M12 8 v8 M9.5 10.2 c.6-1 4.4-1 5 0 c.6 1.1-5 1.4-5 3 c0 1 4.4 1 5 0',
  question: 'M9 9 a3 3 0 1 1 4.6 2.3 c-.9.4-1.6 1-1.6 2.2 M12 17.5 h.1',
  chest: 'M4 10 h16 v9 H4 z M4 10 a8 5 0 0 1 16 0 M12 10 v4 M10 14 h4 v3 h-4 z',
  lighthouse: 'M10 21 l1.5-12 h1 L14 21 M9 21 h6 M10.5 14 h3 M11 9 h2 v-3 h-2 z M5 7 L9 8 M19 7 L15 8',
  drop: 'M12 3 c3 5 6 8.5 6 12 a6 6 0 1 1-12 0 c0-3.5 3-7 6-12z',
  wind: 'M3 8 h10 a3 3 0 1 0-3-3 M2 13 h14 a3 3 0 1 1-3 3 M4 18 h7',
  bolt: 'M13 2 L5 13 h6 l-2 9 L18 10 h-6 z',
  heart: 'M12 20 C6 15.5 3.5 12 3.5 8.8 A4.6 4.6 0 0 1 12 6 a4.6 4.6 0 0 1 8.5 2.8 C20.5 12 18 15.5 12 20z',
  flask: 'M10 3 h4 M11 3 v5 l-4.5 8 a2.4 2.4 0 0 0 2 3.6 h7 a2.4 2.4 0 0 0 2-3.6 L13 8 V3 M8 15 h8',
  wave: 'M2 14 c3-4 6-4 9 0 s6 4 9 0 M2 19 c3-4 6-4 9 0 s6 4 9 0 M6 9 c2-3 4-3 6 0',
  chart: 'M4 5 c3-1.5 5 1.5 8 0 s5 1.5 8 0 v14 c-3 1.5-5-1.5-8 0 s-5-1.5-8 0 z M12 5 v14 M7 10 l3 3 M15 9 h.1',
  blade: 'M4 20 L16 8 M16 4 c2 2 2 6 0 8 l-4-4 c2-2 4-4 4-4z M4 14 l6 6',
  harpoon: 'M4 20 L18 6 M18 6 l-5 0 M18 6 l0 5 M7 17 l-3 3 M10 14 c-2 3-5 4-7 3',
  net: 'M4 4 h16 v16 H4 z M4 9.3 h16 M4 14.6 h16 M9.3 4 v16 M14.6 4 v16',
  rope: 'M6 6 a4 4 0 1 0 8 0 a4 4 0 1 0-8 0 M14 10 l6 8 M17 15 l3 3',
  cannon: 'M4 15 L15 6 a2.5 2.5 0 0 1 3.5 3.5 L9 18 M7 18 a3 3 0 1 0 0 6 a3 3 0 0 0 0-6 M3 21 h10',
  sail: 'M12 3 v18 M12 4 c5 3 7 7 7 12 H12 M12 8 C8.5 10 7 13 7 16 h5',
  fog: 'M5 9 h11 M8 13 h13 M4 17 h12 M14 5 h5',
  spiral: 'M12 12 a2 2 0 0 1 2 2 a4 4 0 0 1-4 4 a6.5 6.5 0 0 1-6.5-6.5 A9 9 0 0 1 12 3 a9 9 0 0 1 9 9',
  ink: 'M12 3 l2 6 6 2-6 2-2 6-2-6-6-2 6-2 z M19 16 l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
  crown: 'M4 18 L3 8 l6 4 3-7 3 7 6-4-1 10 z M4 21 h16',
  bell: 'M12 3 a2 2 0 0 1 2 2 c3 1.5 4 4 4 8 l1.5 4 H4.5 L6 13 c0-4 1-6.5 4-8 a2 2 0 0 1 2-2 M10 20 a2 2 0 0 0 4 0',
  pearl: 'M12 5 a7 7 0 1 0 0 14 a7 7 0 0 0 0-14 M9 9 a3 3 0 0 1 3-2',
  compass: 'M12 3 a9 9 0 1 0 0 18 a9 9 0 0 0 0-18 M15.5 8.5 L13 13 L8.5 15.5 L11 11 z',
  kettle: 'M7 10 h10 l1 9 H6 z M7 10 c0-3 2-5 5-5 s5 2 5 5 M18 13 l3-2 M12 5 V3',
  sextant: 'M12 4 L20 18 a11 11 0 0 1-16 0 z M12 4 v7 M8 15 h8',
  bottle: 'M10 3 h4 v4 l2 3 v9 a2 2 0 0 1-2 2 h-4 a2 2 0 0 1-2-2 v-9 l2-3 z M8 14 c2-1.5 6-1.5 8 0',
  seal: 'M12 4 a8 8 0 1 0 0 16 a8 8 0 0 0 0-16 M8 12.5 l2.5 2.5 L16 9.5',
  charm: 'M5 19 C8 12 14 6 20 4 C19 12 14 18 6 20 M5 19 l3-3 M9 15 l2 2 M13 11 l2 2',
  lantern: 'M9 3 h6 M10 3 v3 h4 V3 M8 6 h8 l1 12 H7 z M12 10 a2.6 2.6 0 1 0 0 5.2 a2.6 2.6 0 0 0 0-5.2 M7 21 h10',
  book: 'M6 3 h13 v18 H6 a2 2 0 0 1-2-2 V5 a2 2 0 0 1 2-2 M4 17 a2 2 0 0 1 2-2 h13',
  star: 'M12 3 l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17.2 6.4 20.1 7.6 13.9 3 9.6l6.3-.8z',
  up: 'M12 19 V6 M6 11 l6-6 6 6',
  buff: 'M12 20 V8 M6 13 l6-6 6 6 M5 4 h14',
  debuff: 'M12 4 v12 M6 11 l6 6 6-6 M5 20 h14',
  summon: 'M12 5 v14 M5 12 h14 M12 3 a2 2 0 1 0 .1 0',
  charge: 'M12 3 v4 M12 17 v4 M3 12 h4 M17 12 h4 M6 6 l2.5 2.5 M18 6 l-2.5 2.5 M6 18 l2.5-2.5 M18 18 l-2.5-2.5',
  deck: 'M7 4 h11 v16 H7 z M4 7 v13 h11',
  draw: 'M5 4 h11 v16 H5 z M16 8 l3-3 M19 5 v6 M19 5 h-6',
  discard: 'M5 4 h11 v16 H5 z M8 12 l6 6 M14 12 l-6 6',
  exhaust: 'M12 3 c2 4-3 6 0 10 c2-2 2-4 1-6 c3 2 4 5 4 8 a5 5 0 0 1-10 0 c0-5 3-8 5-12z',
  pause: 'M8 5 v14 M16 5 v14',
  play: 'M7 4 l13 8-13 8z',
  sound: 'M4 10 v4 h4 l5 4 V6 l-5 4 z M16 9 a4.5 4.5 0 0 1 0 6 M18.5 6.5 a8 8 0 0 1 0 11',
  mute: 'M4 10 v4 h4 l5 4 V6 l-5 4 z M16 9 l6 6 M22 9 l-6 6',
  check: 'M4 12.5 l5 5 L20 6.5',
  x: 'M6 6 l12 12 M18 6 L6 18',
};

export function icon(name, size = 20, cls = '') {
  const d = P[name] || P.question;
  return `<svg class="icon ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}

// Card art window: a bold motif glyph over a tinted sea-sky gradient.
const MOTIF_TINT = {
  blade: '#8ecae6', shield: '#a7c957', wave: '#48cae4', ink: '#b8b8ff',
  chart: '#f4d58d', wind: '#caf0f8', bolt: '#ffe45e', harpoon: '#ffb4a2',
  flask: '#95d5b2', net: '#d8bbff', drop: '#90e0ef', rope: '#e9c46a',
  cannon: '#f4a259', sail: '#fefae0', fog: '#ced4da', spiral: '#00b4d8',
  anchor: '#adb5bd', crown: '#ffd60a', bell: '#e0a458',
};
export function cardArt(motif) {
  const tint = MOTIF_TINT[motif] || '#a8dadc';
  return `<svg class="card-art" viewBox="0 0 120 74" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="ag-${motif}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0d3b4c"/><stop offset="1" stop-color="#14606e"/>
    </linearGradient></defs>
    <rect width="120" height="74" fill="url(#ag-${motif})"/>
    <circle cx="96" cy="16" r="9" fill="#ffd166" opacity=".85"/>
    <path d="M0 56 q15-8 30 0 t30 0 t30 0 t30 0 V74 H0z" fill="#0a2e3a" opacity=".8"/>
    <path d="M0 62 q15-8 30 0 t30 0 t30 0 t30 0 V74 H0z" fill="#07222c"/>
    <g transform="translate(36 10) scale(2)" fill="none" stroke="${tint}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="${P[motif] || P.wave}"/>
    </g></svg>`;
}

// Enemy silhouettes: chunky body + two glowing eyes + one signature feature.
export function enemyArt(shape, hue, boss = false) {
  const eye = '#fff7d6';
  const dark = '#12303c';
  const body = {
    crab: `<ellipse cx="60" cy="72" rx="34" ry="24" fill="${hue}"/><circle cx="24" cy="52" r="15" fill="${hue}"/><circle cx="96" cy="52" r="15" fill="${hue}"/><path d="M24 52 l-12-10 M96 52 l12-10" stroke="${hue}" stroke-width="9" stroke-linecap="round"/><path d="M34 92 l-12 12 M50 96 l-6 12 M70 96 l6 12 M86 92 l12 12" stroke="${hue}" stroke-width="7" stroke-linecap="round"/>`,
    gull: `<ellipse cx="60" cy="70" rx="26" ry="30" fill="${hue}"/><path d="M36 62 Q8 40 4 16 Q30 26 42 48z M84 62 Q112 40 116 16 Q90 26 78 48z" fill="${hue}" opacity=".85"/><path d="M52 44 L60 58 L68 44z" fill="#f4a259"/>`,
    kelp: `<path d="M38 112 C30 80 44 60 36 30 C50 48 52 70 50 112z M60 112 C54 74 68 52 60 16 C76 40 76 74 74 112z M84 112 C78 84 90 66 84 40 C96 58 96 86 94 112z" fill="${hue}"/><circle cx="60" cy="66" r="17" fill="${hue}"/>`,
    shell: `<path d="M60 18 a44 44 0 1 1-44 44 a34 34 0 1 0 34-34 a24 24 0 1 1-24 24 a14 14 0 1 0 14-14" fill="none" stroke="${hue}" stroke-width="13"/><ellipse cx="60" cy="104" rx="30" ry="10" fill="${hue}"/>`,
    fish: `<path d="M14 66 Q46 30 84 52 L106 34 L100 66 L106 98 L84 80 Q46 102 14 66z" fill="${hue}"/><path d="M40 40 q-4-18 12-24" stroke="${hue}" stroke-width="6" fill="none"/><circle cx="54" cy="14" r="9" fill="#ffe45e"/>`,
    shade: `<path d="M60 10 C34 10 26 38 28 66 L24 112 L40 98 L52 112 L62 98 L74 112 L84 98 L96 112 L92 66 C94 38 86 10 60 10z" fill="${hue}" opacity=".92"/>`,
    jelly: `<path d="M24 58 a36 34 0 0 1 72 0z" fill="${hue}"/><path d="M34 58 q-6 24 2 44 M52 58 q-4 26 2 48 M70 58 q4 26-2 48 M86 58 q6 24-2 44" stroke="${hue}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
    worm: `<path d="M28 108 C20 76 40 66 36 44 C34 28 48 16 62 20 C82 26 84 48 74 62 C66 74 78 88 92 84 L96 108z" fill="${hue}"/><path d="M38 52 q14 8 30 2 M40 76 q16 8 34 0" stroke="${dark}" stroke-width="5" fill="none" opacity=".35"/>`,
    sprite: `<circle cx="60" cy="58" r="30" fill="${hue}"/><path d="M34 44 Q10 30 8 8 Q32 16 44 34z M86 44 Q110 30 112 8 Q88 16 76 34z" fill="${hue}" opacity=".7"/><path d="M48 88 q12 10 24 0 l-4 22 h-16z" fill="${hue}"/>`,
    anchor: `<circle cx="60" cy="22" r="11" fill="none" stroke="${hue}" stroke-width="9"/><path d="M60 33 v62 M38 48 h44 M24 78 a38 38 0 0 0 72 0 M24 78 l-6-16 M24 78 l16-4 M96 78 l6-16 M96 78 l-16-4" stroke="${hue}" stroke-width="10" fill="none" stroke-linecap="round"/>`,
    wolf: `<path d="M34 108 L38 56 L26 26 L48 40 Q60 32 72 40 L94 26 L82 56 L86 108 Q60 96 34 108z" fill="${hue}"/><path d="M48 84 L60 98 L72 84 L66 108 H54z" fill="#e9f5f5" opacity=".8"/>`,
    squid: `<path d="M60 8 C36 8 28 34 30 58 L90 58 C92 34 84 8 60 8z" fill="${hue}"/><path d="M36 58 q-8 26 2 48 M52 58 q-4 28 2 50 M68 58 q4 28-2 50 M84 58 q8 26-2 48" stroke="${hue}" stroke-width="8" fill="none" stroke-linecap="round"/>`,
    captain: `<path d="M28 112 L34 62 Q60 48 86 62 L92 112z" fill="${hue}"/><circle cx="60" cy="40" r="21" fill="#e8c39e"/><path d="M30 34 Q60 8 90 34 L84 42 Q60 28 36 42z" fill="${dark}"/><path d="M46 58 q14 12 28 0 l-4 20 q-10 6-20 0z" fill="#5b4a3f"/>`,
    bell: `<path d="M60 12 a10 10 0 0 1 10 10 c14 6 20 20 20 42 l8 18 H22 l8-18 c0-22 6-36 20-42 a10 10 0 0 1 10-10z" fill="${hue}"/><circle cx="60" cy="94" r="11" fill="#8a5a2b"/>`,
    lighthouse: `<path d="M44 112 L52 34 h16 L76 112z" fill="#e9e4d8"/><path d="M49 76 h22 M52 52 h16" stroke="#bc4749" stroke-width="11"/><rect x="48" y="16" width="24" height="18" rx="3" fill="${dark}"/><circle cx="60" cy="25" r="7" fill="${hue}"/><path d="M48 22 L8 8 L10 34z M72 22 L112 8 L110 34z" fill="${hue}" opacity=".45"/><path d="M30 112 q10-14 22-4 q10-12 20-2 q12-10 20 6z" fill="#264653"/>`,
  }[shape] || '';
  const eyes = shape === 'lighthouse' ? '' :
    `<circle cx="49" cy="${shape === 'captain' ? 40 : 58}" r="4.6" fill="${eye}"/><circle cx="71" cy="${shape === 'captain' ? 40 : 58}" r="4.6" fill="${eye}"/>`;
  return `<svg class="enemy-art${boss ? ' boss' : ''}" viewBox="0 0 120 118" aria-hidden="true">
    <ellipse cx="60" cy="110" rx="40" ry="7" fill="#04141c" opacity=".45"/>${body}${eyes}</svg>`;
}

// The captain: coat in hero color, hat, scarf, chart tube on the back.
export function heroArt(hero) {
  return `<svg class="hero-art" viewBox="0 0 120 150" aria-hidden="true">
    <ellipse cx="60" cy="142" rx="38" ry="7" fill="#04141c" opacity=".45"/>
    <path d="M82 40 l14-22 6 4 -12 24z" fill="#f4d58d"/>
    <path d="M34 140 L40 74 Q60 62 80 74 L86 140z" fill="${hero.color}"/>
    <path d="M52 70 h16 l-3 70 h-10z" fill="#f7ede2"/>
    <path d="M40 78 L22 112 M80 78 L98 108" stroke="${hero.color}" stroke-width="13" stroke-linecap="round"/>
    <circle cx="98" cy="108" r="7" fill="#e8c39e"/>
    <path d="M98 108 L112 84" stroke="#d9d9d9" stroke-width="5" stroke-linecap="round"/>
    <circle cx="60" cy="46" r="19" fill="#e8c39e"/>
    <path d="M34 40 Q60 14 86 40 L80 48 Q60 36 40 48z" fill="#12303c"/>
    <path d="M46 62 q14 8 28 0 l-3 12 q-11 5-22 0z" fill="${hero.accent}"/>
    <circle cx="53" cy="46" r="2.6" fill="#12303c"/><circle cx="67" cy="46" r="2.6" fill="#12303c"/>
    <path d="M54 55 q6 4 12 0" stroke="#12303c" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <rect x="44" y="104" width="32" height="8" rx="3" fill="#5b4a3f"/>
    <circle cx="60" cy="108" r="4.5" fill="#ffd166"/>
  </svg>`;
}

// Backdrop for battle/title: dusk sky, sea, distant lighthouse, gulls.
export function backdrop(kind = 'battle') {
  return `<svg class="backdrop" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#0b2e44"/><stop offset=".55" stop-color="#14606e"/><stop offset="1" stop-color="#1b9aaa"/>
      </linearGradient>
      <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#17707e"/><stop offset="1" stop-color="#07222c"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="520" fill="url(#sky)"/>
    <circle cx="1080" cy="120" r="52" fill="#ffd166" opacity=".9"/>
    <circle cx="1080" cy="120" r="86" fill="#ffd166" opacity=".18"/>
    <g fill="#eaf6f6" opacity=".8">
      <path d="M180 110 q10-9 20 0 q10-9 20 0" stroke="#eaf6f6" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M300 150 q8-7 16 0 q8-7 16 0" stroke="#eaf6f6" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M880 90 q9-8 18 0 q9-8 18 0" stroke="#eaf6f6" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
    <g opacity=".55">
      <path d="M1146 520 L1162 300 h20 L1198 520z" fill="#0a2e3a"/>
      <rect x="1156" y="272" width="32" height="28" fill="#0a2e3a"/>
      <circle cx="1172" cy="286" r="8" fill="#ffe45e"/>
      <path d="M1156 282 L1010 240 L1016 306z" fill="#ffe45e" opacity=".16"/>
    </g>
    <path d="M0 470 Q200 430 420 462 T860 458 T1280 466 V800 H0z" fill="url(#sea)"/>
    <g stroke="#a8dadc" stroke-width="3" fill="none" opacity=".35" stroke-linecap="round">
      <path d="M90 560 q30-12 60 0 M330 610 q30-12 60 0 M700 570 q30-12 60 0 M980 630 q30-12 60 0 M520 680 q30-12 60 0"/>
    </g>
    <path d="M60 520 q40-34 92-10 q30-22 58 6 l-6 20 H66z" fill="#264653"/>
    <path d="M1050 540 q44-30 88-6 q28-16 52 8 l-4 18 h-132z" fill="#264653"/>
    ${kind === 'title' ? '<path d="M470 520 l26-120 h10 l20 120z" fill="#0a2e3a" opacity=".6"/><path d="M506 400 v120 M506 410 q44 16 52 62 h-52 M506 436 q-36 12-42 48 h42" stroke="#0a2e3a" stroke-width="7" fill="none" opacity=".6"/>' : ''}
  </svg>`;
}
