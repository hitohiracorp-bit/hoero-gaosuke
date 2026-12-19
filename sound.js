// 音はすべてその場で作る（音声ファイルなし）
// 曲：レゲエのワンドロップ（3拍目の太鼓）＋裏打ち＋太いベースに、親指ピアノ・ジャンベ・トーキングドラムを重ねる
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
// 音名はMIDI番号。chord=裏打ち、bass=[ステップ, 半音, 長さ]（和音の根からの差）、kal=親指ピアノの2小節×4
const SONG = {
  map: { bpm: 74, ch: [[48, 0], [53, 0], [55, 0], [53, 0], [57, 1], [53, 0], [55, 0], [48, 0]], bass: [[0, 0, 2], [3, 0, 1], [6, 7, 2], [10, 4, 1], [12, 0, 2]], lead: [[0, 72], [3, 76], [5, 79], [8, 76], [11, 74], [16, 77], [19, 81], [22, 79], [27, 76], [32, 79], [34, 81], [37, 79], [40, 76], [44, 74], [48, 72], [51, 74], [54, 76], [56, 72]], perc: 1 },
  field: { bpm: 84, ch: [[57, 1], [57, 1], [50, 1], [52, 1], [57, 1], [55, 0], [53, 0], [52, 1]], bass: [[0, 0, 2], [3, 0, 1], [4, 12, 1], [7, 7, 1], [10, 0, 2], [13, 3, 1], [14, 5, 1]], lead: [[0, 69], [2, 72], [4, 76], [7, 74], [10, 72], [14, 69], [16, 76], [19, 79], [22, 76], [26, 74], [32, 77], [35, 76], [38, 74], [40, 72], [44, 74], [48, 76], [51, 72], [54, 71], [56, 69]], perc: 2 },
  boss: { bpm: 100, ch: [[57, 1], [57, 1], [53, 0], [55, 0]], bass: [[0, 0, 1], [2, 0, 1], [3, 12, 1], [6, 0, 1], [8, 0, 1], [10, 3, 1], [11, 5, 1], [14, 7, 1]], lead: [[0, 81], [3, 79], [6, 76], [8, 81], [11, 84], [14, 79], [32, 77], [35, 76], [38, 72], [40, 74], [43, 76], [46, 69]], perc: 3 },
  camp: { bpm: 66, ch: [[48, 0], [57, 1], [53, 0], [55, 0]], bass: [[0, 0, 3], [6, 7, 2], [10, 0, 2]], lead: [[0, 76], [4, 79], [8, 84], [14, 81], [16, 79], [20, 76], [24, 72], [32, 77], [36, 81], [40, 79], [46, 76], [48, 74], [52, 71], [56, 72]], perc: 0 }
};
const Snd = {
  ctx: null, on: true, cur: 'map', i: 0,
  init() {
    if (!this.ctx) try {
      const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.out = c.createGain(); this.out.gain.value = this.on ? .6 : 0; this.out.connect(c.destination); this.nz = this.noise(c); this.mus = this.bus(c, this.out);
      let nx = c.currentTime + .1;
      setInterval(() => { const now = c.currentTime; if (document.hidden || !this.on) { nx = now + .1; return } if (nx < now) nx = now + .05; while (nx < now + .3) { nx += this.step(c, this.mus, this.cur, this.i++, nx) } }, 90);
    } catch (e) { }
    if (this.ctx && this.ctx.state == 'suspended') this.ctx.resume();
  },
  noise(c) { const l = c.sampleRate * 2, b = c.createBuffer(1, l, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < l; i++) d[i] = Math.random() * 2 - 1; return b },
  // 曲の出口。山びこ（付点8分）を少しだけ混ぜる
  bus(c, out) {
    const m = c.createGain(), k = c.createDynamicsCompressor(), d = c.createDelay(1), f = c.createGain(), w = c.createGain(), lp = c.createBiquadFilter(); m.gain.value = .62; k.threshold.value = -16; k.ratio.value = 4; m.connect(k).connect(out);
    d.delayTime.value = .42; f.gain.value = .34; w.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2200; d.connect(lp).connect(f).connect(d); lp.connect(w).connect(m); return { m, echo: d };
  },
  scene(s) { if (s != this.cur) { this.cur = s; this.i = 0 } },
  set(v) { this.on = v; if (this.out) this.out.gain.value = v ? .6 : 0 },
  // 16分音符を1つ置いて、次までの秒を返す。はねる（奇数を遅らせる）
  step(c, b, name, i, t) {
    const s = SONG[name], q = 60 / s.bpm / 4, n = i % 16, bar = Math.floor(i / 16), [root, mn] = s.ch[bar % s.ch.length], fill = bar % 8 == 7, part = Math.floor(bar / 8) % 4, at = t + (n % 2 ? q * .16 : 0), R = Math.random;
    const osc = (type, f0, f1, len, v, o = {}) => { const a = c.createOscillator(), g = c.createGain(); a.type = type; a.frequency.setValueAtTime(f0, at); if (f1 != f0) a.frequency.exponentialRampToValueAtTime(f1, at + (o.gl || len)); g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(v, at + (o.a || .004)); g.gain.exponentialRampToValueAtTime(.0001, at + len); let z = a; if (o.lp) { const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = o.lp; z.connect(l); z = l } z.connect(g); g.connect(b.m); if (o.e) g.connect(b.echo); a.start(at); a.stop(at + len + .03) };
    const nz = (f, w, len, v, ty = 'bandpass') => { const a = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); a.buffer = this.nz; l.type = ty; l.frequency.value = f; l.Q.value = w; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(.0001, at + len); a.connect(l).connect(g).connect(b.m); a.start(at, R() * 1.5); a.stop(at + len + .02) };
    // ワンドロップ：3拍目（ステップ8）にだけ、低い太鼓とリム
    if (s.perc) { if (n == 8) { osc('sine', 130, 48, .28, .7); nz(1800, 3, .07, .42) } if (s.perc > 1 && n == 0) osc('sine', 105, 46, .22, .5); if (s.perc > 2 && (n == 4 || n == 12)) osc('sine', 110, 48, .2, .5); nz(7500, .8, n % 4 == 2 ? .07 : .03, n % 4 == 2 ? .16 : .06, 'highpass') }
    // 裏打ちのギター（2と4の裏ではなく、拍の「ウラ」）とオルガンの泡
    const tri = [12, mn ? 15 : 16, 19]; if (n % 4 == 2) for (const k of tri) { osc('sawtooth', hz(root + k), hz(root + k), .11, .13, { lp: 2800, e: n == 14 }); osc('square', hz(root + k), hz(root + k), .07, .03, { lp: 1800 }) } if (part != 0 && (n % 4 == 1 || n % 4 == 3)) osc('triangle', hz(root + tri[1]), hz(root + tri[1]), .09, .045);
    // ベース
    for (const [k, d, l] of s.bass) if (k == n) { const f = hz(root - 12 + d - (root > 54 ? 12 : 0)); osc('triangle', f, f, q * (l + .9), .5, { lp: 620, a: .012 }); osc('sine', f, f, q * (l + .9), .22, { a: .012 }) }
    // 親指ピアノ：はじきの金属音＋木の箱。旋律のない小節は和音をころがす
    const kal = (m, v) => { const f = hz(m); osc('sine', f, f, .62, v, { e: 1 }); osc('sine', f * 5.4, f * 5.4, .07, v * .35); osc('triangle', f * 2, f * 2, .18, v * .18) };
    const ld = s.lead.find(x => x[0] == i % 64); if (ld && part != 2) kal(ld[1], .36); else if ((part == 2 || part == 3 || !s.perc) && [0, 3, 6, 10, 13].includes(n)) kal(root + 24 + [0, 7, mn ? 3 : 4, 12, 7][[0, 3, 6, 10, 13].indexOf(n)], .2);
    // ジャンベ：低・高・はじき
    const dj = ['', 'b..s.tb.b.s.tt.s', 'b.tsb.tbb.tst.ts', 'btsbbtsbbtsbttss'][s.perc || 0][n]; if (dj == 'b') osc('sine', 150, 74, .2, .34); if (dj == 't') osc('triangle', 330, 270, .09, .13); if (dj == 's') { nz(2600, 1.4, .05, .2); osc('triangle', 420, 330, .05, .09) }
    // トーキングドラム：音がしなる。小節の終わりに返事をする
    if (s.perc && bar % 2 == 1 && (n == 11 || n == 13 || n == 14)) osc('sine', n == 13 ? 230 : 170, n == 13 ? 150 : 260, .2, .2, { gl: .13, e: 1 }); if (fill && s.perc && n > 9) osc('sine', 260 - n * 8, 130, .12, .26);
    return q;
  },
  env(g, t, a, h, r, v) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.setValueAtTime(v, t + a + h); g.gain.exponentialRampToValueAtTime(.0001, t + a + h + r) },
  tone(f, f2, len, v = .2, type = 'sine', at = 0) {
    const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + len); this.env(g, t, .01, len * .2, len * .8, v); o.connect(g).connect(this.out); o.start(t); o.stop(t + len + .1);
  },
  puff(f, f2, len, v) { const c = this.ctx; if (!c || !this.on) return; const t = c.currentTime, a = c.createBufferSource(), l = c.createBiquadFilter(), g = c.createGain(); a.buffer = this.nz; l.type = 'bandpass'; l.Q.value = 1.2; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(f2, t + len); this.env(g, t, .01, len * .1, len * .9, v); a.connect(l).connect(g).connect(this.out); a.start(t, Math.random()); a.stop(t + len + .05) },
  // 吠え声：のこぎり波＋ざらつき＋雑音を、のどの響き（帯域）に通す。q が大きいほど長く太い
  roar(p = 1, q = 1) {
    const c = this.ctx; if (!c || !this.on) return;
    const t = c.currentTime, L = .5 + q * .75, mix = c.createGain(), ws = c.createWaveShaper(), cv = new Float32Array(256);
    for (let i = 0; i < 256; i++) cv[i] = Math.tanh((i / 128 - 1) * 5);
    ws.curve = cv;
    for (const m of [1, 1.51, .5]) {
      const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(70 * p * m, t); o.frequency.linearRampToValueAtTime(128 * p * m, t + L * .3); o.frequency.exponentialRampToValueAtTime(48 * p * m, t + L + .3);
      l.frequency.value = 27; lg.gain.value = 16 * p; l.connect(lg).connect(o.frequency); o.connect(mix);
      o.start(t); l.start(t); o.stop(t + L + .5); l.stop(t + L + .5);
    }
    const n = c.createBufferSource(), ng = c.createGain(), g = c.createGain();
    n.buffer = this.nz; ng.gain.value = .7; n.connect(ng).connect(mix); n.start(t); n.stop(t + L + .5);
    this.env(g, t, .09, L * .4, L * .7, .3 + q * .22); mix.gain.value = .4; mix.connect(ws);
    for (const [f, w, v] of [[430 * p, 3, 1], [900 * p, 4, .6], [160 * p, 1, .9]]) {
      const b = c.createBiquadFilter(), bg = c.createGain();
      b.type = 'bandpass'; b.Q.value = w; bg.gain.value = v;
      b.frequency.setValueAtTime(f * .7, t); b.frequency.linearRampToValueAtTime(f * 1.25, t + L * .3); b.frequency.linearRampToValueAtTime(f * .6, t + L);
      ws.connect(b).connect(bg).connect(g);
    }
    g.connect(this.out);
  },
  nya() { this.tone(620, 980, .16, .2, 'triangle'); this.tone(980, 520, .34, .2, 'triangle', .15) },
  tap() { this.tone(320, 180, .07, .12, 'triangle') },
  hit(b) { this.tone(b ? 170 : 150, 48, b ? .2 : .12, b ? .5 : .32); this.puff(1800, 500, .09, b ? .3 : .18) },
  swing() { this.puff(900, 2600, .1, .1) },
  dash() { this.puff(400, 1600, .2, .2) },
  ouch() { this.tone(210, 70, .25, .4, 'sawtooth'); this.tone(90, 40, .2, .5) },
  warn() { this.tone(98, 82, .3, .22, 'sawtooth') },
  down() { this.tone(520, 170, .28, .16, 'triangle') },
  bang() { this.puff(2400, 300, .16, .4); this.tone(160, 50, .12, .4) },
  clank() { this.tone(900, 500, .12, .2, 'square'); this.tone(1400, 900, .1, .12, 'square', .03) },
  eat() { [523, 698, 880].forEach((f, i) => this.tone(f, f, .16, .13, 'triangle', i * .06)) },
  win() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, f * 1.005, .32, .16, 'triangle', i * .1)) },
  lose() { [330, 277, 220].forEach((f, i) => this.tone(f, f * .94, .4, .15, 'triangle', i * .17)) },
  big() { [262, 392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, f, .7, .13, 'triangle', i * .12)) }
};
