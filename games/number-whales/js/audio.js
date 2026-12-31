// Voice clips, synthesized sound effects and background music.
// No dependencies. Everything is a safe no-op until unlock() runs in a user gesture.

const AUDIO_BASE = new URL('../audio/', import.meta.url);
const CACHE_MAX = 80;       // decoded voice clips kept in memory
const FETCH_TIMEOUT = 6000; // ms
const BGM_LEVEL = 0.32;
const BGM_DUCKED = 0.09;
const SFX_LEVEL = 0.6;
const VOICE_LEVEL = 1;

let ctx = null;
let master, voiceBus, sfxBus, bgmBus, noiseBuf;
let lang = 'ko';
let voice = 'uncle';
let muted = false;

// ------------------------------------------------------------------ setup

function buildGraph(c) {
  ctx = c;
  const limiter = c.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.knee.value = 6;
  limiter.ratio.value = 12;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.15;
  const out = c.createGain();
  out.gain.value = 0.8; // the compressor adds make-up gain; keep headroom
  limiter.connect(out).connect(c.destination);

  const bus = (level, dest) => {
    const g = c.createGain();
    g.gain.value = level;
    g.connect(dest);
    return g;
  };
  master = bus(muted ? 0 : 1, limiter);
  voiceBus = bus(VOICE_LEVEL, master);
  sfxBus = bus(SFX_LEVEL, master);
  bgmBus = bus(BGM_LEVEL, master);

  noiseBuf = c.createBuffer(1, c.sampleRate >> 1, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/** Call inside a user gesture (tap/click). Safe to call repeatedly. */
export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      buildGraph(new AC({ latencyHint: 'interactive' }));
      document.addEventListener('visibilitychange', onVisibility);
      // iOS only counts audio as unlocked once something was started in the gesture.
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start();
    }
    resume();
    if (wantedScene && !bgm) startBgm(wantedScene);
  } catch (e) {
    console.warn('audio unlock failed', e);
  }
}

function resume() {
  if (ctx && ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
}

function onVisibility() {
  if (document.hidden) {
    stopSpeech();
    ctx.suspend().catch(() => {}); // freezes the clock, so the music pauses in place
  } else {
    resume();
  }
}

export function setLang(l) {
  if (l === 'ko' || l === 'en') lang = l;
}

export function setVoice(v) {
  if (v === 'uncle' || v === 'kid') voice = v;
}

export function setMuted(m) {
  muted = !!m;
  if (ctx) glide(master.gain, muted ? 0 : 1, 0.03);
}

function glide(param, value, tau) {
  const t = ctx.currentTime;
  param.cancelScheduledValues(t);
  param.setTargetAtTime(value, t, tau);
}

// ------------------------------------------------------------------ speech

const cache = new Map(); // url -> Promise<{buffer, start, dur, gain}>, oldest first
let current = null;      // the running say()

/** Find the audible part of a clip and a gain that evens out loudness. */
function analyse(buffer) {
  const d = buffer.getChannelData(0);
  const sr = buffer.sampleRate;
  const win = Math.max(1, Math.round(sr * 0.01));
  let first = -1, last = 0, peak = 0, sum = 0, n = 0;
  for (let i = 0; i < d.length; i += win) {
    const end = Math.min(i + win, d.length);
    let e = 0;
    for (let j = i; j < end; j++) {
      const v = Math.abs(d[j]);
      if (v > peak) peak = v;
      e += v * v;
    }
    e /= end - i;
    if (e > 1e-5) { // about -50 dBFS
      if (first < 0) first = i;
      last = end;
      if (e > 1e-3) { sum += e; n++; }
    }
  }
  if (first < 0) return { buffer, start: 0, dur: buffer.duration, gain: 1 };
  const start = Math.max(0, first / sr - 0.03);
  const stop = Math.min(buffer.duration, last / sr + 0.08);
  const rms = n ? Math.sqrt(sum / n) : 0.1;
  const gain = Math.min(0.17 / rms, 0.9 / Math.max(peak, 0.01), 3);
  return { buffer, start, dur: stop - start, gain };
}

function load(url) {
  let p = cache.get(url);
  if (p) {
    cache.delete(url); // re-insert as most recent
    cache.set(url, p);
    return p;
  }
  p = (async () => {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), FETCH_TIMEOUT);
    try {
      const r = await fetch(url, { signal: ac.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const bytes = await r.arrayBuffer();
      return analyse(await new Promise((ok, no) => ctx.decodeAudioData(bytes, ok, no)));
    } finally {
      clearTimeout(timer);
    }
  })();
  cache.set(url, p);
  p.catch(() => { if (cache.get(url) === p) cache.delete(url); });
  while (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value);
  return p;
}

const clipUrl = (key) => new URL(`${lang}/${voice}/${key}.mp3`, AUDIO_BASE).href;

/**
 * Speak a clip in the current language and voice. Interrupts the previous one.
 * Resolves when the clip ends, is interrupted, or fails; never rejects.
 */
export function say(key) {
  stopSpeech();
  if (!ctx) return Promise.resolve();
  resume();
  return new Promise((resolve) => {
    const me = { src: null, gain: null, timer: 0, finish: null };
    me.finish = () => {
      if (!me.finish) return;
      me.finish = null;
      clearTimeout(me.timer);
      if (current === me) {
        current = null;
        glide(bgmBus.gain, BGM_LEVEL, 0.25);
      }
      resolve();
    };
    current = me;
    me.timer = setTimeout(() => stopSpeech(me), FETCH_TIMEOUT + 2000);
    load(clipUrl(key)).then((clip) => {
      if (current !== me) return;
      me.src = ctx.createBufferSource();
      me.src.buffer = clip.buffer;
      me.gain = ctx.createGain();
      me.gain.gain.value = clip.gain;
      me.src.connect(me.gain).connect(voiceBus);
      me.src.onended = () => me.finish?.();
      glide(bgmBus.gain, BGM_DUCKED, 0.05);
      me.src.start(0, clip.start, clip.dur);
      clearTimeout(me.timer);
      me.timer = setTimeout(() => stopSpeech(me), clip.dur * 1000 + 1500);
    }).catch((e) => {
      console.warn(`voice clip "${key}" failed`, e);
      me.finish?.();
    });
  });
}

/** Stop whatever is being said; its say() promise resolves. */
export function stopSpeech(only) {
  const me = current;
  if (!me || (only?.finish !== undefined && only !== me)) return;
  if (me.src) {
    // Short fade so an interrupted clip does not click.
    const t = ctx.currentTime;
    me.gain.gain.setTargetAtTime(0, t, 0.012);
    try { me.src.stop(t + 0.06); } catch { /* already ended */ }
  }
  me.finish?.();
}

/** Fetch and decode clips ahead of time, a few at once. */
export async function preload(keys) {
  if (!ctx || !keys) return;
  const urls = [...keys].slice(0, CACHE_MAX).map(clipUrl);
  const worker = async () => {
    while (urls.length) await load(urls.shift()).catch(() => {});
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

// ------------------------------------------------------------------ synth voices

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

function envGain(t, peak, attack, dur, dest) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  g.gain.linearRampToValueAtTime(0, t + dur + 0.01);
  g.connect(dest);
  return g;
}

/** One oscillator with an envelope and an optional pitch slide f0 -> f1. */
function tone(dest, t, f0, dur, peak, { type = 'sine', f1 = 0, slide = dur, attack = 0.004 } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + slide);
  o.connect(envGain(t, peak, attack, dur, dest));
  o.start(t);
  o.stop(t + dur + 0.02);
  return o;
}

function noise(dest, t, dur, peak, freq, type = 'highpass', q = 0.7) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  s.connect(f).connect(envGain(t, peak, 0.002, dur, dest));
  s.start(t, Math.random() * 0.2);
  s.stop(t + dur + 0.02);
}

/** Xylophone / glockenspiel bar. */
function bell(dest, t, midi, dur, peak) {
  const f = hz(midi);
  tone(dest, t, f, dur, peak, { attack: 0.002 });
  tone(dest, t, f * 3.93, dur * 0.35, peak * 0.22, { attack: 0.001 });
}

/** Small nylon-string pluck. */
function pluck(dest, t, midi, dur, peak) {
  const f = hz(midi);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(f * 7, 9000), t);
  lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur * 0.7);
  lp.connect(dest);
  tone(lp, t, f, dur, peak, { type: 'triangle', attack: 0.003 });
  tone(lp, t, f * 1.003, dur * 0.6, peak * 0.28, { type: 'sawtooth', attack: 0.002 });
}

// ------------------------------------------------------------------ sound effects

const SFX = {
  tap(o, t) {
    tone(o, t, 660, 0.09, 0.35, { f1: 880, slide: 0.04 });
  },
  pop(o, t) {
    tone(o, t, 280, 0.12, 0.6, { f1: 980, slide: 0.07 });
    noise(o, t, 0.03, 0.12, 2500, 'bandpass');
  },
  pick(o, t) {
    tone(o, t, 420, 0.16, 0.4, { f1: 900, slide: 0.12 });
    tone(o, t + 0.06, 1250, 0.12, 0.14, { f1: 1500 });
  },
  drop(o, t) {
    tone(o, t, 520, 0.18, 0.55, { f1: 170, slide: 0.13 });
    noise(o, t + 0.02, 0.05, 0.16, 500, 'lowpass');
  },
  merge(o, t) { // "ppyorong~": a bubbly chirp, then a sparkling run upwards
    tone(o, t, 380, 0.16, 0.42, { f1: 1150, slide: 0.13 });
    tone(o, t + 0.1, 620, 0.2, 0.32, { f1: 1700, slide: 0.16 });
    [72, 76, 79, 84, 88, 91].forEach((m, i) => bell(o, t + 0.16 + i * 0.052, m, 0.45, 0.24));
    [96, 100, 103].forEach((m, i) => bell(o, t + 0.5 + i * 0.06, m, 0.6, 0.12));
  },
  boing(o, t) {
    const osc = tone(o, t, 190, 0.5, 0.42, { type: 'triangle', f1: 300, slide: 0.45 });
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.setValueAtTime(17, t);
    lfo.frequency.linearRampToValueAtTime(9, t + 0.5);
    depth.gain.setValueAtTime(90, t);
    depth.gain.linearRampToValueAtTime(8, t + 0.5);
    lfo.connect(depth).connect(osc.frequency);
    lfo.start(t);
    lfo.stop(t + 0.52);
  },
  wrong(o, t) { // soft "uh-oh", nothing buzzy
    tone(o, t, hz(67), 0.2, 0.36, { attack: 0.015 });
    tone(o, t + 0.2, hz(63), 0.34, 0.36, { f1: hz(62), attack: 0.015 });
  },
  tick(o, t) {
    tone(o, t, 1350, 0.045, 0.24, { attack: 0.001 });
    tone(o, t, 760, 0.06, 0.18, { attack: 0.001 });
  },
  win(o, t) {
    [[0, 67], [0.12, 71], [0.24, 74], [0.36, 79], [0.54, 76], [0.66, 79], [0.78, 83]]
      .forEach(([dt, m]) => {
        bell(o, t + dt, m + 5, 0.5, 0.25);
        pluck(o, t + dt, m - 7, 0.35, 0.18);
      });
    [72, 76, 79, 84].forEach((m) => bell(o, t + 0.96, m, 1.1, 0.17));
    [96, 91, 98, 103].forEach((m, i) => bell(o, t + 1.02 + i * 0.07, m, 0.5, 0.08));
    noise(o, t + 0.96, 0.35, 0.09, 6000);
  },
};

/** Play a named effect: pop pick drop merge boing wrong tick win tap */
export function sfx(name) {
  if (!ctx || !Object.hasOwn(SFX, name)) return;
  if (ctx.state !== 'running') {
    resume();
    if (ctx.state === 'suspended' && document.hidden) return;
  }
  SFX[name](sfxBus, ctx.currentTime + 0.005);
}

// ------------------------------------------------------------------ background music
//
// Original tunes. Each scene has a scale, a chord per bar (as a scale degree) and an
// 8-bar melody. Melody: one entry per eighth note, scale degrees above the root,
// "." = rest, bars separated by "|". Degrees may go past the octave or below 0.

const MAJOR = [0, 2, 4, 5, 7, 9, 11];

const TUNES = {
  meadow: { // skipping major tune
    bpm: 112, root: 72, scale: MAJOR, lead: 'bell', comp: 'skip', drums: 'soft', swing: 0.16,
    chords: [0, 3, 0, 4, 5, 3, 4, 0],
    melody: '2 . 4 5 4 . 2 . | 3 . 5 . 3 1 . . | 4 . 2 0 2 . 4 . | 6 . 5 4 1 . . . |'
          + '7 . 5 . 4 5 . 2 | 3 5 . 7 5 . 3 . | 4 . 3 1 -1 . 1 . | 0 . 2 . 0 . . .',
  },
  desert: { // swaying, a light camel walk
    bpm: 96, root: 69, scale: [0, 2, 3, 5, 7, 8, 11], lead: 'pluck', comp: 'walk', drums: 'hand', swing: 0,
    chords: [0, 0, 3, 0, 5, 3, 4, 0],
    melody: '0 . 2 1 0 . 4 . | 4 5 4 2 . 1 2 . | 3 . 5 . 7 5 3 . | 4 . 2 . 0 . . . |'
          + '5 . 7 . 5 4 . 5 | 3 4 5 . 3 . 1 . | 4 . 6 . 4 3 1 . | 2 1 0 . 0 . . .',
  },
  jungle: { // bouncy pentatonic marimba with drums
    bpm: 120, root: 67, scale: [0, 2, 4, 7, 9], lead: 'bell', comp: 'bounce', drums: 'tom', swing: 0,
    chords: [0, 0, 4, 4, 1, 1, 3, 0],
    melody: '0 0 . 3 . 2 0 . | 2 . 3 . 5 . . . | 4 4 . 6 . 4 3 . | 4 . 2 . 1 . . . |'
          + '1 . 3 4 . 3 1 . | 6 . 4 . 3 . 1 . | 3 3 . 5 . 6 5 . | 3 . 2 0 . 0 . .',
  },
  beach: { // lazy offbeat strum
    bpm: 100, root: 70, scale: MAJOR, lead: 'pluck', comp: 'offbeat', drums: 'shaker', swing: 0.1,
    chords: [0, 5, 3, 4, 0, 1, 4, 0],
    melody: '. 4 . 4 6 . 4 2 | . 2 . 0 2 . . . | . 5 . 5 7 . 8 7 | 6 . 4 . 1 . . . |'
          + '. 4 . 7 9 . 7 4 | . 5 . 3 1 . 3 . | 4 . 3 . 6 . 8 . | 7 . . 4 7 . . .',
  },
  snow: { // twinkling waltz-like music box, still counted in 4
    bpm: 92, root: 77, scale: MAJOR, lead: 'bell', comp: 'arp', drums: 'sleigh', swing: 0,
    chords: [0, 2, 3, 0, 1, 4, 3, 0],
    melody: '4 . . 2 7 . 4 . | 6 . . 4 2 . . . | 5 . 3 . 7 . 5 . | 4 . . . 2 . . . |'
          + '3 . 1 . 5 . 3 . | 6 . 4 . 8 . 6 . | 7 . 5 3 . 5 . 3 | 2 . . 1 0 . . .',
  },
};

for (const tune of Object.values(TUNES)) {
  tune.notes = tune.melody.split('|').flatMap((bar) =>
    bar.trim().split(/\s+/).map((n) => (n === '.' ? null : Number(n))));
}

const LOOKAHEAD = 0.25; // s scheduled in advance
let bgm = null;         // { tune, out, step, next, timer }
let wantedScene = null;

const degree = (tune, d) => {
  const n = tune.scale.length;
  return tune.root + tune.scale[((d % n) + n) % n] + 12 * Math.floor(d / n);
};

const PENTA_CHORDS = { 0: [0, 2, 3], 1: [1, 3, 4], 3: [0, 1, 3], 4: [4, 0, 2] };

function chordNotes(tune, c) {
  const degrees = tune.scale.length === 5 ? PENTA_CHORDS[c] : [c, c + 2, c + 4];
  // Fold into the octave below the melody so the voicing stays compact.
  return degrees.map((d) => {
    let m = degree(tune, d) - 12;
    while (m >= tune.root) m -= 12;
    return m;
  });
}

function playStep(tune, out, step, t, eighth) {
  const n = step % tune.notes.length;
  const lap = Math.floor(step / tune.notes.length);
  const beat = n % 8;
  const bar = n >> 3;
  const chord = chordNotes(tune, tune.chords[bar]);
  let bass = degree(tune, tune.chords[bar]);
  while (bass >= 53) bass -= 12;

  // Melody; every other lap swaps instrument so the loop stays fresh.
  const d = tune.notes[n];
  if (d !== null) {
    const m = degree(tune, d);
    const useBell = (tune.lead === 'bell') === (lap % 2 === 0);
    if (useBell) bell(out, t, m, 0.55, 0.3);
    else pluck(out, t, m - (tune.root > 74 ? 12 : 0), 0.5, 0.34);
  }

  // Bass
  if (beat === 0) tone(out, t, hz(bass), eighth * 2.4, 0.34, { type: 'triangle', attack: 0.012 });
  if (beat === 4) tone(out, t, hz(bass + 7), eighth * 2, 0.26, { type: 'triangle', attack: 0.012 });

  // Accompaniment
  const strum = (peak, dur = 0.28) => chord.forEach((m, i) => pluck(out, t + i * 0.012, m, dur, peak));
  switch (tune.comp) {
    case 'skip': if (beat === 2 || beat === 6) strum(0.1); else if (beat === 7) strum(0.05, 0.15); break;
    case 'offbeat': if (beat % 2) strum(beat === 3 || beat === 7 ? 0.11 : 0.07); break;
    case 'walk': if (beat % 2 === 0) pluck(out, t, chord[[0, 2, 1, 2][beat >> 1]], 0.4, 0.13); break;
    case 'bounce': if ([0, 3, 6].includes(beat)) strum(0.09, 0.2); break;
    case 'arp': bell(out, t, chord[[0, 1, 2, 1, 0, 1, 2, 1][beat]], 0.6, 0.08); break;
  }

  // Light percussion
  switch (tune.drums) {
    case 'soft':
      if (beat % 4 === 0) tone(out, t, 130, 0.12, 0.26, { f1: 60 });
      if (beat % 4 === 2) noise(out, t, 0.05, 0.07, 5000);
      break;
    case 'hand':
      if (beat === 0 || beat === 3 || beat === 4) tone(out, t, 170, 0.14, beat === 3 ? 0.13 : 0.24, { f1: 95 });
      if (beat === 2 || beat === 6) noise(out, t, 0.04, 0.09, 1900, 'bandpass', 2);
      break;
    case 'tom':
      if (beat === 0 || beat === 3 || beat === 6) tone(out, t, beat === 6 ? 210 : 150, 0.16, 0.26, { f1: 85 });
      if (beat % 2) noise(out, t, 0.03, 0.05, 6000);
      break;
    case 'shaker':
      noise(out, t, beat % 2 ? 0.05 : 0.03, beat % 2 ? 0.06 : 0.03, 5500);
      if (beat % 4 === 0) tone(out, t, 120, 0.13, 0.2, { f1: 60 });
      break;
    case 'sleigh':
      if (beat % 2 === 0) noise(out, t, 0.07, beat === 0 ? 0.045 : 0.025, 8000);
      break;
  }
}

function pump(b) {
  if (!ctx || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  // Woke from a throttled tab: carry on from here instead of cramming missed notes in.
  if (b.next < now - 0.05) b.next = now + 0.05;
  const eighth = 30 / b.tune.bpm;
  while (b.next < now + LOOKAHEAD) {
    const late = b.step % 2 ? b.tune.swing * eighth : 0;
    playStep(b.tune, b.out, b.step, b.next + late, eighth);
    b.next += eighth;
    b.step++;
  }
}

/** Loop a scene's music: meadow, desert, jungle, beach or snow. */
export function startBgm(scene) {
  if (!Object.hasOwn(TUNES, scene)) return;
  if (bgm && wantedScene === scene) return;
  wantedScene = scene; // remembered, so a call before unlock() starts playing on unlock
  if (!ctx) return;
  fadeOutBgm();
  const out = ctx.createGain();
  out.gain.setValueAtTime(0, ctx.currentTime);
  out.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.5);
  out.connect(bgmBus);
  const b = { tune: TUNES[scene], out, step: 0, next: ctx.currentTime + 0.1, timer: 0 };
  b.timer = setInterval(pump, 60, b);
  bgm = b;
  pump(b);
}

export function stopBgm() {
  wantedScene = null;
  fadeOutBgm();
}

function fadeOutBgm() {
  if (!bgm) return;
  const { out, timer } = bgm;
  bgm = null;
  clearInterval(timer);
  glide(out.gain, 0, 0.12);
  setTimeout(() => out.disconnect(), 1200);
}

// ------------------------------------------------------------------ test hook

/** Render sfx or a scene's music offline through the real mix. Used by tests only. */
export async function _renderOffline({ effect, scene, seconds = 2 }) {
  const saved = [ctx, master, voiceBus, sfxBus, bgmBus, noiseBuf];
  const off = new OfflineAudioContext(1, Math.ceil(seconds * 44100), 44100);
  try {
    buildGraph(off);
    if (effect) SFX[effect](sfxBus, 0.5); // after the limiter has settled
    if (scene) {
      const tune = TUNES[scene];
      const eighth = 30 / tune.bpm;
      for (let i = 0; i * eighth < seconds; i++) {
        playStep(tune, bgmBus, i, 0.05 + (i + (i % 2 ? tune.swing : 0)) * eighth, eighth);
      }
    }
  } finally {
    [ctx, master, voiceBus, sfxBus, bgmBus, noiseBuf] = saved;
  }
  return off.startRendering();
}
