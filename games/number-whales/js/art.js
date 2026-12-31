// 숫자고래 친구들 (Number Whales): shared drawing helpers, scenes, basket. Whales are in whales.js.
// Friends are translucent jelly seed-pods: n glowing seeds inside = the number n.

let uid = 0;
export const nextId = (p) => `${p}${(++uid).toString(36)}`;
export const r1 = (v) => Math.round(v * 10) / 10;

/* ------------------------------------------------------------------ */
/* Friends                                                             */
/* ------------------------------------------------------------------ */

const INK = '#3a2946';

// Hand-made round digits (60 x 100 box), so numerals look the same on every device.
const DIGITS = {
  0: { d: 'M30 7C13 7 8 28 8 50S13 93 30 93S52 72 52 50S47 7 30 7Z', x: 0, w: 60 },
  1: { d: 'M12 26L32 8V92', x: 2, w: 40 },
  2: { d: 'M9 30C9 15 19 7 31 7C44 7 52 16 52 28C52 48 26 66 10 92H54', x: 0, w: 62 },
  3: { d: 'M10 18C15 10 22 7 31 7C43 7 51 15 51 27C51 40 41 47 27 47C43 47 54 55 54 69C54 84 43 93 30 93C20 93 12 88 7 79', x: 0, w: 60 },
  4: { d: 'M41 92V8L6 67H57', x: 0, w: 63 },
  5: { d: 'M50 8H17L13 46C18 40 25 37 32 37C45 37 54 48 54 64C54 82 44 93 30 93C20 93 12 88 7 80', x: 0, w: 61 },
  6: { d: 'M44 8C24 17 9 40 9 65C9 82 18 93 31 93C44 93 53 83 53 69C53 54 44 45 32 45C20 45 10 53 9 66', x: 0, w: 61 },
  7: { d: 'M8 8H53C38 34 28 60 24 92', x: 0, w: 60 },
  8: { d: 'M30 47C18 47 11 38 11 27C11 15 19 7 30 7S49 15 49 27C49 38 42 47 30 47C16 47 7 57 7 70C7 84 16 93 30 93S53 84 53 70C53 57 44 47 30 47Z', x: 0, w: 60 },
  9: { d: 'M16 92C36 83 51 60 51 35C51 18 42 7 29 7C16 7 7 17 7 31C7 46 16 55 28 55C40 55 50 47 51 34', x: 0, w: 59 },
};

export function numeral(n, cx, cy, h, maxW) {
  const ds = String(n).split('').map((c) => DIGITS[c]);
  const gap = 12;
  const total = ds.reduce((a, d) => a + d.w, 0) + gap * (ds.length - 1);
  const s = Math.min(h / 114, maxW / (total + 12));
  let x = -total / 2;
  let out = '';
  for (const d of ds) {
    out += `<path d="${d.d}" transform="translate(${r1(x - d.x)} -50)"/>`;
    x += d.w + gap;
  }
  return `<g transform="translate(${r1(cx)} ${r1(cy)}) scale(${s.toFixed(3)})" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">${out}</g>`;
}

// Closed Catmull-Rom curve.
export const dot = (x, y, rx, ry) => `M${r1(x - rx)} ${r1(y)}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0z`;

// All seeds share three paths, so even 100 seeds stay cheap to paint.
export function eyes(kind, x, y, big) {
  const g = big ? 23 : kind === 'wide' ? 26 : 21;
  const open = (cx, rx = 9.5, ry = 11.5) =>
    `<ellipse cx="${cx}" cy="${y}" rx="${rx}" ry="${ry}" fill="${INK}"/><circle cx="${cx - 2.8}" cy="${y - 4.2}" r="${r1(rx * 0.4)}" fill="#fff"/><circle cx="${cx + 3.2}" cy="${y + 4.4}" r="${r1(rx * 0.2)}" fill="#fff" opacity=".85"/>`;
  const arc = (cx, up) => `<path d="M${cx - 9} ${y + (up ? 4 : -2)}Q${cx} ${y + (up ? -11 : 9)} ${cx + 9} ${y + (up ? 4 : -2)}" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>`;
  const a = x - g, b = x + g;
  let s;
  if (kind === 'sleep') s = arc(a, false) + arc(b, false);
  else if (kind === 'happy') s = open(a, 9, 11) + open(b, 9, 11) + `<path d="M${a - 8} ${y - 17}q6 -5 12 -2M${b + 8} ${y - 17}q-6 -5 -12 -2" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
  else if (kind === 'wink') s = open(a, 10, 12) + arc(b, true);
  else if (kind === 'lash') s = open(a) + open(b) + `<path d="M${a - 8} ${y - 7}l-6 -4M${a - 10} ${y - 1}l-6 -1M${b + 8} ${y - 7}l6 -4M${b + 10} ${y - 1}l6 -1" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`;
  else if (kind === 'star') {
    const st = (cx) => `<ellipse cx="${cx}" cy="${y}" rx="10.5" ry="12.5" fill="${INK}"/><path d="M${cx - 1} ${y - 10}q1.4 5.6 7 7q-5.6 1.4 -7 7q-1.4 -5.6 -7 -7q5.6 -1.4 7 -7z" fill="#fff"/><circle cx="${cx + 3}" cy="${y + 6.5}" r="2" fill="#fff" opacity=".85"/>`;
    s = st(a) + st(b);
  } else if (kind === 'wide') s = open(a, 10, 10.5) + open(b, 10, 10.5);
  else s = open(a, 10.5, 12.5) + open(b, 10.5, 12.5);
  return `<g class="fr-eyes">${s}</g>`;
}

export function mouth(kind, x, y) {
  const line = (d) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  const bowl = `M${x - 11} ${y - 2}Q${x} ${y + 1} ${x + 11} ${y - 2}Q${x + 9} ${y + 12} ${x} ${y + 12}Q${x - 9} ${y + 12} ${x - 11} ${y - 2}Z`;
  const box = `fill="#7c2440" stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
  const m = {
    smile: () => line(`M${x - 9} ${y}Q${x} ${y + 10} ${x + 9} ${y}`),
    tiny: () => line(`M${x - 4} ${y + 2}Q${x} ${y + 5} ${x + 4} ${y + 2}`),
    cat: () => line(`M${x - 11} ${y}Q${x - 6} ${y + 8} ${x} ${y}Q${x + 6} ${y + 8} ${x + 11} ${y}`),
    o: () => `<ellipse cx="${x}" cy="${y + 4}" rx="5.5" ry="6.5" ${box}/><ellipse cx="${x}" cy="${y + 7}" rx="3" ry="2.5" fill="#ff8fa3"/>`,
    open: () => `<path d="${bowl}" ${box}/><path d="M${x - 5} ${y + 9.5}Q${x} ${y + 4} ${x + 5} ${y + 9.5}Q${x} ${y + 12} ${x - 5} ${y + 9.5}Z" fill="#ff8fa3"/>`,
    teeth: () => `<path d="${bowl}" ${box}/><path d="M${x - 4.5} ${y + 0.5}h9v3a2 2 0 0 1 -2 2h-5a2 2 0 0 1 -2 -2z" fill="#fff"/>`,
    tongue: () => `<path d="M${x} ${y + 4}h8v5a4 4 0 0 1 -8 0z" fill="#ff8fa3" stroke="${INK}" stroke-width="2.5"/>` + line(`M${x - 10} ${y}Q${x} ${y + 9} ${x + 11} ${y - 1}`),
  };
  return `<g class="fr-mouth">${m[kind]()}</g>`;
}

export const ART_CSS = `
.friend{display:block}
.friend .fr-body,.friend .fr-eyes,.friend .fr-mouth,.friend .fr-sprout,
.friend .fr-arm-l,.friend .fr-arm-r,.friend .fr-foot-l,.friend .fr-foot-r{transform-box:fill-box}
.fr-body{transform-origin:50% 100%;animation:fr-breathe 2.6s ease-in-out var(--fr-d,0s) infinite}
.fr-eyes{transform-origin:50% 50%;animation:fr-blink 4.7s linear var(--fr-d,0s) infinite}
.fr-mouth{transform-origin:50% 0}
.fr-sprout{transform-origin:50% 100%;animation:fr-sway 3.1s ease-in-out var(--fr-d,0s) infinite}
.fr-arm-l{transform-origin:100% 0}
.fr-arm-r{transform-origin:0 0}
.fr-foot-l,.fr-foot-r{transform-origin:50% 0}
.wh-tail{transform-box:fill-box;transform-origin:0 100%;animation:fr-sway 2.2s ease-in-out var(--fr-d,0s) infinite}
.wh-spout{transform-box:fill-box;transform-origin:50% 100%;animation:wh-spout 1.9s ease-in-out var(--fr-d,0s) infinite}
.run .wh-tail{animation-duration:.6s}
@keyframes wh-spout{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.run .fr-body{animation:fr-waddle .52s ease-in-out infinite}
.run .fr-foot-l{animation:fr-step .52s ease-in-out infinite}
.run .fr-foot-r{animation:fr-step .52s ease-in-out -.26s infinite}
.run .fr-arm-l{animation:fr-swing-l .52s ease-in-out infinite}
.run .fr-arm-r{animation:fr-swing-r .52s ease-in-out infinite}
.happy .fr-body{animation:fr-jump .62s cubic-bezier(.4,0,.5,1) infinite}
.happy .fr-arm-l{animation:fr-cheer-l .31s ease-in-out infinite alternate}
.happy .fr-arm-r{animation:fr-cheer-r .31s ease-in-out infinite alternate}
.happy .fr-mouth{transform:scale(1.2)}
.happy .fr-foot-l,.happy .fr-foot-r{animation:none}
@keyframes fr-breathe{0%,100%{transform:scale(1,1)}50%{transform:scale(1.025,.965)}}
@keyframes fr-blink{0%,94%,100%{transform:scaleY(1)}97%{transform:scaleY(.08)}}
@keyframes fr-sway{0%,100%{transform:rotate(-6deg)}50%{transform:rotate(7deg)}}
@keyframes fr-waddle{0%,100%{transform:rotate(-4deg)}25%,75%{transform:translateY(-6px) scale(.98,1.03)}50%{transform:rotate(4deg)}}
@keyframes fr-step{0%,100%{transform:translate(-5px,0) rotate(16deg)}50%{transform:translate(5px,-5px) rotate(-18deg)}}
@keyframes fr-swing-l{0%,100%{transform:rotate(-12deg)}50%{transform:rotate(62deg)}}
@keyframes fr-swing-r{0%,100%{transform:rotate(-62deg)}50%{transform:rotate(12deg)}}
@keyframes fr-jump{0%,100%{transform:scale(1.08,.9)}22%{transform:translateY(-10px) scale(.95,1.07)}50%{transform:translateY(-32px) scale(1,1)}80%{transform:translateY(-5px) scale(.97,1.04)}}
@keyframes fr-cheer-l{from{transform:rotate(112deg)}to{transform:rotate(142deg)}}
@keyframes fr-cheer-r{from{transform:rotate(-112deg)}to{transform:rotate(-142deg)}}

.scene{display:block}
.sc-cloud{animation:sc-drift 34s ease-in-out infinite alternate}
.sc-cloud.b{animation-duration:47s;animation-direction:alternate-reverse}
.sc-rays,.sc-sway,.sc-bob{transform-box:fill-box}
.sc-rays{transform-origin:50% 50%;animation:sc-spin 90s linear infinite}
.sc-sway{transform-origin:50% 100%;animation:sc-sway 5.5s ease-in-out infinite}
.sc-sway.top{transform-origin:50% 0}
.sc-bob{animation:sc-bob 5s ease-in-out infinite}
.sc-shine{animation:sc-shine 4.5s ease-in-out infinite alternate}
.sc-fall{animation:sc-fall 13s linear infinite}
@keyframes sc-drift{from{transform:translateX(-45px)}to{transform:translateX(70px)}}
@keyframes sc-spin{to{transform:rotate(360deg)}}
@keyframes sc-sway{0%,100%{transform:rotate(-1.6deg)}50%{transform:rotate(1.8deg)}}
@keyframes sc-bob{0%,100%{transform:translate(0,0)}50%{transform:translate(14px,-9px)}}
@keyframes sc-shine{from{opacity:.35;transform:translateX(-14px)}to{opacity:.9;transform:translateX(14px)}}
@keyframes sc-fall{0%{transform:translate(0,-60px);opacity:0}8%{opacity:.95}50%{transform:translate(34px,280px)}85%{opacity:.9}100%{transform:translate(-8px,620px);opacity:0}}
@media (prefers-reduced-motion:reduce){
.friend *,.scene *{animation:none!important}
.happy .fr-arm-l{transform:rotate(130deg)}
.happy .fr-arm-r{transform:rotate(-130deg)}
}
`;

/* ------------------------------------------------------------------ */
/* Scenes (1600 x 900; ground begins near y=400)                       */
/* ------------------------------------------------------------------ */

export const SCENES = ['ocean', 'meadow', 'desert', 'jungle', 'beach', 'snow'];

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const at = (x, y, s, body, flip) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${flip ? -s : s} ${s})">${body}</g>`;
const anim = (cls, body, delay = 0, dur) => `<g class="${cls}" style="animation-delay:${delay}s${dur ? `;animation-duration:${dur}s` : ''}">${body}</g>`;
const vgrad = (id, stops) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</linearGradient>`;
const cloud = (c = '#fff', sh = '#dff0fb') => `<path d="M-92 24C-118 24 -120 -10 -90 -12C-88 -44 -46 -54 -28 -32C-14 -66 46 -62 50 -24C78 -36 104 -14 92 6C102 18 92 24 82 24Z" fill="${c}"/><path d="M-92 24C-108 24 -112 10 -104 0C-84 14 60 14 95 2C100 16 92 24 82 24Z" fill="${sh}"/>`;
function sun(x, y, r, core, ray) {
  let rays = '';
  for (let i = 0; i < 12; i++) rays += `<path d="M-13 ${-r - 12}Q-3 ${-r - 22} 0 ${-r - 46}Q3 ${-r - 22} 13 ${-r - 12}Q0 ${-r - 7} -13 ${-r - 12}Z" transform="rotate(${i * 30})"/>`;
  return `<g transform="translate(${x} ${y})"><circle r="${r + 62}" fill="${ray}" opacity=".18"/><circle r="${r + 30}" fill="${ray}" opacity=".25"/><g class="sc-rays" fill="${ray}">${rays}</g><circle r="${r}" fill="${core}"/><ellipse cx="${-r * 0.35}" cy="${-r * 0.4}" rx="${r * 0.25}" ry="${r * 0.15}" fill="#fff" opacity=".6" transform="rotate(-35 ${-r * 0.35} ${-r * 0.4})"/></g>`;
}
const tuft = (c) => `<path d="M-14 0Q-16 -14 -22 -20Q-8 -16 -5 -4Q-4 -22 2 -30Q6 -18 5 -4Q10 -16 22 -19Q14 -10 13 0Z" fill="${c}"/>`;
const flower = (c, k = '#ffd54a') => `<path d="M0 0Q2 -12 0 -22" stroke="#5aa544" stroke-width="4" fill="none" stroke-linecap="round"/><g transform="translate(0 -27)" fill="${c}"><circle cx="0" cy="-8" r="6.5"/><circle cx="7.6" cy="-2.5" r="6.5"/><circle cx="4.7" cy="6.5" r="6.5"/><circle cx="-4.7" cy="6.5" r="6.5"/><circle cx="-7.6" cy="-2.5" r="6.5"/><circle r="5" fill="${k}"/></g>`;
const roundTree = (a, b, t = '#9b6a43') => `<path d="M-11 0Q-6 -40 -8 -80H8Q6 -40 13 0Z" fill="${t}"/><path d="M0 -205C40 -210 62 -180 58 -152C84 -138 80 -92 48 -84C30 -64 -28 -64 -46 -84C-82 -90 -84 -138 -58 -152C-64 -180 -40 -208 0 -205Z" fill="${a}"/><path d="M-10 -192C-38 -190 -48 -168 -42 -146C-64 -136 -66 -112 -52 -102C-36 -122 -18 -130 -14 -150C-6 -164 -4 -180 -10 -192Z" fill="${b}" opacity=".75"/>`;
const cactus = (a = '#62b277', b = '#3f8d5b') => `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0 -6V-150M0 -56H-42V-98M0 -78H40V-128" stroke="${b}" stroke-width="42"/><path d="M0 -6V-150M0 -56H-42V-98M0 -78H40V-128" stroke="${a}" stroke-width="34"/><path d="M-6 -14V-148M7 -14V-144M-42 -70V-96M40 -92V-126" stroke="${b}" stroke-width="3" opacity=".6"/></g><g transform="translate(0 -172)"><circle cx="-8" r="8" fill="#ff8fb4"/><circle cx="8" r="8" fill="#ff8fb4"/><circle cy="-7" r="8" fill="#ffabc8"/><circle r="4" fill="#ffe07a"/></g>`;
const pine = (a, b, snow = '#fff') => {
  const tier = (y, w, h) => `<path d="M0 ${y - h}Q${w * 0.35} ${y - h * 0.4} ${w} ${y - 6}Q${w * 0.9} ${y + 8} ${w * 0.5} ${y}Q0 ${y + 14} ${-w * 0.5} ${y}Q${-w * 0.9} ${y + 8} ${-w} ${y - 6}Q${-w * 0.35} ${y - h * 0.4} 0 ${y - h}Z" fill="${a}"/><path d="M0 ${y - h}Q${w * 0.2} ${y - h * 0.62} ${w * 0.52} ${y - h * 0.36}Q${w * 0.28} ${y - h * 0.2} ${w * 0.12} ${y - h * 0.36}Q${-w * 0.08} ${y - h * 0.14} ${-w * 0.24} ${y - h * 0.36}Q${-w * 0.4} ${y - h * 0.24} ${-w * 0.52} ${y - h * 0.36}Q${-w * 0.2} ${y - h * 0.62} 0 ${y - h}Z" fill="${snow}"/>`;
  return `<rect x="-9" y="-34" width="18" height="36" rx="5" fill="${b}"/>` + tier(-28, 66, 90) + tier(-78, 54, 80) + tier(-124, 40, 74);
};
const frond = (len, w, c, vein) => `<path d="M0 0Q${len * 0.35} ${-w} ${len} ${w * 0.55}Q${len * 0.8} ${w * 0.3} ${len * 0.7} ${w * 0.62}Q${len * 0.6} ${w * 0.05} ${len * 0.5} ${w * 0.4}Q${len * 0.4} ${-w * 0.1} ${len * 0.3} ${w * 0.22}Q${len * 0.15} 0 0 0Z" fill="${c}"/><path d="M4 -2Q${len * 0.4} ${-w * 0.6} ${len * 0.92} ${w * 0.4}" fill="none" stroke="${vein}" stroke-width="3" opacity=".5"/>`;
function palm(c1 = '#57b65f', c2 = '#3d9850', trunk = '#b98352') {
  const f = [[-162, 130], [-20, 135], [-205, 118], [28, 122], [-120, 105], [-62, 110]];
  let rings = '';
  for (let i = 1; i < 8; i++) rings += `<path d="M${r1(-13 + i * i * 0.65)} ${-i * 32}q10 6 21 0" />`;
  return `<path d="M-15 0Q-6 -140 26 -262L44 -258Q20 -130 17 0Z" fill="${trunk}"/><g stroke="#8c5d36" stroke-width="3.5" fill="none" opacity=".55" stroke-linecap="round">${rings}</g><g transform="translate(35 -260)">` +
    anim('sc-sway', f.map(([a, l], i) => {
      const flip = Math.cos((a * Math.PI) / 180) < 0;
      return `<g transform="${flip ? `scale(-1 1) rotate(${180 - a > 180 ? 180 - a - 360 : 180 - a})` : `rotate(${a})`}">${frond(l, 42, i % 2 ? c1 : c2, '#2f7a3f')}</g>`;
    }).join('') + '<circle cx="-9" cy="8" r="12" fill="#8a5a36"/><circle cx="12" cy="10" r="12" fill="#9b683f"/>', -1) + '</g>';
}
const rock = (a, b) => `<path d="M-48 0C-58 -26 -34 -46 -8 -44C18 -52 52 -30 48 0Z" fill="${a}"/><path d="M-36 -16C-32 -32 -16 -38 0 -36C-12 -28 -22 -22 -24 -12Z" fill="${b}"/>`;
const bigLeaf = (c, v) => `<path d="M0 0C-70 -40 -78 -150 0 -230C78 -150 70 -40 0 0Z" fill="${c}"/><path d="M0 0V-205M0 -50L-38 -86M0 -50L38 -86M0 -95L-42 -132M0 -95L42 -132M0 -140L-30 -170M0 -140L30 -170" stroke="${v}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".55"/>`;
const butterfly = (c, d) => `<g fill="${c}"><ellipse cx="-10" cy="-6" rx="11" ry="9" transform="rotate(28 -10 -6)"/><ellipse cx="10" cy="-6" rx="11" ry="9" transform="rotate(-28 10 -6)"/><ellipse cx="-7" cy="7" rx="7" ry="6" fill="${d}"/><ellipse cx="7" cy="7" rx="7" ry="6" fill="${d}"/></g><path d="M0 -9V11M0 -9q-3 -8 -8 -9M0 -9q3 -8 8 -9" stroke="#5a4356" stroke-width="3" stroke-linecap="round" fill="none"/>`;

// Low-contrast specks: texture without distracting from the friends.
function specks(seed, count, y0, y1, make) {
  const r = rng(seed);
  let o = '';
  for (let i = 0; i < count; i++) {
    const y = y0 + (y1 - y0) * ((i + r()) / count);
    o += at(r() * 1600, y, 0.6 + ((y - 400) / 500) * 0.8, make(r));
  }
  return o;
}

const SCENE_ART = {
  ocean(id) {
    const weed = (x, y, s, c, d) => at(x, y, s, anim('sc-sway', `<path d="M-6 0C-30 -50 18 -90 -8 -150C-14 -180 0 -205 8 -220C10 -185 30 -160 18 -120C6 -80 34 -50 12 0Z" fill="${c}"/>`, d));
    const coral = (x, y, s, c) => at(x, y, s, `<path d="M0 0V-120M0 -40Q-50 -50 -52 -105M0 -62Q46 -70 50 -130M-44 -78Q-76 -84 -80 -112" fill="none" stroke="${c}" stroke-width="22" stroke-linecap="round"/>`);
    const fish = (x, y, s, c, flip, d) => at(x, y, s, anim('sc-bob', `<path d="M-34 0C-20 -26 18 -24 32 0C18 24 -20 26 -34 0ZM26 0L54 -20Q46 0 54 20Z" fill="${c}"/><circle cx="-17" cy="-5" r="4" fill="#2d3e55"/>`, d), flip);
    const bub = (x, y, r, d) => anim('sc-bob', `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" fill-opacity=".18" stroke="#fff" stroke-opacity=".7" stroke-width="3"/>`, d);
    return {
      defs: vgrad(id('w'), [[0, '#8fe3f5'], [0.45, '#4fbde3'], [1, '#2f8fca']]) + vgrad(id('s'), [[0, '#fbe6b3'], [1, '#eecb88']]),
      art: `<rect width="1600" height="900" fill="url(#${id('w')})"/>` +
        `<g fill="#fff" opacity=".16"><path d="M260 0H400L200 620H-40Z"/><path d="M700 0H800L720 560H540Z"/><path d="M1120 0H1290L1420 600H1190Z"/></g>` +
        `<path d="M0 470C180 380 330 440 480 430C680 400 760 470 960 430C1180 390 1380 440 1600 380V900H0Z" fill="#46abd6" opacity=".7"/>` +
        `<path d="M0 520C260 460 520 520 800 490C1100 460 1340 520 1600 470V900H0Z" fill="url(#${id('s')})"/>` +
        `<path d="M0 690C300 640 620 720 900 680C1200 640 1400 700 1600 670V900H0Z" fill="#e8c27c" opacity=".45"/>` +
        weed(60, 560, 1.3, '#3fae83', 0) + weed(125, 575, 1, '#63c796', -2) + coral(230, 550, 0.8, '#ff9aa2') +
        coral(1380, 540, 0.9, '#c79af0') + weed(1480, 560, 1.1, '#63c796', -1) + weed(1550, 575, 1.4, '#3fae83', -3) +
        fish(420, 240, 0.9, '#ffc65c', false, 0) + fish(520, 310, 0.6, '#ff9d7a', false, -2) + fish(1190, 260, 0.8, '#b9f0d8', true, -1) +
        [[330, 150, 16, 0], [350, 105, 9, -1], [920, 190, 13, -2], [1330, 130, 18, -3], [1300, 85, 8, -1], [90, 260, 12, -2]].map((b) => bub(...b)).join(''),
    };
  },
  meadow(g) {
    return {
      defs: vgrad(g('s'), [[0, '#8fd6ff'], [1, '#e6f8ff']]) + vgrad(g('g'), [[0, '#b5e57c'], [1, '#86cc58']]),
      art: `<rect width="1600" height="900" fill="url(#${g('s')})"/>` + sun(1330, 130, 62, '#ffe063', '#ffd23e') +
        anim('sc-cloud', at(300, 130, 1.25, cloud())) + anim('sc-cloud b', at(800, 85, 0.9, cloud()) + at(1090, 205, 0.65, cloud())) +
        `<path d="M0 340Q190 220 420 310T860 290T1260 270T1600 320V520H0Z" fill="#bfe6b8"/>` +
        `<path d="M0 370Q260 270 560 360T1100 345T1600 340V560H0Z" fill="#a3dc92"/>` +
        at(500, 368, 0.42, roundTree('#7cc777', '#a5dd8f')) + at(556, 372, 0.32, roundTree('#6fbd70', '#9bd68a')) + at(1050, 366, 0.4, roundTree('#7cc777', '#a5dd8f')) +
        // cottage
        `<g transform="translate(800 405) scale(1.15)"><path d="M-36 0V-38H36V0Z" fill="#fff3dc"/><path d="M-48 -34Q-20 -56 0 -78Q20 -56 48 -34Q0 -42 -48 -34Z" fill="#f08f74"/><path d="M-9 0V-18a9 9 0 0 1 18 0V0Z" fill="#a8764c"/><circle cx="23" cy="-20" r="6" fill="#a9dcf2"/></g>` +
        `<path d="M0 425Q300 368 700 402T1600 392V900H0Z" fill="url(#${g('g')})"/>` +
        `<path d="M790 403H811Q858 424 834 444Q800 466 838 492Q800 500 786 488Q756 462 800 438Q820 424 790 403Z" fill="#eeeab4" opacity=".7"/>` +
        anim('sc-sway', at(118, 436, 1.35, roundTree('#5fb760', '#8fd47c')), 0, 7) + anim('sc-sway', at(1500, 424, 1.1, roundTree('#68bf62', '#97d97f')), -2, 6.5) +
        `<path d="M0 640Q420 560 860 620T1600 590V900H0Z" fill="#7fc653" opacity=".28"/>` +
        specks(3, 22, 455, 885, () => `<g opacity=".5">${tuft('#6fba48')}</g>`) +
        [[52, 500, '#fff'], [205, 478, '#ffb3cf'], [1390, 470, '#fff'], [1560, 520, '#ffc9a3'], [40, 720, '#ffb3cf'], [1562, 742, '#fff'], [90, 860, '#fff'], [1500, 868, '#d9c0ff']].map(([x, y, c], i) => anim('sc-sway', at(x, y, 1 + (y - 450) / 700, flower(c)), -i)).join('') +
        anim('sc-bob', at(395, 330, 1, butterfly('#ffb84d', '#ff9478'))) + anim('sc-bob', at(1210, 350, 0.8, butterfly('#c7a4ff', '#9d7bea')), -2),
    };
  },
  desert(g) {
    return {
      defs: vgrad(g('s'), [[0, '#ffc98a'], [0.7, '#ffe9c4'], [1, '#fff4dc']]) + vgrad(g('g'), [[0, '#fbdc9a'], [1, '#efbf73']]),
      art: `<rect width="1600" height="900" fill="url(#${g('s')})"/>` + sun(330, 140, 70, '#fff0a0', '#ffd15e') +
        anim('sc-cloud', at(870, 105, 0.95, cloud('#fff8ec', '#ffe6cb'))) + anim('sc-cloud b', at(1330, 165, 0.75, cloud('#fff8ec', '#ffe6cb'))) +
        // mesas
        `<path d="M560 380L592 262Q596 248 612 250L742 246Q758 246 762 262L806 410H552Z" fill="#eaa57c"/><path d="M581 304L592 262Q596 248 612 250L742 246Q758 246 762 262L775 304Q680 318 581 304Z" fill="#f3b98f"/>` +
        `<path d="M1010 390L1046 226Q1050 212 1066 212L1130 208Q1148 208 1152 222L1200 390Z" fill="#e59a73"/><path d="M1030 300L1046 226Q1050 212 1066 212L1130 208Q1148 208 1152 222L1174 300Q1100 314 1030 300Z" fill="#efb088"/>` +
        `<path d="M0 350Q200 270 470 350T980 345T1600 310V560H0Z" fill="#f6c98a"/><path d="M0 390Q330 320 660 385T1240 370T1600 375V560H0Z" fill="#f3bd78"/>` +
        // oasis
        `<ellipse cx="850" cy="392" rx="120" ry="13" fill="#86d3dc"/><path d="M780 389q30 -5 56 0M860 395q26 -4 50 0" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" class="sc-shine"/>` +
        at(762, 390, 0.42, palm()) + at(938, 392, 0.34, palm(), true) +
        `<path d="M0 420Q360 370 800 408T1600 396V900H0Z" fill="url(#${g('g')})"/>` +
        at(122, 462, 1.35, cactus()) + at(232, 446, 0.62, cactus()) + at(1486, 454, 1.2, cactus('#6dbb7c', '#45925f'), true) + at(1362, 428, 0.5, cactus()) +
        at(1585, 500, 0.9, rock('#d99a6c', '#ecb78b')) + at(20, 492, 0.8, rock('#d99a6c', '#ecb78b')) +
        `<g fill="none" stroke="#e2a95d" stroke-width="7" stroke-linecap="round" opacity=".38"><path d="M330 520Q520 485 740 518T1130 510"/><path d="M80 640Q340 592 640 636T1240 618"/><path d="M640 750Q900 712 1180 750T1540 738"/><path d="M90 830Q330 795 600 832"/></g>` +
        specks(8, 22, 460, 885, () => '<ellipse rx="9" ry="4" fill="#d99f5a" opacity=".45"/>') +
        anim('sc-sway', at(56, 800, 1.1, tuft('#b9a95a')), -1) + anim('sc-sway', at(1540, 700, 1, tuft('#b9a95a')), -2),
    };
  },
  jungle(g) {
    const vine = (x, len, d) => {
      let leaves = '';
      for (let i = 1; i < len / 34; i++) leaves += `<path d="M0 0Q18 -14 32 4Q14 16 0 0Z" fill="${i % 2 ? '#5fbd62' : '#48a653'}" transform="translate(${r1(Math.sin(i) * 5)} ${i * 34}) ${i % 2 ? '' : 'scale(-1 1)'} rotate(24)"/>`;
      return `<g transform="translate(${x} -20)">${anim('sc-sway top', `<path d="M0 0Q12 ${len * 0.3} 0 ${len * 0.55}T0 ${len}" fill="none" stroke="#3c8a48" stroke-width="7" stroke-linecap="round"/>${leaves}`, d, 6)}</g>`;
    };
    const trunk = (x, w, c, c2) => `<path d="M${x - w * 1.5} 440Q${x - w * 0.6} 380 ${x - w * 0.5} 250V-10H${x + w * 0.5}V250Q${x + w * 0.6} 380 ${x + w * 1.6} 440Z" fill="${c}"/><path d="M${x - w * 0.2} 380Q${x - w * 0.15} 200 ${x - w * 0.2} 30M${x + w * 0.2} 340Q${x + w * 0.15} 240 ${x + w * 0.2} 120" stroke="${c2}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/>`;
    const canopy = (y, c, seed, amp) => {
      const r = rng(seed); let d = `M-20 -20V${y}`; let x = -20;
      while (x < 1620) { const w = 90 + r() * 80; const e = y + (Math.abs(x - 800) / 800) * amp + r() * 16; d += `Q${r1(x + w / 2)} ${r1(e + 52)} ${r1(x + w)} ${r1(e)}`; x += w; }
      return `<path d="${d}V-20Z" fill="${c}"/>`;
    };
    return {
      defs: vgrad(g('s'), [[0, '#a5e6c4'], [1, '#effbd2']]) + vgrad(g('g'), [[0, '#a9d977'], [1, '#79bd5b']]) + vgrad(g('w'), [[0, '#8adbe0'], [1, '#55bdd2']]),
      art: `<rect width="1600" height="900" fill="url(#${g('s')})"/>` +
        `<g class="sc-shine" fill="#fffbd0" opacity=".5"><path d="M700 -10L560 400H690L770 -10Z" opacity=".5"/><path d="M880 -10L850 400H1000L950 -10Z" opacity=".4"/></g>` +
        `<path d="M0 260Q120 170 260 240T520 235T800 260T1080 230T1340 240T1600 210V480H0Z" fill="#a4dba0"/>` +
        `<path d="M0 320Q90 240 210 300T450 300T690 325T960 305T1220 310T1440 290T1600 300V480H0Z" fill="#7fc886"/>` +
        at(470, 385, 0.72, palm('#58b36b', '#429a5b', '#9d7650')) + at(1120, 380, 0.66, palm('#58b36b', '#429a5b', '#9d7650'), true) +
        `<path d="M0 352Q220 325 520 352T1080 345T1600 350V500H0Z" fill="#69b765"/>` +
        // river
        `<path d="M0 392Q300 352 620 382T1160 372T1600 384V500H0Z" fill="url(#${g('w')})"/>` +
        `<g class="sc-shine" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"><path d="M350 392q38 -8 74 0M700 398q30 -7 62 0M1010 390q34 -8 66 0M1240 396q24 -6 50 0"/></g>` +
        `<g><ellipse cx="570" cy="404" rx="34" ry="8" fill="#5cb25f"/><ellipse cx="905" cy="396" rx="28" ry="7" fill="#5cb25f"/><circle cx="578" cy="397" r="8" fill="#ff9fc4"/><circle cx="568" cy="397" r="7" fill="#ffc4dc"/></g>` +
        trunk(150, 84, '#9a7450', '#7b5a3c') + trunk(1470, 92, '#94704d', '#765639') +
        canopy(88, '#4fa65a', 5, 90) + canopy(44, '#3b8f4d', 9, 90) +
        vine(330, 300, 0) + vine(415, 190, -2) + vine(1250, 260, -1) + vine(1180, 170, -3) + vine(40, 330, -2.5) + vine(1570, 320, -1.5) +
        `<path d="M0 440Q340 402 760 428T1600 418V900H0Z" fill="url(#${g('g')})"/><path d="M0 660Q440 590 900 640T1600 610V900H0Z" fill="#6fb552" opacity=".25"/>` +
        specks(21, 20, 480, 885, () => `<g opacity=".45">${tuft('#5ca449')}</g>`) +
        anim('sc-sway', at(20, 520, 0.8, `<g transform="rotate(24)">${bigLeaf('#4aa65a', '#2f7f43')}</g><g transform="rotate(62)">${bigLeaf('#62bb63', '#3b8f4a')}</g>`), 0, 7) +
        anim('sc-sway', at(1582, 515, 0.8, `<g transform="rotate(-24)">${bigLeaf('#4aa65a', '#2f7f43')}</g><g transform="rotate(-62)">${bigLeaf('#62bb63', '#3b8f4a')}</g>`), -2, 7) +
        [[262, 468, '#ff9b7d'], [1345, 462, '#ffb3d1'], [60, 780, '#ffd0e2'], [1545, 800, '#ffbd8a']].map(([x, y, c], i) => anim('sc-sway', at(x, y, 1.25, flower(c, '#fff2a8')), -i)).join('') +
        anim('sc-bob', at(640, 270, 1.1, butterfly('#5fc3f2', '#3f9bd8')), -1) + anim('sc-bob', at(1010, 300, 0.85, butterfly('#ffcb4d', '#ff9f5a')), -3),
    };
  },
  beach(g) {
    const star = (c, d) => `<path d="M0 -26Q6 -9 9 -8Q24 -9 26 -6Q15 4 14 8Q18 22 15 24Q3 16 0 16Q-3 16 -15 24Q-18 22 -14 8Q-15 4 -26 -6Q-24 -9 -9 -8Q-6 -9 0 -26Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/>`;
    const shell = (c, d) => `<path d="M0 14L-9 6C-28 2 -26 -20 0 -22C26 -20 28 2 9 6Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round"/><path d="M0 8V-16M-4 6L-14 -12M4 6L14 -12" stroke="${d}" stroke-width="2.5" stroke-linecap="round"/>`;
    return {
      defs: vgrad(g('s'), [[0, '#7fd0ff'], [1, '#e2f7ff']]) + vgrad(g('w'), [[0, '#3fb5dd'], [1, '#93e6e4']]) + vgrad(g('g'), [[0, '#ffeec2'], [1, '#f7d695']]),
      art: `<rect width="1600" height="900" fill="url(#${g('s')})"/>` + sun(1180, 120, 60, '#ffe36b', '#ffd548') +
        anim('sc-cloud', at(430, 120, 1.1, cloud())) + anim('sc-cloud b', at(850, 190, 0.7, cloud())) +
        // island
        `<path d="M560 292Q640 236 730 262Q800 240 860 292Z" fill="#8fd09a"/><path d="M540 294Q700 272 880 294Z" fill="#f8e3ae"/>` + at(690, 268, 0.24, palm()) +
        `<rect y="288" width="1600" height="190" fill="url(#${g('w')})"/>` +
        `<g class="sc-shine" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"><path d="M330 318q22 -7 44 0t44 0M940 312q22 -7 44 0t44 0M620 345q26 -8 52 0t52 0M1180 350q26 -8 52 0t52 0M420 372q26 -8 52 0"/></g>` +
        // sailboat
        anim('sc-bob', at(1010, 318, 0.9, '<path d="M-46 0H46Q36 26 18 26H-20Q-38 26 -46 0Z" fill="#e88363"/><path d="M0 -4V-92" stroke="#94694a" stroke-width="5" stroke-linecap="round"/><path d="M6 -88Q48 -54 44 -12H6Z" fill="#fff8ea"/><path d="M-6 -72Q-34 -44 -32 -12H-6Z" fill="#b8e6d4"/>'), 0, 7) +
        `<path d="M0 424Q200 392 420 414T860 402T1260 410T1600 392V520H0Z" fill="#c4f2ec"/><path d="M0 434Q200 402 420 424T860 412T1260 420T1600 402V520H0Z" fill="#fff"/>` +
        `<path d="M0 446Q200 414 420 436T860 424T1260 432T1600 414V900H0Z" fill="#f2d9a0"/><path d="M0 462Q200 430 420 452T860 440T1260 448T1600 430V900H0Z" fill="url(#${g('g')})"/>` +
        at(92, 505, 1.35, palm()) + at(1520, 485, 1.2, palm(), true) + `<path d="M-10 512Q90 478 210 512ZM1420 492Q1520 460 1620 494Z" fill="#f3d391"/>` +
        `<g fill="none" stroke="#e6bd76" stroke-width="7" stroke-linecap="round" opacity=".35"><path d="M400 560Q600 530 820 556"/><path d="M880 670Q1080 640 1320 668"/><path d="M200 760Q440 726 690 760"/></g>` +
        specks(14, 26, 500, 885, () => '<ellipse rx="6" ry="3" fill="#dfb36c" opacity=".5"/>') +
        at(70, 680, 1.1, star('#ff9f86', '#df6f58')) + at(1540, 640, 1, shell('#ffd3e0', '#dd8fab')) + at(1500, 840, 1.2, star('#ffc05e', '#d98f2b')) + at(110, 850, 1.1, shell('#fff1dc', '#d9b083')),
    };
  },
  snow(g) {
    const r = rng(77);
    let flakes = '';
    for (let i = 0; i < 18; i++) flakes += `<g transform="translate(${r1(((i + r()) / 18) * 1600)} 0)"><circle class="sc-fall" style="animation-delay:${r1(-r() * 14)}s;animation-duration:${r1(11 + r() * 7)}s" r="${r1(4 + r() * 4)}" fill="#fff"/></g>`;
    const peak = (x, y, w, h, c) => `<path d="M${x - w} ${y}Q${x - w * 0.4} ${y - h * 0.55} ${x - 24} ${y - h + 12}Q${x} ${y - h - 10} ${x + 24} ${y - h + 12}Q${x + w * 0.4} ${y - h * 0.55} ${x + w} ${y}Z" fill="${c}"/><path d="M${x - w * 0.36} ${y - h * 0.58}Q${x - w * 0.18} ${y - h * 0.83} ${x - 24} ${y - h + 12}Q${x} ${y - h - 10} ${x + 24} ${y - h + 12}Q${x + w * 0.18} ${y - h * 0.83} ${x + w * 0.36} ${y - h * 0.58}Q${x + w * 0.24} ${y - h * 0.5} ${x + w * 0.14} ${y - h * 0.62}Q${x} ${y - h * 0.44} ${x - w * 0.12} ${y - h * 0.62}Q${x - w * 0.25} ${y - h * 0.5} ${x - w * 0.36} ${y - h * 0.58}Z" fill="#fff"/>`;
    return {
      defs: vgrad(g('s'), [[0, '#9ccbf2'], [0.7, '#dcecfb'], [1, '#fdeef0']]) + vgrad(g('g'), [[0, '#f3f9ff'], [1, '#c9def3']]),
      art: `<rect width="1600" height="900" fill="url(#${g('s')})"/>` + sun(270, 135, 52, '#fff3bd', '#ffe89a') +
        anim('sc-cloud', at(620, 110, 1, cloud('#fff', '#e4eefa'))) + anim('sc-cloud b', at(1400, 120, 0.85, cloud('#fff', '#e4eefa'))) +
        peak(470, 390, 300, 200, '#b4cbe9') + peak(1210, 390, 330, 225, '#b4cbe9') + peak(820, 400, 370, 270, '#9fbce2') +
        `<path d="M0 360Q260 300 560 362T1130 352T1600 340V560H0Z" fill="#d5e6f6"/>` +
        [[400, 372, 0.42], [446, 378, 0.52], [1120, 370, 0.44], [1170, 376, 0.56], [1222, 372, 0.4]].map(([x, y, s]) => at(x, y, s, pine('#7fb3a6', '#94745c'))).join('') +
        // cabin
        `<g transform="translate(745 414) scale(1.1)"><path d="M-50 0V-44H50V0Z" fill="#b98360"/><path d="M-50 -14H50M-50 -29H50" stroke="#9c6a4b" stroke-width="3"/><path d="M-66 -40Q-30 -70 0 -94Q30 -70 66 -40Q50 -32 34 -40Q16 -30 0 -40Q-18 -30 -34 -40Q-50 -32 -66 -40Z" fill="#fff"/><path d="M-10 0V-22a10 10 0 0 1 20 0V0Z" fill="#7c523a"/><rect x="22" y="-30" width="16" height="15" rx="4" fill="#ffe28a"/><rect x="-38" y="-30" width="16" height="15" rx="4" fill="#ffe28a"/></g>` +
        `<path d="M0 424Q340 376 760 408T1600 398V900H0Z" fill="url(#${g('g')})"/>` +
        at(105, 462, 1.35, pine('#5fa08f', '#8a6a52')) + at(232, 440, 0.88, pine('#6fae9b', '#8a6a52')) + at(1500, 458, 1.4, pine('#5fa08f', '#8a6a52')) + at(1375, 434, 0.8, pine('#6fae9b', '#8a6a52')) +
        `<path d="M0 630Q420 560 880 616T1600 590V900H0Z" fill="#b5d0ec" opacity=".3"/><path d="M0 800Q500 745 980 795T1600 770V900H0Z" fill="#b5d0ec" opacity=".28"/>` +
        `<g fill="none" stroke="#b3cee9" stroke-width="7" stroke-linecap="round" opacity=".5"><path d="M380 520Q540 495 700 518"/><path d="M960 560Q1120 536 1290 560"/><path d="M150 700Q300 676 450 700"/><path d="M1080 730Q1230 706 1400 730"/></g>` +
        at(30, 560, 0.9, rock('#a9bfd8', '#fff')) + at(1580, 580, 1, rock('#a9bfd8', '#fff')) + flakes,
    };
  },
};

export function sceneSVG(name) {
  const id = nextId('sc');
  const { defs, art } = (SCENE_ART[name] || SCENE_ART.meadow)((k) => id + k);
  return `<svg class="scene scene-${SCENE_ART[name] ? name : 'meadow'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="100%" height="100%" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>${defs}</defs>${art}</svg>`;
}

/* ------------------------------------------------------------------ */
/* Basket (put friends between back and front)                         */
/* ------------------------------------------------------------------ */

const basketOpen = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 260" width="100%" height="100%" aria-hidden="true" style="display:block;overflow:visible">';

// Short slanted strands along the rim ellipse, front or back half.
function braid(from, to, count) {
  let o = '';
  for (let i = 0; i <= count; i++) {
    const a = from + ((to - from) * i) / count;
    const x = 200 + 180 * Math.cos(a), y = 78 + 36 * Math.sin(a);
    o += `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="16" ry="9.5" transform="rotate(${r1(-28 - 30 * Math.cos(a))} ${r1(x)} ${r1(y)})" fill="${i % 2 ? '#e9b877' : '#dba462'}" stroke="#a56f38" stroke-width="2.5"/>`;
  }
  return o;
}

export function basketBackSVG() {
  const id = nextId('bk');
  return basketOpen + `<defs>${vgrad(id, [[0, '#7d5029'], [1, '#b07a43']])}</defs>` +
    `<ellipse cx="200" cy="78" rx="180" ry="36" fill="url(#${id})"/>` +
    `<path d="M50 66Q200 34 350 66M34 80Q200 50 366 80" fill="none" stroke="#66401f" stroke-width="3" opacity=".4"/>` +
    braid(Math.PI, Math.PI * 2, 24) + '</svg>';
}

export function basketFrontSVG() {
  const id = nextId('bk');
  const shape = 'M20 78C24 140 36 200 56 232C70 254 330 254 344 232C364 200 376 140 380 78A180 36 0 0 1 20 78Z';
  let weave = '';
  const rows = 8, cols = 13;
  for (let r = 0; r < rows; r++) {
    const half = 184 - r * 5.5;
    const y = (t) => 90 + r * 19.5 + (30 - r * 1.5) * (1 - t * t);
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2) continue;
      const t0 = -1 + ((c - 0.34) / cols) * 2, t1 = -1 + ((c + 1.34) / cols) * 2, tm = (t0 + t1) / 2;
      weave += `M${r1(200 + t0 * half)} ${r1(y(t0))}Q${r1(200 + tm * half)} ${r1(y(tm) - 3)} ${r1(200 + t1 * half)} ${r1(y(t1))}`;
    }
  }
  let ribs = '';
  for (let c = 0; c < cols; c++) {
    const t = -1 + ((c + 0.5) / cols) * 2;
    ribs += `M${r1(200 + t * 184)} 78L${r1(200 + t * 145)} 256`;
  }
  return basketOpen + `<defs><clipPath id="${id}c"><path d="${shape}"/></clipPath><linearGradient id="${id}g"><stop offset="0" stop-color="#8a5526" stop-opacity=".45"/><stop offset=".25" stop-color="#fff0cf" stop-opacity=".12"/><stop offset=".7" stop-color="#8a5526" stop-opacity="0"/><stop offset="1" stop-color="#8a5526" stop-opacity=".5"/></linearGradient></defs>` +
    `<path d="${shape}" fill="#b47c43"/><g clip-path="url(#${id}c)" fill="none" stroke-linecap="round"><path d="${ribs}" stroke="#cf9a5c" stroke-width="15"/><path d="${weave}" stroke="#a16b36" stroke-width="19"/><path d="${weave}" stroke="#ebbd7f" stroke-width="14.5"/><path d="${weave}" stroke="#f8d9a6" stroke-width="3.5" transform="translate(0 -3.5)" opacity=".8"/></g>` +
    `<path d="${shape}" fill="url(#${id}g)" stroke="#a16b36" stroke-width="3"/>` + braid(0, Math.PI, 24) +
    `<g transform="translate(200 122)" stroke="#3d8f34" stroke-width="2.5" stroke-linejoin="round"><path d="M0 0C-14 -26 -44 -24 -56 -6C-40 12 -14 14 0 0Z" fill="#7fce5c"/><path d="M0 0C14 -26 44 -24 56 -6C40 12 14 14 0 0Z" fill="#6cc24a"/><path d="M-8 -2Q-24 -8 -42 -6M8 -2Q24 -8 42 -6" fill="none" stroke-linecap="round" opacity=".6"/><circle r="11" fill="#ffd9ea" stroke="#d9759f"/></g></svg>`;
}
