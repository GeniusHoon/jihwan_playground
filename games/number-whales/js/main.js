import { friendSVG } from './whales.js';
import { ART_CSS, SCENES, sceneSVG, basketBackSVG, basketFrontSVG } from './art.js';
import * as A from './audio.js';

const $ = id => document.getElementById(id);
const stage = $('stage'), overlay = $('overlay');
document.head.append(Object.assign(document.createElement('style'), { textContent: ART_CSS }));

const rnd = (a, b) => a + Math.random() * (b - a);
const int = (a, b) => Math.floor(rnd(a, b + 1));
const pick = xs => xs[int(0, xs.length - 1)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const W = () => innerWidth, H = () => innerHeight;

/* ---------- 설정 ---------- */
const cfg = { lang: 'ko', voice: 'uncle', muted: false, scene: SCENES[0] };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('whales') || '{}')); } catch {}
if (!SCENES.includes(cfg.scene)) cfg.scene = SCENES[0];
const save = () => { try { localStorage.setItem('whales', JSON.stringify(cfg)); } catch {} };

const tune = () => cfg.scene === 'ocean' ? 'beach' : cfg.scene;   // 바닷속은 해변 음악을 같이 쓴다

/* ---------- 숫자 친구 ---------- */
const friends = new Set();
const unit = () => clamp(Math.min(W() * 0.15, H() * 0.23), 72, 210);

class Friend {
  constructor(n, x, y) {
    this.n = n; this.x = x; this.y = y; this.state = 'roam';
    this.wait = rnd(0, 1); this.phase = rnd(0, 6); this.tx = x; this.ty = y;
    this.speed = rnd(0.5, 1.1);
    this.el = document.createElement('div');
    this.el.className = 'friend born';
    this.el.innerHTML = `<div class="in">${friendSVG(n)}</div>`;
    this.el._friend = this;
    setTimeout(() => this.el.classList.remove('born'), 700);
    this.size(); stage.append(this.el); friends.add(this); this.draw();
  }
  size(scale = 1) {
    this.scale = scale;
    this.w = unit() * scale * (this.n > 10 ? 1.2 : 0.78 + this.n * 0.03);
    this.h = this.w * 1.2;
    this.el.style.width = this.w + 'px'; this.el.style.height = this.h + 'px';
  }
  cls(c, on) { this.el.classList.toggle(c, on); }
  flash(c, ms) { this.cls(c, true); setTimeout(() => this.cls(c, false), ms); }
  draw(hop = 0) {
    this.el.style.transform = `translate(${this.x - this.w / 2}px,${this.y - this.h - hop}px)`;
    this.el.style.zIndex = this.z ?? (this.state === 'drag' ? 2500 : Math.round(this.y));
  }
  step(dt, t) {
    if (this.state === 'drag') return;
    let hop = 0;
    if (this.state === 'roam') {
      const f = field();
      if (this.wait > 0) {
        this.wait -= dt;
        if (this.wait <= 0) [this.tx, this.ty] = roomy(f, this);
      }
    }
    const moving = this.state === 'go' || (this.state === 'roam' && this.wait <= 0);
    if (moving) {
      const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy);
      const v = unit() * (this.state === 'go' ? 6 : this.speed) * dt;
      if (d <= v) {
        this.x = this.tx; this.y = this.ty;
        if (this.state === 'roam') this.wait = rnd(0.4, 2.2); else this.state = 'still';
      } else { this.x += dx / d * v; this.y += dy / d * v; }
      hop = Math.abs(Math.sin(t * 7 + this.phase)) * this.h * 0.09;
    }
    this.cls('run', moving);
    this.draw(hop);
  }
  go(x, y) { this.tx = x; this.ty = y; this.state = 'go'; }
  roam() { this.state = 'roam'; this.wait = 0.5; this.z = undefined; this.home = null; this.size(); }
  remove() { friends.delete(this); this.el.remove(); }
}

const field = () => {
  const m = unit() * 0.6;
  const low = mode === 'basket' || mode === 'calc';
  return { l: m, r: W() - m, t: H() * (mode === 'basket' ? 0.57 : low ? 0.5 : 0.45), b: H() * (low ? 0.7 : 0.95) };
};
// 후보 자리 중 다른 친구들과 가장 멀리 떨어진 곳을 고른다
const roomy = (f, self) => {
  let best, bd = -1;
  for (let i = 0; i < 10; i++) {
    const x = rnd(f.l, f.r), y = rnd(f.t, f.b);
    let d = Infinity;
    for (const o of friends) if (o !== self) d = Math.min(d, Math.hypot(o.tx - x, (o.ty - y) * 1.5));
    if (d > bd) { bd = d; best = [x, y]; }
  }
  return best;
};
const spawn = n => new Friend(n, ...roomy(field()));

function stars(x, y) {
  for (let i = 0; i < 14; i++) {
    const s = document.createElement('div'); s.className = 'star';
    s.innerHTML = `<svg viewBox="0 0 24 24"><path d="M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="${pick(['#ffd23f', '#ff8a5c', '#7ad3f0', '#fff'])}"/></svg>`;
    s.style.left = x + 'px'; s.style.top = y + 'px'; overlay.append(s);
    const a = rnd(0, Math.PI * 2), d = rnd(60, unit() * 1.5);
    s.animate([{ transform: 'scale(.3)' }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) rotate(200deg) scale(1.3)`, opacity: 0 }],
      { duration: rnd(600, 1000), easing: 'ease-out' }).onfinish = () => s.remove();
  }
}

/* ---------- 모드 전환: gen이 바뀌면 예전 모드의 비동기 흐름은 멈춘다 ---------- */
let mode = 'start', gen = 0, game = null;
const drags = new Map();
const alive = g => g === gen;

function clearAll() {
  gen++; game = null; drags.clear(); A.stopSpeech();
  for (const f of [...friends]) f.remove();
  stage.innerHTML = ''; overlay.innerHTML = '';
}
function enter(name) {
  clearAll(); mode = name; $('b-home').style.visibility = name === 'start' ? 'hidden' : 'visible';
  MODES[name]();
}

/* ---------- 드래그 (여러 손가락 지원) ---------- */
stage.addEventListener('pointerdown', e => {
  const f = e.target.closest?.('div.friend')?._friend;
  if (!f || !game || game.locked || f.fixed || f.state === 'drag') return;
  e.preventDefault();
  drags.set(e.pointerId, { f, dx: f.x - e.clientX, dy: f.y - e.clientY, sx: e.clientX, sy: e.clientY, moved: false });
  f.state = 'drag'; f.z = undefined; f.size(); f.cls('drag', true); f.cls('run', true);
  game.lift?.(f); A.sfx('pick'); f.draw();
});
addEventListener('pointermove', e => {
  const d = drags.get(e.pointerId); if (!d) return;
  if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 12) d.moved = true;
  d.f.x = clamp(e.clientX + d.dx, 0, W()); d.f.y = clamp(e.clientY + d.dy, d.f.h * 0.6, H()); d.f.draw();
  game?.hover?.(d.f);
});
function endDrag(e) {
  const d = drags.get(e.pointerId); if (!d) return;
  drags.delete(e.pointerId);
  release(d.f);
  if (!game) return;
  if (!d.moved && !d.f.home) { d.f.flash('happy', 900); A.sfx('boing'); A.say('num_' + d.f.n); }
  if (e.type === 'pointerup' && d.moved) game.drop(d.f); else game.cancel?.(d.f);
}
function release(f) {
  f.cls('drag', false); f.state = 'roam'; f.wait = 0.8;
  for (const g of friends) g.cls('hot', false);
}
function dropAllDrags() { for (const { f } of drags.values()) { release(f); game?.cancel?.(f); } drags.clear(); }
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
addEventListener('contextmenu', e => e.preventDefault());

const div = (cls, parent = stage, html = '') => { const el = document.createElement('div'); el.className = cls; el.innerHTML = html; parent.append(el); return el; };
const box = (el, x, y, w, h) => Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });

const SIGN = {
  add: '<path d="M50 24v52M24 50h52"/>', sub: '<path d="M24 50h52"/>',
  mul: '<path d="M31 31l38 38M69 31 31 69"/>',
  div: '<path d="M24 50h52"/><circle cx="50" cy="29" r="3"/><circle cx="50" cy="71" r="3"/>',
  eq: '<path d="M26 38h48M26 62h48"/>',
};
const sign = (k, color = '#fff') => `<svg viewBox="0 0 100 100" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round">${SIGN[k]}</svg>`;

/* ---------- 1. 바구니 놀이 ---------- */
const ROUND_SEC = 40;
function basketMode() {
  let round = 0;
  const g0 = gen;
  const next = async first => {
    const goal = round < 3 ? int(3, 5) : int(4, 10); round++;
    const a = int(1, Math.floor(goal / 2)), b = goal - a;
    const values = [a, b];
    while (values.length < 6) values.push(int(1, Math.max(3, goal - 1)));
    for (const v of values.sort(() => Math.random() - 0.5)) spawn(v);

    const goalEl = div('goal', overlay, friendSVG(goal));
    const timer = div('timer', overlay, '<i></i>');
    const back = div('basket', stage, basketBackSVG()), front = div('basket', stage, basketFrontSVG());
    back.style.zIndex = Math.round(H() * 0.7); front.style.zIndex = 2000;
    const inside = [];
    let left = ROUND_SEC, ticking = false, hurried = false;
    const geo = () => { const w = clamp(Math.min(W() * 0.42, H() * 0.55), 220, 560); return { w, h: w * 0.65, x: W() / 2, y: H() * 0.99 }; };
    const sum = () => inside.reduce((s, f) => s + f.n, 0);
    const arrange = () => {
      const b = geo();
      for (const el of [back, front]) { el.style.width = b.w + 'px'; el.style.height = b.h + 'px'; }
      inside.forEach((f, i) => {
        f.size(inside.length > 3 ? 0.62 : 0.8); f.z = Math.round(H() * 0.7) + 1 + i;
        f.go(b.x + (i - (inside.length - 1) / 2) * Math.min(f.w * 0.8, b.w * 0.75 / inside.length), b.y - b.h * 0.6);
      });
    };
    const near = f => { const b = geo(); return Math.abs(f.x - b.x) < b.w * 0.6 && f.y > b.y - b.h * 1.35; };
    const finish = () => { dropAllDrags(); me.locked = true; ticking = false; };
    const cleanup = () => { for (const f of [...friends]) f.remove(); for (const el of [goalEl, timer, back, front]) el.remove(); };

    const win = async () => {
      finish(); A.sfx('merge'); await sleep(450); if (!alive(g0)) return;
      const bk = geo();
      for (const f of inside) f.remove();
      const r = new Friend(goal, bk.x, bk.y - bk.h * 0.55); r.size(1.5); r.state = 'still'; r.z = 2400; r.cls('happy', true); r.draw();
      stars(r.x, r.y - r.h / 2);
      await A.say('num_' + goal); if (!alive(g0)) return;
      A.sfx('win'); stars(r.x, r.y - r.h / 2);
      await A.say('yay_' + int(1, 4)); await sleep(700); if (!alive(g0)) return;
      cleanup(); next();
    };
    const fail = async () => {
      finish(); A.sfx('wrong');
      for (const f of inside.splice(0)) f.roam();
      const fa = [...friends].find(f => f.n === a), fb = [...friends].find(f => f.n === b && f !== fa);
      for (const f of [...friends]) if (f !== fa && f !== fb) f.remove();
      back.remove(); front.remove(); timer.remove(); goalEl.remove();
      const y = H() * 0.62, u = Math.min(W() * 0.19, unit() * 1.3);
      fa.go(W() / 2 - u * 2, y); fb.go(W() / 2, y);
      const plus = div('sign', stage, sign('add', '#ff8a5c')); box(plus, W() / 2 - u * 1.3, y - u * 0.9, u * 0.6, u * 0.6);
      const eq = div('sign', stage, sign('eq', '#ff8a5c')); box(eq, W() / 2 + u * 0.7, y - u * 0.9, u * 0.6, u * 0.6);
      const said = A.say(`answer_${a}_${b}`);
      await sleep(1800); if (!alive(g0)) return;
      const r = new Friend(goal, W() / 2 + u * 2, y); r.state = 'still'; A.sfx('pop'); stars(r.x, r.y - r.h / 2);
      for (const f of [fa, fb, r]) f.cls('happy', true);
      await said; await sleep(1800); if (!alive(g0)) return;
      plus.remove(); eq.remove(); cleanup(); next();
    };
    const me = game = {
      locked: false,
      lift(f) { const i = inside.indexOf(f); if (i >= 0) { inside.splice(i, 1); arrange(); } },
      drop(f) {
        if (!near(f)) { f.roam(); return; }
        f.home = 'basket'; inside.push(f); arrange(); A.sfx('drop');
        const s = sum();
        if (s === goal) win();
        else if (s > goal) { A.sfx('wrong'); f.flash('shake', 500); A.say('over'); }
        else A.say('num_' + s);
      },
      cancel(f) { f.roam(); },
      resize() { if (!me.locked) arrange(); },
      tick(dt) {
        if (!ticking) return;
        left -= dt;
        timer.firstChild.style.transform = `scaleX(${clamp(left / ROUND_SEC, 0, 1)})`;
        timer.classList.toggle('low', left < 10);
        if (left < 10 && !hurried) { hurried = true; A.say('hurry'); }
        if (left <= 0) fail();
      },
    };
    arrange();
    goalEl.onclick = () => { if (!me.locked) A.say('goal_' + goal); };
    A.preload(['num_' + goal, `answer_${a}_${b}`, 'over', 'hurry']);
    if (first) { await A.say('mode_basket'); if (!alive(g0) || me.locked) return; }
    await A.say('goal_' + goal);            // 문제를 다 들은 뒤에 시간이 흐른다
    if (alive(g0) && !me.locked) ticking = true;
  };
  next(true);
}

/* ---------- 2. 합체 놀이 ---------- */
function freeMode() {
  const g0 = gen;
  for (const n of [1, 2, 3, 1, 2, 4]) spawn(n);
  const target = f => {
    let best = null, bd = unit() * 0.75;
    for (const o of friends) {
      if (o === f || o.state === 'drag') continue;
      const d = Math.hypot(o.x - f.x, (o.y - o.h / 2) - (f.y - f.h / 2));
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  };
  game = {
    hover(f) { const t = target(f); for (const o of friends) o.cls('hot', o === t); },
    drop(f) {
      const o = target(f); if (!o) { A.sfx('drop'); return; }
      const n = f.n + o.n;
      if (n > 100) { f.flash('shake', 500); o.flash('shake', 500); A.sfx('boing'); A.say('toobig'); return; }
      const { x, y } = o; f.remove(); o.remove();
      const r = new Friend(n, x, y); r.wait = 2; r.flash('happy', 1500);
      stars(x, y - r.h / 2); A.sfx('merge');
      setTimeout(() => alive(g0) && A.say('num_' + n), 420);
      if (friends.size < 6) setTimeout(() => { if (alive(g0) && friends.size < 7) { spawn(int(1, 5)); A.sfx('pop'); } }, 1600);
    },
  };
  A.say('mode_free');
}

/* ---------- 3. 계산 놀이 ---------- */
const OPS = ['add', 'sub', 'mul', 'div'];
function calcMode() {
  const g0 = gen;
  let op = 'add';
  const slots = [null, null];
  const panel = div('panel'), els = [div('slot'), div('slot')];
  const btn = document.createElement('button'); btn.className = 'op'; btn.innerHTML = sign(op); stage.append(btn);
  const geo = () => {
    const s = Math.min(H() * 0.25, W() * 0.22), cy = H() * 0.985 - s / 2, gap = s * 0.98;
    return { s, cy, xs: [W() / 2 - gap, W() / 2 + gap] };
  };
  const seat = i => { const f = slots[i]; if (!f) return; const g = geo(); f.size(Math.min(1, g.s * 0.92 / (f.h / f.scale))); f.z = 1400; f.go(g.xs[i], g.cy + g.s * 0.47); };
  const layout = () => {
    const g = geo(), o = g.s * 0.62;
    box(panel, W() / 2 - g.s * 1.62, g.cy - g.s * 0.55, g.s * 3.24, g.s * 1.1); panel.style.zIndex = 1;
    els.forEach((el, i) => { box(el, g.xs[i] - g.s / 2, g.cy - g.s / 2, g.s, g.s); el.style.zIndex = 2; });
    box(btn, W() / 2 - o / 2, g.cy - o / 2, o, o);
    seat(0); seat(1);
  };
  const refill = () => {
    const roaming = [...friends].filter(f => !f.home && !f.fixed);
    for (let c = roaming.length; c < 7; c++) {
      const have = new Set([...friends].map(f => f.n));
      const free = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(n => !have.has(n));
      spawn(pick(free.length ? free : [1, 2, 3]));
    }
  };
  const slotAt = f => {
    const g = geo(); let best = -1, bd = g.s * 0.85;
    g.xs.forEach((x, i) => { const d = Math.hypot(f.x - x, f.y - f.h / 2 - g.cy); if (d < bd) { bd = d; best = i; } });
    return best;
  };
  const compute = async () => {
    dropAllDrags(); me.locked = true;
    await sleep(450); if (!alive(g0)) return;
    if ((op === 'sub' || op === 'div') && slots[0].n < slots[1].n) {   // 큰 수가 앞에 오도록 자리를 바꾼다
      slots.reverse(); seat(0); seat(1); A.sfx('boing');
      await A.say('swap'); if (!alive(g0)) return;
    }
    const a = slots[0].n, b = slots[1].n;
    const res = op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : Math.floor(a / b);
    const rem = op === 'div' ? a % b : 0;
    const g = geo(), y = g.cy - g.s * 0.62;
    const said = A.say(`${op}_${a}_${b}`);
    await sleep(1100); if (!alive(g0)) return;
    A.sfx('merge');
    const show = (n, x, k) => { const r = new Friend(n, x, y); r.size(k); r.state = 'still'; r.fixed = true; r.z = 1600; r.cls('happy', true); r.draw(); stars(x, y - r.h / 2); return r; };
    const out = [show(res, W() / 2, 1.35)];
    if (rem) out.push(show(rem, W() / 2 + unit() * 1.5, 0.75));
    await said; await sleep(1500); if (!alive(g0)) return;
    slots.forEach(f => f.remove()); slots.fill(null);
    for (const r of out) {
      r.cls('happy', false);
      if (r.n >= 1 && r.n <= 10 && [...friends].filter(f => !f.fixed).length < 7) { r.fixed = false; r.roam(); } else r.remove();
    }
    refill(); me.locked = false;
  };
  const me = game = {
    locked: false,
    lift(f) { const i = slots.indexOf(f); if (i >= 0) { slots[i] = null; f.home = null; } },
    hover(f) { const s = slotAt(f); els.forEach((el, i) => el.classList.toggle('hot', i === s)); },
    drop(f) {
      els.forEach(el => el.classList.remove('hot'));
      const i = slotAt(f); if (i < 0) { f.roam(); return; }
      if (slots[i]) slots[i].roam();
      slots[i] = f; f.home = 'slot'; seat(i); A.sfx('drop');
      if (slots[0] && slots[1]) compute(); else A.say('num_' + f.n);
    },
    cancel(f) { els.forEach(el => el.classList.remove('hot')); f.roam(); },
    resize: layout,
  };
  btn.onclick = () => {
    if (me.locked) return;
    op = OPS[(OPS.indexOf(op) + 1) % 4]; btn.innerHTML = sign(op); A.sfx('tap'); A.say('op_' + op);
  };
  layout(); refill(); A.say('mode_calc');
}

/* ---------- 첫 화면과 메뉴 ---------- */
function startMode() {
  const m = div('menu start', overlay, `<h1>숫자고래 친구들</h1><div class="crew">${[1, 5, 3].map(n => `<div>${friendSVG(n)}</div>`).join('')}</div>
    <button class="play" aria-label="시작"><svg viewBox="0 0 100 100"><path d="M38 28l36 22-36 22z" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round"/></svg></button>`);
  m.querySelector('.play').onclick = async () => { await A.unlock(); A.startBgm(tune()); A.sfx('win'); enter('home'); A.say('title'); };
}
function homeMode() {
  const at = (l, t, w, h, html) => `<div style="left:${l}%;top:${t}%;width:${w}%;height:${h}%">${html}</div>`;
  const cards = [
    ['basket', '바구니 놀이', at(29, 4, 42, 52, friendSVG(3)) + at(14, 42, 72, 50, basketFrontSVG())],
    ['free', '합체 놀이', at(4, 24, 46, 60, friendSVG(1)) + at(50, 24, 46, 60, friendSVG(3))],
    ['calc', '계산 놀이', at(3, 28, 36, 48, friendSVG(2)) + at(36, 38, 28, 28, sign('add', '#ff8a5c')) + at(61, 28, 36, 48, friendSVG(4))],
  ];
  const m = div('menu', overlay);
  for (const [k, label, html] of cards) {
    const b = document.createElement('button'); b.className = 'card'; b.setAttribute('aria-label', label); b.innerHTML = html;
    b.onclick = () => { A.sfx('tap'); enter(k); }; m.append(b);
  }
}
const MODES = { start: startMode, home: homeMode, basket: basketMode, free: freeMode, calc: calcMode };

/* ---------- 상단 버튼 ---------- */
const VOICE = {
  uncle: '<svg viewBox="0 0 48 48"><circle cx="24" cy="25" r="17" fill="#ffd9b0"/><path d="M7 22C8 6 40 6 41 22 33 15 15 15 7 22z" fill="#6b4a35"/><circle cx="17" cy="25" r="2.3"/><circle cx="31" cy="25" r="2.3"/><path d="M13 33q5.500-5 11 0 5.500-5 11 0-5 4-11 1-6 3-11-1z" fill="#6b4a35"/></svg>',
  kid: '<svg viewBox="0 0 48 48"><circle cx="24" cy="26" r="17" fill="#ffe0bd"/><path d="M24 10q-3-7 5-7-3 3 0 7z" fill="#6b4a35"/><circle cx="17" cy="25" r="2.500"/><circle cx="31" cy="25" r="2.500"/><circle cx="12" cy="31" r="3" fill="#ffab9a"/><circle cx="36" cy="31" r="3" fill="#ffab9a"/><path d="M18 31q6 8 12 0z" fill="#d9543f"/></svg>',
};
function paintBar() {
  $('b-voice').innerHTML = VOICE[cfg.voice] || VOICE.uncle;
  $('b-lang').textContent = cfg.lang === 'ko' ? '한' : 'EN';
  $('b-mute').innerHTML = `<svg viewBox="0 0 48 48"><path d="M8 18h8l11-9v30l-11-9H8z" fill="#5a9bd8"/>${cfg.muted ? '<path d="M33 18l10 12M43 18 33 30" stroke="#e5533d" stroke-width="4" stroke-linecap="round"/>' : '<path d="M33 17q6 7 0 14M38 12q10 12 0 24" stroke="#5a9bd8" stroke-width="4" fill="none" stroke-linecap="round"/>'}</svg>`;
  document.documentElement.lang = cfg.lang;
}
function applyAudio() { A.setLang(cfg.lang); A.setVoice(cfg.voice); A.setMuted(cfg.muted); }
function change(patch) { Object.assign(cfg, patch); save(); paintBar(); applyAudio(); }
$('b-home').onclick = () => { A.sfx('tap'); if (mode === 'home') location.href = '../../'; else enter('home'); };
$('b-voice').onclick = () => { change({ voice: cfg.voice === 'uncle' ? 'kid' : 'uncle' }); A.say('voice_hi'); };
$('b-lang').onclick = () => { change({ lang: cfg.lang === 'ko' ? 'en' : 'ko' }); A.say('hello'); };
$('b-mute').onclick = () => change({ muted: !cfg.muted });
$('b-scene').onclick = () => {
  change({ scene: SCENES[(SCENES.indexOf(cfg.scene) + 1) % SCENES.length] });
  $('scene').innerHTML = sceneSVG(cfg.scene); A.sfx('tap'); if (mode !== 'start') A.startBgm(tune());
};

/* ---------- 루프 ---------- */
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (const f of [...friends]) f.step(dt, now / 1000);
  game?.tick?.(dt);
  requestAnimationFrame(loop);
}
addEventListener('resize', () => {
  for (const f of friends) { f.size(f.scale); const r = field(); if (f.state === 'roam') { f.x = clamp(f.x, r.l, r.r); f.y = clamp(f.y, r.t, r.b); f.wait = 0.3; } }
  game?.resize?.();
});

$('scene').innerHTML = sceneSVG(cfg.scene);
paintBar(); applyAudio(); enter('start'); requestAnimationFrame(loop);
window.__whales = { friends, get mode() { return mode; }, get game() { return game; } };
