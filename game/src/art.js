// Original inline-SVG art: every creature and card icon is drawn from
// shapes here, so the game ships no image files and loads nothing external.

export function creatureArt(shape, hue, size) {
  const c = (l, s) => `hsl(${hue} ${s || 55}% ${l}%)`;
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe9a8"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#1a0f0a"/>`;
  const bodies = {
    imp: `<path d="M50 18 L34 4 L40 26 Z" fill="${c(32)}"/><path d="M70 18 L86 4 L80 26 Z" fill="${c(32)}"/>
      <ellipse cx="60" cy="52" rx="30" ry="34" fill="${c(42)}"/><ellipse cx="60" cy="66" rx="17" ry="20" fill="${c(58)}"/>
      ${eye(48, 44, 6)}${eye(72, 44, 6)}<path d="M46 62 Q60 72 74 62" stroke="#2a1208" stroke-width="3" fill="none"/>
      <path d="M52 64 l3 7 3-7 M64 64 l3 7 3-7" fill="#fff4d6"/>`,
    hound: `<ellipse cx="60" cy="58" rx="36" ry="26" fill="${c(38)}"/><circle cx="92" cy="44" r="17" fill="${c(44)}"/>
      <path d="M84 30 L76 12 L94 24 Z" fill="${c(30)}"/><path d="M100 30 L104 12 L112 28 Z" fill="${c(30)}"/>
      <ellipse cx="106" cy="52" rx="10" ry="7" fill="${c(55)}"/>${eye(94, 42, 4.5)}
      <path d="M26 50 Q6 40 10 22" stroke="${c(34)}" stroke-width="7" fill="none" stroke-linecap="round"/>
      <path d="M40 80 v14 M78 80 v14" stroke="${c(30)}" stroke-width="8" stroke-linecap="round"/>`,
    acolyte: `<path d="M60 6 Q92 22 88 58 L96 104 L24 104 L32 58 Q28 22 60 6Z" fill="${c(30)}"/>
      <ellipse cx="60" cy="44" rx="19" ry="23" fill="#14101f"/>${eye(52, 42, 4)}${eye(68, 42, 4)}
      <path d="M60 70 l7 14 -7 14 -7-14Z" fill="${c(62, 80)}"/>
      <path d="M34 84 Q60 74 86 84" stroke="${c(55, 70)}" stroke-width="4" fill="none"/>`,
    revenant: `<path d="M60 10 Q88 26 84 60 L90 102 Q74 88 64 100 Q52 86 40 100 Q30 88 30 60 Q32 26 60 10Z" fill="${c(36)}"/>
      <ellipse cx="60" cy="42" rx="18" ry="21" fill="${c(52)}"/>${eye(52, 40, 4.5)}${eye(68, 40, 4.5)}
      <path d="M48 58 Q60 52 72 58" stroke="#0b2530" stroke-width="3" fill="none"/>
      <path d="M38 78 q8-8 16 0 q8 8 16 0 q8-8 14 0" stroke="${c(70, 85)}" stroke-width="4" fill="none"/>`,
    golem: `<rect x="30" y="34" width="60" height="56" rx="14" fill="${c(34)}"/>
      <rect x="42" y="12" width="36" height="30" rx="9" fill="${c(42)}"/>${eye(52, 27, 4)}${eye(68, 27, 4)}
      <path d="M30 44 L8 66 M90 44 L112 66" stroke="${c(30)}" stroke-width="13" stroke-linecap="round"/>
      <path d="M44 60 q6-14 2-24 M66 66 q10-10 6-22 M82 58 q8-8 4-18" stroke="${c(55, 70)}" stroke-width="4" fill="none"/>
      <path d="M46 90 v12 M74 90 v12" stroke="${c(28)}" stroke-width="11" stroke-linecap="round"/>`,
    wraith: `<path d="M60 8 Q90 24 86 56 L94 100 L76 86 L64 102 L52 86 L38 100 L34 56 Q30 24 60 8Z" fill="${c(40)}" opacity="0.94"/>
      <ellipse cx="60" cy="42" rx="17" ry="21" fill="#e9e4f5"/>${eye(53, 40, 4)}${eye(67, 40, 4)}
      <path d="M50 60 Q60 54 70 60" stroke="#241a3a" stroke-width="3" fill="none"/>
      <path d="M42 22 L54 44 M80 20 L68 46" stroke="${c(72, 80)}" stroke-width="3"/>`,
    knight: `<path d="M38 104 L44 52 L76 52 L82 104Z" fill="${c(34)}"/><rect x="40" y="14" width="40" height="42" rx="12" fill="${c(46)}"/>
      <path d="M60 14 Q44 -4 30 4 Q48 8 52 20Z" fill="${c(58, 90)}"/>
      <rect x="47" y="32" width="26" height="6" rx="3" fill="#1c0d08"/>${eye(54, 35, 2.6)}${eye(67, 35, 2.6)}
      <circle cx="60" cy="76" r="13" fill="${c(55, 95)}"/><circle cx="60" cy="76" r="7" fill="#ffd98a"/>
      <path d="M84 40 L104 84" stroke="#cfd6dd" stroke-width="6" stroke-linecap="round"/>
      <path d="M36 56 L16 78 L30 96 L42 74Z" fill="${c(40)}"/>`,
    matriarch: `<ellipse cx="60" cy="64" rx="38" ry="34" fill="${c(36)}"/><circle cx="60" cy="34" r="21" fill="${c(46)}"/>
      ${eye(51, 32, 5)}${eye(69, 32, 5)}${eye(60, 22, 3.4)}
      <path d="M26 56 L4 44 M24 74 L2 74 M94 56 L116 44 M96 74 L118 74" stroke="${c(30)}" stroke-width="7" stroke-linecap="round"/>
      <circle cx="44" cy="70" r="7" fill="${c(60, 80)}"/><circle cx="62" cy="80" r="8" fill="${c(60, 80)}"/><circle cx="78" cy="66" r="6" fill="${c(60, 80)}"/>`,
    sovereign: `<path d="M34 106 L42 50 L78 50 L86 106Z" fill="${c(26)}"/>
      <path d="M40 22 L48 4 L57 18 L64 2 L72 18 L80 6 L82 26 L38 26Z" fill="#f2c14e"/>
      <ellipse cx="60" cy="40" rx="19" ry="21" fill="${c(44)}"/>${eye(52, 38, 4.5)}${eye(68, 38, 4.5)}
      <path d="M48 56 Q60 50 72 56" stroke="#20060a" stroke-width="3" fill="none"/>
      <path d="M42 52 Q22 66 16 98 L36 88Z" fill="${c(34, 80)}"/><path d="M78 52 Q98 66 104 98 L84 88Z" fill="${c(34, 80)}"/>
      <circle cx="60" cy="78" r="11" fill="#ff7a45"/><circle cx="60" cy="78" r="5" fill="#ffe1a8"/>`,
    warden: `<path d="M36 106 L44 54 L76 54 L84 106Z" fill="#33526e"/>
      <ellipse cx="60" cy="38" rx="18" ry="20" fill="#e8b98d"/>
      <path d="M40 34 Q44 12 60 10 Q78 12 80 34 Q70 24 60 25 Q48 24 40 34Z" fill="#27313d"/>
      ${eye(53, 38, 3.4)}${eye(67, 38, 3.4)}
      <path d="M52 50 Q60 54 68 50" stroke="#7a4a2a" stroke-width="3" fill="none"/>
      <path d="M44 60 L24 88 L38 98 L50 72Z" fill="#7a4a2a"/><path d="M76 58 L98 30" stroke="#d7dee6" stroke-width="6" stroke-linecap="round"/>
      <circle cx="60" cy="78" r="8" fill="#ff9a3d"/><circle cx="60" cy="78" r="3.6" fill="#ffe1a8"/>`,
  };
  const body = bodies[shape] || bodies.imp;
  return `<svg viewBox="0 0 120 112" width="${size}" height="${Math.round(size * 0.93)}" aria-hidden="true">${body}</svg>`;
}

const ICON_PATHS = {
  slash: 'M14 44 Q34 18 52 12 Q40 34 20 50Z', fangs: 'M18 12 L26 44 L34 18 L42 44 L50 12 L42 50 L26 50Z',
  axe: 'M34 8 Q56 16 52 38 Q40 30 34 34 L34 56 L27 56 L27 20Z', dart: 'M10 50 L50 14 L42 34 L54 30 L34 54 L36 42Z',
  shield: 'M32 6 L54 14 V32 Q54 50 32 58 Q10 50 10 32 V14Z', stance: 'M32 6 L54 14 V32 Q54 50 32 58 Q10 50 10 32 V14Z',
  step: 'M12 48 Q30 48 34 30 Q44 44 54 40 L54 50 Q34 56 12 54Z', flame: 'M32 4 Q48 24 44 40 Q40 54 32 56 Q20 52 20 38 Q20 26 28 18 Q28 28 34 30 Q32 16 32 4Z',
  breath: 'M10 24 Q30 12 44 22 M8 36 Q34 24 54 34 M14 48 Q32 40 46 46', venom: 'M32 6 Q50 28 50 40 Q50 56 32 56 Q14 56 14 40 Q14 28 32 6Z',
  dagger: 'M44 6 L54 16 L30 44 L22 36Z M18 40 L26 48 L16 58 L8 50Z', ash: 'M16 50 Q14 30 32 22 Q50 30 48 50Z M24 16 h4 M36 10 h4 M46 18 h4',
  crack: 'M32 6 L26 24 L38 30 L28 44 L36 58 L20 40 L30 32 L20 22Z', rally: 'M16 58 V8 L50 16 L16 28Z',
  swing: 'M12 12 Q44 8 54 34 Q36 30 20 40Z', siphon: 'M32 56 Q14 38 20 22 Q26 10 32 20 Q38 10 44 22 Q50 38 32 56Z',
  bash: 'M32 6 L54 14 V32 Q54 50 32 58 Q10 50 10 32 V14Z', fort: 'M12 58 V22 h10 V12 h8 v10 h8 V12 h8 v10 h6 v36Z',
  whirl: 'M32 8 a24 24 0 1 1 -17 7 M14 6 v12 h12', bloom: 'M32 30 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M32 6 v12 M12 20 l10 6 M52 20 l-10 6',
  lance: 'M8 54 L46 16 L58 6 L54 22 L20 58Z', stoke: 'M32 4 Q48 24 44 40 Q40 54 32 56 Q20 52 20 38 Q20 26 28 18 Q28 28 34 30 Q32 16 32 4Z',
  heart: 'M32 56 Q10 38 16 20 Q22 8 32 18 Q42 8 48 20 Q54 38 32 56Z', thorns: 'M32 58 V18 M32 34 L18 22 M32 28 L46 16 M32 44 L20 36 M32 40 L44 32',
  pact: 'M14 14 Q32 4 50 14 V50 Q32 40 14 50Z', wind: 'M8 22 Q34 10 48 20 Q54 30 44 34 M8 40 Q30 32 50 40',
  surge: 'M36 4 L16 36 H30 L24 60 L50 26 H36Z', exec: 'M28 58 L40 22 L48 14 L44 30 L36 58Z M12 20 L30 12 L34 20 L18 28Z',
  meteor: 'M40 28 a14 14 0 1 0 0.1 0 M14 8 L32 24 L26 30 L10 16Z M26 4 L38 18 L32 23 L21 10Z',
  flurry: 'M10 16 h30 M16 30 h34 M10 44 h28', inferno: 'M32 4 Q50 26 44 44 Q38 58 32 56 Q18 50 22 34 Q24 24 30 18 Q30 28 36 30 Q34 14 32 4Z',
  oath: 'M32 6 L54 14 V32 Q54 50 32 58 Q10 50 10 32 V14Z', cata: 'M32 4 L40 24 L58 28 L44 40 L48 58 L32 48 L16 58 L20 40 L6 28 L24 24Z',
  meditate: 'M32 14 a8 8 0 1 0 0.1 0 M16 54 Q32 36 48 54 M12 58 h40', chill: 'M32 6 v52 M14 16 l36 32 M50 16 L14 48 M32 6 l-7 9 M32 6 l7 9',
  wound: 'M14 14 L50 50 M50 14 L14 50',
};

export function cardArt(icon, color) {
  const d = ICON_PATHS[icon] || ICON_PATHS.slash;
  const stroked = ['breath', 'whirl', 'wind', 'thorns', 'chill', 'wound', 'flurry', 'bloom'].includes(icon);
  const paint = stroked
    ? `fill="none" stroke="${color}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"`
    : `fill="${color}"`;
  return `<svg viewBox="0 0 64 64" class="card-art" aria-hidden="true"><path d="${d}" ${paint}/></svg>`;
}
