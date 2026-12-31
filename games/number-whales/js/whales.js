// 숫자고래 친구들: 1~20은 저마다 다른 고래. 1~10은 숫자만큼 물방울을 뿜고, 11부터는 이마에 진주가 10개씩 줄지어 있다.
import { nextId, r1, numeral, dot, eyes, mouth } from './art.js';

// w 몸 반폭, t 정수리 높이, hx 머리 둥글기, c [밝은, 중간, 진한 색]
const WHALES = {
  1: { w: 70, t: 98, hx: 0.62, c: ['#fffaf2', '#f3dfd3', '#b98f85'], eyes: 'big', mouth: 'smile' },                       // 흰고래
  2: { w: 72, t: 102, hx: 0.55, c: ['#d5dcec', '#9aa9c9', '#5a6a92'], eyes: 'lash', mouth: 'smile', tusk: 1, spots: 1 },    // 외뿔고래
  3: { w: 74, t: 100, hx: 0.5, c: ['#50597a', '#2c3350', '#171b30'], eyes: 'wide', mouth: 'open', orca: 1, dorsal: 1 },     // 범고래
  4: { w: 80, t: 106, hx: 0.66, c: ['#8fd0ee', '#4b9fcb', '#25638d'], eyes: 'happy', mouth: 'cat', grooves: 1 },            // 대왕고래
  5: { w: 72, t: 98, hx: 0.52, c: ['#7fdccb', '#37a596', '#1b665f'], eyes: 'wink', mouth: 'tongue', bumps: 1, longFin: 1, grooves: 1 }, // 혹등고래
  6: { w: 70, t: 88, hx: 0.86, c: ['#c9b3a6', '#957a6d', '#5c463d'], eyes: 'big', mouth: 'teeth' },                        // 향고래
  7: { w: 78, t: 100, hx: 0.6, c: ['#8fa79a', '#566f64', '#2f4239'], eyes: 'lash', mouth: 'open', cap: 1 },                 // 긴수염고래
  8: { w: 74, t: 96, hx: 0.46, c: ['#ffe3a1', '#e0ac4e', '#96691f'], eyes: 'happy', mouth: 'tongue', dorsal: 1, grooves: 1 }, // 참고래
  9: { w: 76, t: 102, hx: 0.42, c: ['#efb48e', '#c67850', '#7f4327'], eyes: 'wide', mouth: 'teeth', spots: 1 },             // 부리고래
  10: { w: 80, t: 100, hx: 0.6, c: ['#8d8be0', '#4f4aa8', '#2b2766'], eyes: 'big', mouth: 'open', stars: 1 },              // 별고래
  0: { w: 68, t: 104, hx: 0.6, c: ['#ffffff', '#d3eef8', '#7fb4c9'], eyes: 'sleep', mouth: 'smile', ghost: 1 },           // 투명 고래
};
const TEEN = { teen: 1, big: 1, w: 84, t: 54, hx: 0.76 };
Object.assign(WHALES, {
  11: { ...TEEN, c: ['#ffd9d2', '#f0958c', '#a84c4c'], eyes: 'happy', mouth: 'smile', hat: 'shell' },
  12: { ...TEEN, c: ['#d3f2f6', '#69bccb', '#2b7180'], eyes: 'big', mouth: 'open', stripes: 1 },
  13: { ...TEEN, c: ['#f5d6ea', '#cf86b3', '#87456f'], eyes: 'lash', mouth: 'cat', hat: 'heart' },
  14: { ...TEEN, c: ['#dfe9b0', '#a3b552', '#5f6d23'], eyes: 'wink', mouth: 'tongue', hat: 'weed', spots: 1 },
  15: { ...TEEN, c: ['#bcd3f7', '#6489cf', '#304f8f'], eyes: 'wide', mouth: 'teeth', hat: 'starfish', grooves: 1 },
  16: { ...TEEN, c: ['#e5d8f3', '#a68fc9', '#624b88'], eyes: 'lash', mouth: 'smile', tusk: 1 },
  17: { ...TEEN, c: ['#c4efd3', '#62b98a', '#2a7150'], eyes: 'happy', mouth: 'open', hat: 'flower', grooves: 1 },
  18: { ...TEEN, c: ['#ffe0c2', '#e79a5b', '#985424'], eyes: 'wink', mouth: 'teeth', dorsal: 1, stripes: 1 },
  19: { ...TEEN, c: ['#7f93c2', '#3b4c80', '#1c2749'], eyes: 'big', mouth: 'cat', hat: 'moon', stars: 1 },
  20: { ...TEEN, c: ['#f2a9b6', '#b8405f', '#6f1d36'], eyes: 'star', mouth: 'open', hat: 'crown', grooves: 1 },
});
// 정수리(0,0)에 얹는 장식
const HATS = {
  shell: '<path d="M-22 4C-30 -18 -14 -34 0 -34S30 -18 22 4Q0 12 -22 4Z" fill="#fff0c9" stroke="#b98a4a" stroke-width="3"/><path d="M0 4V-28M-8 4L-15 -22M8 4L15 -22" stroke="#b98a4a" stroke-width="2.5" fill="none"/>',
  heart: '<path d="M0 4C-34 -16 -20 -40 0 -24C20 -40 34 -16 0 4Z" fill="#ff6f8f" stroke="#a83253" stroke-width="3"/>',
  weed: '<g fill="#3fa36b" stroke="#23693f" stroke-width="2.5"><path d="M-6 4C-26 -6 -34 -20 -26 -34C-16 -24 -4 -14 -2 4Z"/><path d="M2 4C16 -6 34 -14 32 -32C16 -28 4 -14 0 4Z"/><path d="M-6 4C-12 -18 -2 -30 4 -44C12 -28 10 -12 6 4Z"/></g>',
  starfish: '<path d="M0 -38L8 -20L27 -19L13 -6L18 9L0 1L-18 9L-13 -6L-27 -19L-8 -20Z" fill="#ffa45c" stroke="#b35c1e" stroke-width="3" stroke-linejoin="round"/>',
  flower: '<g fill="#fff" stroke="#c98aa6" stroke-width="2.5"><circle cx="0" cy="-28" r="9"/><circle cx="12" cy="-19" r="9"/><circle cx="8" cy="-5" r="9"/><circle cx="-8" cy="-5" r="9"/><circle cx="-12" cy="-19" r="9"/></g><circle cy="-15" r="8" fill="#ffd257"/>',
  moon: '<path d="M8 -40A21 21 0 1 0 20 -8A17 17 0 0 1 8 -40Z" fill="#ffe58c" stroke="#b18a2c" stroke-width="3" stroke-linejoin="round"/>',
  crown: '<path d="M-28 6L-32 -26L-14 -12L0 -36L14 -12L32 -26L28 6Q0 12 -28 6Z" fill="#ffd34d" stroke="#a87512" stroke-width="3" stroke-linejoin="round"/><g fill="#59c3e8"><circle cx="0" cy="-6" r="4.5"/><circle cx="-16" cy="-4" r="3.500"/><circle cx="16" cy="-4" r="3.500"/></g>',
};
const TENS_HUE = [0, 168, 268, 205, 22, 330, 95, 45, 232, 188, 285];

function spec(n) {
  if (WHALES[n]) return WHALES[n];
  const h = TENS_HUE[Math.floor(n / 10)] + (n % 10) * 3;
  return { big: 1, w: 84, t: 40, hx: 0.86, c: [`hsl(${h} 75% 84%)`, `hsl(${h} 52% 60%)`, `hsl(${h} 48% 33%)`],
    eyes: ['big', 'happy', 'wide', 'lash', 'wink'][n % 5], mouth: ['smile', 'open', 'cat', 'tongue'][n % 4], grooves: 1 };
}

const CX = 92;
const drop = (x, y, r) => `<path d="M${r1(x)} ${r1(y - r * 1.7)}C${r1(x + r * 0.5)} ${r1(y - r * 0.8)} ${r1(x + r)} ${r1(y - r * 0.4)} ${r1(x + r)} ${r1(y + r * 0.15)}A${r} ${r} 0 0 1 ${r1(x - r)} ${r1(y + r * 0.15)}C${r1(x - r)} ${r1(y - r * 0.4)} ${r1(x - r * 0.5)} ${r1(y - r * 0.8)} ${r1(x)} ${r1(y - r * 1.7)}Z"/>`;

// 1~10: 5개씩 줄지어 솟는 물방울
function spout(n, t) {
  const stem = `<path d="M${CX} ${t + 3}V${t - 12}M${CX} ${t - 4}Q${CX - 3} ${t - 15} ${CX - 14} ${t - 13}M${CX} ${t - 4}Q${CX + 3} ${t - 15} ${CX + 14} ${t - 13}" fill="none" stroke="#a5e3fa" stroke-width="6" stroke-linecap="round"/>`;
  let drops = '';
  for (let i = 0; i < Math.min(n, 10); i++) {
    const row = Math.floor(i / 5), len = Math.min(5, n - row * 5), k = i % 5 - (len - 1) / 2;
    drops += drop(CX + k * 23, t - 27 - row * 27 + Math.abs(k) * 4, 8.2);
  }
  return `<g class="wh-spout">${stem}<g fill="#7fd6f7" stroke="#2a86b8" stroke-width="2" stroke-linejoin="round">${drops}</g></g>`;
}
// 11~20은 큼직하게 두 줄, 그 위로는 작게 여러 줄
function pearls(n) {
  let d = '';
  if (n <= 20) {
    for (let i = 0; i < n; i++) d += dot(r1(CX + (i % 10 - 4.5) * 12 + (i % 10 > 4 ? 3 : -3)), 96 + Math.floor(i / 10) * 14, 4.8, 4.8);
    return `<path d="${d}" fill="#fff8d6" stroke="#5b4526" stroke-opacity=".75" stroke-width="1.4"/>`;
  }
  for (let i = 0; i < n; i++) d += dot(CX + (i % 10 - 4.5) * 9 + (i % 10 > 4 ? 2.5 : -2.5), 56 + Math.floor(i / 10) * 6.9, 2.9, 2.9);
  return `<path d="${d}" fill="#fff8d6" stroke="#6b5a35" stroke-opacity=".5" stroke-width=".7"/>`;
}
const star = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z"/>`;

export function friendSVG(n) {
  n = Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
  const s = spec(n), [light, mid, dark] = s.c, { w, t } = s, id = nextId('wh');
  const l = CX - w, r = CX + w, ky = t + (168 - t) * 0.38, ey = s.big ? 140 : t + 40;
  const line = `stroke="${dark}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const body = `M${l} 172C${l} ${r1(ky)} ${r1(CX - w * s.hx)} ${t} ${CX} ${t}S${r} ${r1(ky)} ${r} 172C${r} 214 ${r1(CX + w * 0.6)} 232 ${CX} 232S${l} 214 ${l} 172Z`;
  const fin = s.longFin ? 46 : 30, finFill = s.longFin ? '#f4fffb' : mid;
  const flipper = (x, d) => `<path d="M${x} 168C${x + d * fin * 0.7} 170 ${x + d * fin} 190 ${x + d * fin * 0.9} 208C${x + d * fin * 0.5} 210 ${x + d * 6} 200 ${x} 190Z" fill="${finFill}" ${line}/>`;
  const tail = `<g class="wh-tail"><path d="M${r - 34} 214C${r + 8} 214 ${r + 14} 176 ${r + 9} 146L${r - 5} 148C${r - 4} 172 ${r - 14} 184 ${r - 40} 186Z" fill="${mid}" ${line}/>` +
    `<path d="M${r + 2} 150C${r - 26} 146 ${r - 32} 126 ${r - 28} 112C${r - 12} 112 ${r} 120 ${r + 3} 132C${r + 7} 119 ${r + 19} 110 ${r + 34} 112C${r + 38} 128 ${r + 28} 147 ${r + 2} 150Z" fill="${mid}" ${line}/></g>`;
  const spread = s.eyes === 'wide' ? 26 : s.big ? 23 : 21;

  let extra = '';
  if (s.orca) extra += `<g fill="#fff"><ellipse cx="${CX - 36}" cy="${ey - 5}" rx="19" ry="16" transform="rotate(-24 ${CX - 36} ${ey - 5})"/><ellipse cx="${CX + 36}" cy="${ey - 5}" rx="19" ry="16" transform="rotate(24 ${CX + 36} ${ey - 5})"/></g><ellipse cx="${CX}" cy="${ey + 17}" rx="25" ry="13" fill="#fff"/>`;
  if (s.cap) extra += `<g fill="#f3eedb" stroke="${dark}" stroke-opacity=".4" stroke-width="1.5"><ellipse cx="${CX - 13}" cy="${t + 11}" rx="12" ry="6"/><ellipse cx="${CX + 13}" cy="${t + 10}" rx="10" ry="5"/><circle cx="${CX - 36}" cy="${t + 22}" r="5"/><circle cx="${CX + 36}" cy="${t + 22}" r="5"/></g>`;
  if (s.bumps) extra += `<g fill="${light}" stroke="${dark}" stroke-opacity=".45" stroke-width="1.5">${[-28, -14, 0, 14, 28].map((x) => `<circle cx="${CX + x}" cy="${r1(t + 11 + Math.abs(x) * 0.22)}" r="4.2"/>`).join('')}</g>`;
  if (s.spots) extra += `<g fill="${dark}" opacity=".3"><circle cx="${CX - 47}" cy="${t + 36}" r="5"/><circle cx="${CX + 45}" cy="${t + 30}" r="6"/><circle cx="${CX + 57}" cy="${t + 52}" r="4"/><circle cx="${CX - 56}" cy="${t + 60}" r="4"/><circle cx="${CX + 14}" cy="${t + 12}" r="4"/></g>`;
  if (s.stars) extra += `<g fill="#ffe89a">${star(CX - 26, t + 17, 7)}${star(CX + 24, t + 15, 9)}${star(CX - 60, 160, 7)}${star(CX + 62, 166, 9)}${star(CX, t + 12, 5)}</g>`;
  if (s.stripes) extra += `<g fill="none" stroke="${dark}" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"><path d="M${CX - 34} ${t + 22}Q${CX} ${t + 10} ${CX + 34} ${t + 22}M${l + 9} 150Q${l + 20} 156 ${l + 24} 166M${r - 9} 150Q${r - 20} 156 ${r - 24} 166"/></g>`;
  const hat = s.hat ? `<g class="wh-hat" transform="translate(${CX} ${t + 2})">${HATS[s.hat]}</g>` : '';
  const groove = s.grooves ? `<path d="M${CX - 53} 176Q${CX - 56} 200 ${CX - 43} 216M${CX + 53} 176Q${CX + 56} 200 ${CX + 43} 216M${CX - 63} 176Q${CX - 65} 194 ${CX - 56} 207M${CX + 63} 176Q${CX + 65} 194 ${CX + 56} 207" fill="none" stroke="${dark}" stroke-opacity=".4" stroke-width="2.5" stroke-linecap="round"/>` : '';
  const tusk = s.tusk ? `<path d="M${CX - 43} ${t + 25}L${CX - 74} ${t - 40}L${CX - 31} ${t + 15}Z" fill="#fff3cf" ${line}/><path d="M${CX - 54} ${t + 2}L${CX - 43} ${t - 2}M${CX - 62} ${t - 15}L${CX - 54} ${t - 19}" ${line}/>` : '';
  const dorsal = s.dorsal ? `<path d="M${CX + 34} ${t + 22}C${CX + 38} ${t - 2} ${CX + 54} ${t - 12} ${CX + 68} ${t - 12}C${CX + 60} ${t + 8} ${CX + 62} ${t + 28} ${CX + 66} ${t + 48}Z" fill="${mid}" ${line}/>` : '';
  const delay = -(Math.random() * 5).toFixed(2), op = s.ghost ? 0.6 : 1;

  return `<svg class="friend" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="100%" height="100%" role="img" aria-label="${n}" style="overflow:visible;--fr-d:${delay}s">` +
    `<defs><radialGradient id="${id}" cx=".38" cy=".25" r=".85"><stop offset="0" stop-color="${light}"/><stop offset=".62" stop-color="${mid}"/><stop offset="1" stop-color="${mid}"/></radialGradient></defs>` +
    `<g class="fr-body"><g opacity="${op}">${tail}${dorsal}${tusk}` +
    `<g class="fr-arm-l">${flipper(l + 8, -1)}</g><g class="fr-arm-r">${flipper(r - 8, 1)}</g>` +
    `<path d="${body}" fill="url(#${id})" ${line}/></g>` +
    `<ellipse cx="${CX - w * 0.5}" cy="${t + 25}" rx="11" ry="5" fill="#fff" opacity=".55" transform="rotate(-38 ${CX - w * 0.5} ${t + 25})"/>` +
    extra + groove + hat +
    `<ellipse cx="${CX}" cy="196" rx="${s.big ? 48 : 42}" ry="30" fill="#fffdf6" stroke="${dark}" stroke-opacity=".4" stroke-width="2"/>` +
    numeral(n, CX, 196, 50, s.big ? 72 : 64) +
    (s.big ? pearls(n) : n ? spout(n, t) : '') +
    `<g fill="#ff7f93" opacity=".45"><ellipse cx="${CX - spread - 15}" cy="${ey + 13}" rx="8" ry="5"/><ellipse cx="${CX + spread + 15}" cy="${ey + 13}" rx="8" ry="5"/></g>` +
    eyes(s.eyes, CX, ey, s.big) + mouth(s.mouth, CX, ey + 13) + `</g></svg>`;
}
