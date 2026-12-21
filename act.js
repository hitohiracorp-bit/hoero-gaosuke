// 縄張り争い（アクション）の計算だけ。画面は触らない。node dev/sim.js でも同じものを使う
// F: 1つの縄張りの野原。tick(F, 入力, 秒) で進め、起きたことは F.ev に積む
const D2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), cl = (v, a, b) => v < a ? a : v > b ? b : v;
const rnd = (a, b) => a + Math.random() * (b - a), choose1 = a => a[Math.floor(Math.random() * a.length)];
const FW = 1500, FH = 1700;

// 主人公の強さ。P は保存データ（lv, tr, add, eq）
function heroStat(P) {
  const fam = 1 + Math.min(.15, .015 * (P.mem || []).filter(m => !m.baby).length), t = k => P.tr[k] || 0, e = P.eq ? CHARMS[P.eq].e : {}, L = P.lv, M = lifeMod(P), z = M.e;
  return {
    mx: Math.round((64 + 13 * L + (P.add.hp || 0) + (e.hp || 0)) * (1 + .15 * t('skin')) * fam * M.prime), atk: (10 + 2.5 * L + (P.add.atk || 0) + (e.atk || 0)) * (1 + .12 * t('power')) * M.prime,
    spd: 205 * (1 + .08 * t('legs') + (e.spd || 0) + (P.add.spd || 0) + (z.spd || 0)), voice: 1 + .2 * t('voice') + (e.voice || 0) + (P.add.voice || 0) + (z.voice || 0), dcd: 1.05 * (1 - .25 * t('leap')), gain: 1 + .3 * t('throat') + (e.gain || 0) + (z.gain || 0),
    eat: 1 + .5 * t('eat') + (e.eat || 0) + (z.eat || 0), pals: (1 + .25 * t('pals')) * M.pals, guts: t('guts'), def: 1 - (e.def || 0) - (z.def || 0)
  };
}
const needXp = L => 18 + L * 15 + L * L * .9 | 0;

function foe(kind, lv, x, y, by, hard = 1) {
  const T = {
    hyena: { hp: 18 + 8 * lv, atk: 6 + 1.9 * lv, spd: 150, r: 20, xp: 3 + lv, reach: 120, cd: 1.9 },
    young: { hp: 34 + 15 * lv, atk: 8 + 2.6 * lv, spd: 138, r: 24, xp: 5 + 1.5 * lv, reach: 135, cd: 2.1 },
    leader: { hp: 120 + 62 * lv, atk: 10 + 3.2 * lv, spd: 150, r: 30, xp: 18 + 6 * lv, reach: 165, cd: 1.7, boss: 1 },
    // ライオン以外。lt/ls＝突進の長さと速さ
    leopard: { hp: 26 + 10 * lv, atk: 8 + 2.5 * lv, spd: 185, r: 21, xp: 5 + 1.5 * lv, reach: 190, cd: 1.7, lt: .3, ls: 600 },
    cheetah: { hp: 22 + 9 * lv, atk: 7 + 2.2 * lv, spd: 225, r: 20, xp: 5 + 1.4 * lv, reach: 230, cd: 2.1, lt: .36, ls: 680 },
    croc: { hp: 44 + 17 * lv, atk: 11 + 3.4 * lv, spd: 70, r: 26, xp: 7 + 1.8 * lv, reach: 170, cd: 2.3, lt: .26, ls: 620, home: 300 },
    buffalo: { hp: 64 + 24 * lv, atk: 10 + 3.2 * lv, spd: 100, r: 32, xp: 9 + 2.2 * lv, reach: 260, cd: 2.8, lt: .7, ls: 430, heavy: 1 },
    // 密猟者。はなれて銃をかまえる。吠えられると逃げだす（hp は度胸）
    hunter: { hp: 20 + 8 * lv, atk: 7 + 2.1 * lv, spd: 105, r: 18, xp: 6 + 1.6 * lv, reach: 380, cd: 2.6, gun: 1, man: 1 },
    jeep: { hp: 150 + 78 * lv, atk: 9 + 3 * lv, spd: 130, r: 46, xp: 26 + 7 * lv, reach: 400, cd: 1.9, boss: 1, gun: 1, heavy: 1, lt: .75, ls: 520 },
    king: { hp: 190 + 108 * lv, atk: 10 + 3.6 * lv, spd: 165, r: 34, xp: 50 + 12 * lv, reach: 190, cd: 1.4, boss: 2 }
  }[kind];
  return { k: kind, by, team: 2, x, y, hx: x, hy: y, f: -1, ang: 0, ...T, hp: T.hp * hard, mx: T.hp * hard, atk: T.atk * hard, st: 'idle', tm: rnd(0, 1), c: rnd(.4, 1.6), hurt: 0, ph: rnd(0, 9), mv: 0 };
}
const BEAST = { sv: ['buffalo', 'leopard'], wt: ['croc', 'buffalo'], co: ['croc', 'leopard'], fo: ['leopard', 'buffalo'], mt: ['leopard'], ds: ['cheetah'] };
// o: {P, lv, bio, mode:'land'|'king'|'walk'|'final', by, pals:[{id,sk}], quest, hard, seed}
function makeField(o) {
  o = { ...o, hard: (o.hard || 1) * (1 + Math.min(.06, o.lv * .008)) }; // からだづくりで強くなるぶん、相手も強く
  let s = o.seed || 1; const q = () => (s = (s * 16807) % 2147483647) / 2147483647, qq = (a, b) => a + q() * (b - a);
  const st = heroStat(o.P), F = { ...o, w: FW, h: FH, t: 0, ev: [], foes: [], prey: [], drops: [], shots: [], traps: [], obs: [], npcs: [], rings: [], win: 0, lose: 0, kills: 0, st };
  F.hero = { team: 1, x: FW / 2, y: FH - 150, f: 1, ang: -Math.PI / 2, r: 24, hp: st.mx, mx: st.mx, gauge: 55, acd: 0, combo: 0, ct: 0, dash: 0, dcd: 0, chg: 0, inv: 0, hurt: 0, atkT: 0, ph: 0, mv: 0, guts: st.guts };
  if (o.mood == 0) F.hero.gauge = 100; if (o.mood == 1) F.hero.hp = F.hero.mx = Math.round(st.mx * 1.15);
  const n = { sv: 20, ds: 15, fo: 46, mt: 30, wt: 24, co: 20 }[o.bio] || 20, big = o.mode == 'king' || o.mode == 'final' || o.mode == 'hunt' || o.mode == 'def';
  const free = (x, y, r) => F.obs.every(b => Math.hypot(b.x - x, b.y - y) > b.r + r) && Math.hypot(x - FW / 2, y - (FH - 150)) > r + 110 && Math.hypot(x - FW / 2, y - 300) > r + (big ? 300 : 170) && (o.mode != 'def' || Math.hypot(x - FW / 2, y - (FH - 250)) > r + 150);
  const ponds = ({ wt: 3, co: 2, fo: 1, sv: 1 }[o.bio] || 0) + (o.wet ? 1 : 0);
  for (let i = 0; i < ponds; i++) { const r = qq(70, 120), x = qq(200, FW - 200), y = qq(480, FH - 420); if (free(x, y, r)) F.obs.push({ k: 'pond', x, y, r }) }
  for (let i = 0; i < n * 3 && F.obs.length < n; i++) { const x = qq(70, FW - 70), y = qq(120, FH - 90), k = q(); if (free(x, y, 60)) F.obs.push({ k: k < .62 ? 'tree' : k < .85 ? 'rock' : 'bush', x, y, r: k < .62 ? 17 : k < .85 ? 28 : 22, v: Math.floor(q() * 3), z: qq(.85, 1.25) }) }
  const spot = r => { for (let i = 0; i < 60; i++) { const x = qq(130, FW - 130), y = qq(380, FH - 330); if (free(x, y, r)) return [x, y] } return [FW / 2, FH / 2] };
  const pack = (k, c, y) => { const [x, yy] = spot(90), cy = y || yy; for (let i = 0; i < c; i++) F.foes.push(foe(k, o.lv, x + Math.cos(i * 2.2) * 55, cy + Math.sin(i * 2.2) * 45, o.by, o.hard)) };
  const trap = c => { for (let i = 0; i < c; i++) { const [x, y] = spot(60); F.traps.push({ x, y, on: 1 }) } }, men = (c, t) => { const [x, y] = spot(90); for (let i = 0; i < c; i++) F.foes.push(foe('hunter', o.lv, x + i * 70, y + i * 30, o.by, o.hard)); trap(t) };
  if (o.mode == 'land') { pack('hyena', 2 + (o.lv > 4) + (o.lv > 11) + (o.slot == 3)); pack('young', 1 + (o.lv > 8)); const bs = BEAST[o.bio] || BEAST.sv; if (o.lv > 1) pack(bs[o.seed % bs.length], 1 + (o.lv > 10)); else pack('young', 1); if (o.man) men(1 + (o.lv > 9), 3); const b = foe('leader', o.lv, FW / 2, 300, o.by, o.hard); F.foes.push(b, foe('young', o.lv, FW / 2 - 95, 350, o.by, o.hard)); F.boss = b }
  else if (o.mode == 'hunt') { men(2, 0); men(1 + (o.lv > 8), 7); F.boss = foe('jeep', o.lv, FW / 2, 300, o.by, o.hard); F.foes.push(F.boss) }
  else if (o.mode == 'walk') { pack('hyena', 3); pack('hyena', 3 + (o.lv > 6)) }
  else if (o.mode == 'def') { // よその縄張りからの攻め。3回に分けて、巣をめがけて来る。3回目に親分
    F.den = { x: FW / 2, y: FH - 250, r: 60, hurt: 0 }; F.den.hp = F.den.mx = Math.round((130 + 30 * o.lv) * o.hard);
    const bs = BEAST[o.bio] || BEAST.sv, at = (k, c, den) => { const l = [], x0 = qq(260, FW - 260), y0 = qq(160, 380); for (let i = 0; i < c; i++) { const e = foe(k, o.lv, x0 + Math.cos(i * 2.2) * 60, y0 + Math.sin(i * 2.2) * 45, o.by, o.hard); e.woke = 1; if (den) e.tgt = F.den; l.push(e) } return l };
    F.boss = foe('leader', o.lv, FW / 2, 220, o.by, o.hard); F.boss.woke = 1; F.wave = 0; F.nextW = 0;
    F.waves = [[...at('hyena', 3 + (o.lv > 6), 1), ...at('young', 1)], [...at('young', 2, 1), ...(o.lv > 2 ? at(bs[o.seed % bs.length], 1) : at('hyena', 2, 1))], [F.boss, ...at('young', 1 + (o.lv > 8)), ...at('hyena', 2, 1)]];
  }
  else { if (o.mode == 'king') pack('young', 2, FH - 700); F.boss = foe('king', o.lv, FW / 2, 300, o.by, (o.hard || 1) * (o.mode == 'final' ? 1.22 : 1)); F.foes.push(F.boss) }
  if (F.boss && F.boss.k != 'jeep') F.boss.hp = F.boss.mx *= 1 - awe(o.P);
  F.pals = o.pals.map((p, i) => ({ ...p, x: F.hero.x + (i ? 50 : -50), y: F.hero.y + 45, f: 1, i, c: 1, sc: rnd(4, 7), ph: i, mv: 0, atkT: 0 }));
  // 群れのほかの仲間と子ども。特技は使わないが、みんなついてくる
  F.crowd = (o.crowd || []).map((c, i) => ({ ...c, i, x: F.hero.x + (i % 5 - 2) * 34, y: F.hero.y + 70 + Math.floor(i / 5) * 30, f: 1, c: rnd(.5, 1.6), ph: i, mv: 0, atkT: 0 }));
  for (let i = 0; i < (big ? 2 : o.wet ? 4 : 6); i++) { const [x, y] = spot(40); F.prey.push({ k: choose1(['gazelle', 'gazelle', 'gnu', 'zebra']), x, y, f: 1, a: rnd(0, 6), tm: rnd(0, 2), ph: 0, mv: 0, r: 22 }) }
  if (!big) for (let i = 0; i < 2; i++) { const [x, y] = spot(40); F.drops.push({ k: 'shine', x, y, t: 0 }) }
  if (o.quest) { const [x, y] = spot(70); F.npcs.push({ k: o.quest.who, x, y: Math.max(y, 620), f: 1, q: 1, r: 40 }); const nx = F.npcs[0]; F.q = { ...o.quest, st: 0, have: 0, pts: o.quest.type == 'esc' ? [Array.from({ length: 10 }, () => spot(60)).sort((a, b) => Math.abs(Math.hypot(a[0] - nx.x, a[1] - nx.y) - 650) - Math.abs(Math.hypot(b[0] - nx.x, b[1] - nx.y) - 650))[0]] : Array.from({ length: o.quest.need }, () => spot(40)) } }
  if (o.herdOn) F.herdAt = 4 + q() * 6;
  return F;
}
const ev = (F, k, a = {}) => F.ev.push({ k, ...a });
function startQuest(F) { const q = F.q; q.st = 1; if (q.type == 'find') for (const [x, y] of q.pts) F.drops.push({ k: 'quest', x, y, t: 0 }); if (q.type == 'kid') { const [x, y] = q.pts[0]; F.npcs.push({ k: q.kid, x, y, f: 1, kid: 1, r: 18, small: 1, ph: 0, mv: 0 }) }
  if (q.type == 'esc') { const n = F.npcs[0]; n.esc = 1; n.ph = 0; n.hp = n.mx = Math.round((50 + 14 * F.lv) * (F.hard || 1)); n.hurt = 0; q.to = { x: q.pts[0][0], y: q.pts[0][1] }; for (let i = 0; i < 2 + (F.lv > 6); i++) { const a = rnd(0, 6.3), e = foe('hyena', F.lv, n.x + Math.cos(a) * 430, n.y + Math.sin(a) * 430, F.by, F.hard); e.woke = 1; e.tgt = n; F.foes.push(e) } } }
// 巣や、守っている動物へのかみつき
function hitT(F, T, dmg, a) {
  if (T == F.hero) return hurtHero(F, dmg, a); if (F.win || F.lose || T.hp <= 0) return; dmg *= rnd(.9, 1.1); T.hp -= dmg; T.hurt = .3; ev(F, 'tgt', { T, n: Math.round(dmg) });
  if (T.hp <= 0) { T.hp = 0; if (T == F.den) { F.lose = 1; ev(F, 'lose', { den: 1 }) } else { T.esc = 0; F.q.st = 4; for (const e of F.foes) if (e.tgt == T) e.tgt = null; ev(F, 'questfail') } }
}
function push(F, e, dx, dy) { // 動かして、木や岩や池にめりこまないよう戻す
  e.x = cl(e.x + dx, 40, F.w - 40); e.y = cl(e.y + dy, 60, F.h - 40);
  for (const b of F.obs) { const d = Math.hypot(e.x - b.x, e.y - b.y), m = b.r + e.r * .55; if (d < m && d > 0) { e.x = b.x + (e.x - b.x) / d * m; e.y = b.y + (e.y - b.y) / d * m } }
}
function hitFoe(F, e, dmg, a, kb = 18, crit) {
  if (e.st == 'flee') return; dmg *= rnd(.9, 1.1); if (e.st == 'stun') dmg *= 1.3; e.hp -= dmg; e.hurt = .18; e.woke = 1; push(F, e, Math.cos(a) * kb / (e.boss || e.heavy ? 3 : 1), Math.sin(a) * kb / (e.boss || e.heavy ? 3 : 1));
  if (!e.boss && !e.heavy && e.st == 'wind' && Math.random() < .5) { e.st = 'idle'; e.c = .7 }
  ev(F, 'hit', { x: e.x, y: e.y - 34, n: Math.round(dmg), crit, e });
  if (e.hp <= 0) {
    e.st = 'flee'; e.tm = 1.6; F.kills++; ev(F, 'down', { e, xp: Math.round(e.xp) }); if (Math.random() < (e.k == 'hyena' ? .16 : .3)) F.drops.push({ k: 'meat', x: e.x, y: e.y, t: 0 });
    if (F.q && F.q.st == 1 && F.q.type == 'hunt' && e.k == 'hyena') { F.q.have++; ev(F, 'quest') }
    if (e == F.boss) { F.win = 1; for (const o of F.foes) if (o != e && o.st != 'flee') { o.st = 'flee'; o.tm = 1.6 } ev(F, 'win') }
  } else if (e.k == 'king' && !e.mad && e.hp < e.mx * .5) { e.mad = 1; e.st = 'idle'; e.c = .8; ev(F, 'mad', { e }); for (let i = 0; i < 2; i++) { const y = foe('young', F.lv, e.x + (i ? 90 : -90), e.y + 40, F.by, F.hard); y.woke = 1; y.hp *= .7; F.foes.push(y) } }
}
function hurtHero(F, dmg, a) {
  const h = F.hero; if (h.inv > 0 || F.win || F.lose) return; dmg *= F.st.def * rnd(.9, 1.1); h.hp -= dmg; h.inv = .75; h.hurt = .25; h.chg = 0; push(F, h, Math.cos(a) * 26, Math.sin(a) * 26); ev(F, 'ouch', { x: h.x, y: h.y - 40, n: Math.round(dmg) });
  if (h.hp <= 0) { if (h.guts > 0) { h.guts = 0; h.hp = h.mx * .3; h.inv = 1.6; ev(F, 'guts') } else { h.hp = 0; F.lose = 1; ev(F, 'lose') } }
}
const alive = F => F.foes.filter(e => e.st != 'flee');
function nearest(list, p, max) { let b = null, m = max; for (const e of list) { const d = D2(e, p); if (d < m) { m = d; b = e } } return b }

// 入力 I: {x,y 方向 -1〜1, atk, dash 押した瞬間, roar 押しているか}
function tick(F, I, dt) {
  dt = Math.min(dt, .034); F.t += dt; const h = F.hero, S = F.st, foes = alive(F);
  for (const k of ['acd', 'dcd', 'inv', 'hurt', 'atkT', 'ct']) h[k] = Math.max(0, h[k] - dt);
  h.gauge = Math.min(100, h.gauge + dt * 2.6 * S.gain); if (!h.ct) h.combo = 0;
  let mx = I.x || 0, my = I.y || 0; h.snare = Math.max(0, (h.snare || 0) - dt); if (h.snare) mx = my = 0; const ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml }
  if (ml > .15 && h.dash <= 0) { h.ang = Math.atan2(my, mx); if (Math.abs(mx) > .12) h.f = mx < 0 ? -1 : 1 }
  // ほえる：長押しでため、はなす。ためすぎるとニャー
  if (I.roar && h.gauge >= 30 && h.dash <= 0) { h.chg += dt; if (h.chg > 1.25) h.pop = 1 }
  if (h.chg > 0 && (!I.roar || h.pop)) {
    const c = h.chg, q = h.pop ? 0 : c < .3 ? .7 : c < .72 ? 1 : c < 1.02 ? 1.45 : 1.1; h.chg = 0; h.gauge -= h.pop ? 15 : 30; const r = (h.pop ? 70 : 165 * q) * (1 + (S.voice - 1) * .5);
    F.rings.push({ x: h.x, y: h.y - 20, r: 20, m: r, team: 1 }); ev(F, 'roar', { q, r }); h.roarT = .45; if (h.pop) h.wait = 1; h.pop = 0;
    if (q) for (const e of foes) { const d = D2(e, h); if (d < r + e.r) { hitFoe(F, e, e.man && q >= 1 ? e.hp * 1.3 : S.atk * .9 * q * S.voice, Math.atan2(e.y - h.y, e.x - h.x), 40 * q); if (e.st != 'flee') { e.st = 'stun'; e.tm = (e.boss ? .9 : 2) * q } } }
  }
  if (h.wait && !I.roar) h.wait = 0; if (h.wait) h.chg = 0; h.roarT = Math.max(0, (h.roarT || 0) - dt);
  if (I.dash && h.dcd <= 0 && h.dash <= 0 && !h.snare) { h.dash = .27; h.dcd = S.dcd; h.inv = Math.max(h.inv, .34); h.chg = 0; h.hits = new Set; ev(F, 'dash') }
  if (h.dash > 0) {
    h.dash -= dt; push(F, h, Math.cos(h.ang) * 640 * dt, Math.sin(h.ang) * 640 * dt);
    for (const e of foes) if (!h.hits.has(e) && D2(e, h) < e.r + 38) { h.hits.add(e); hitFoe(F, e, S.atk * 1.35, h.ang, 34, 1); h.gauge = Math.min(100, h.gauge + 5 * S.gain) }
  } else {
    const v = S.spd * (h.chg > 0 ? .4 : h.atkT > 0 ? .55 : 1); push(F, h, mx * v * dt, my * v * dt); h.mv = ml > .15 ? 1 : 0;
    if (I.atk && h.acd <= 0 && h.chg <= 0) {
      const t = nearest(foes, h, 125); if (t) { h.ang = Math.atan2(t.y - h.y, t.x - h.x); if (Math.abs(t.x - h.x) > 8) h.f = t.x < h.x ? -1 : 1 }
      h.combo = h.combo % 3 + 1; h.ct = .75; h.acd = h.combo == 3 ? .46 : .27; h.atkT = .2; push(F, h, Math.cos(h.ang) * 13, Math.sin(h.ang) * 13); ev(F, 'swing', { n: h.combo }); let n = 0;
      for (const e of foes) { const a = Math.atan2(e.y - h.y, e.x - h.x), d = D2(e, h), da = Math.abs(Math.atan2(Math.sin(a - h.ang), Math.cos(a - h.ang))); if (d < e.r + 62 && (da < 1.25 || d < 40)) { hitFoe(F, e, S.atk * (h.combo == 3 ? 1.6 : 1), a, h.combo == 3 ? 42 : 14, h.combo == 3); n++ } }
      if (n) h.gauge = Math.min(100, h.gauge + 6 * S.gain);
    }
  }
  h.ph += dt * (h.dash > 0 ? 16 : h.mv ? 11 : 0);

  // ---- 相手
  // ---- 攻めてくる群れの次の組。前の組がほぼ片づくか、30秒たったら
  if (F.waves && F.wave < F.waves.length && !F.win && !F.lose && (foes.length <= 1 || F.t > F.nextW)) { const w = F.waves[F.wave++]; F.foes.push(...w); F.nextW = F.t + 30; ev(F, 'wave', { n: F.wave, last: F.wave == F.waves.length }); if (w.includes(F.boss)) ev(F, 'boss') }
  if (F.den) F.den.hurt = Math.max(0, F.den.hurt - dt);
  // ---- ゾウの群れが通る。ぶつかったものは押しのけられ、ハイエナは逃げだす
  if (F.herdAt && F.t > F.herdAt) { F.herdAt = 0; const dir = h.x < F.w / 2 ? -1 : 1, y = cl(h.y + rnd(-200, 200), 320, F.h - 320); F.herd = Array.from({ length: 4 + (Math.random() < .5) }, (_, i) => ({ k: 'elephant', small: i == 2 || i == 4, x: dir > 0 ? -160 - i * 150 : F.w + 160 + i * 150, y: y + rnd(-40, 40), vx: dir > 0 ? 80 : -80, ph: i, r: i == 2 || i == 4 ? 34 : 58 })); ev(F, 'herd') }
  if (F.herd) {
    for (const el of F.herd) { el.x += el.vx * dt; el.ph += dt * 5; for (const o of [h, ...F.pals, ...F.crowd, ...F.prey, ...F.npcs, ...alive(F)]) { const dd = D2(o, el), m = el.r + (o.r || 20) * .6; if (dd < m && dd > 0) { push(F, o, (o.x - el.x) / dd * (m - dd), (o.y - el.y) / dd * (m - dd)); if (o.k == 'hyena' && !o.boss) { o.st = 'flee'; o.tm = 1.6 } } } }
    if (F.herd.every(el => el.vx > 0 ? el.x > F.w + 260 : el.x < -260)) F.herd = null;
  }
  let tokens = 2 - foes.filter(e => e.st == 'wind' || e.st == 'lunge').length;
  for (const e of F.foes) {
    e.hurt = Math.max(0, e.hurt - dt); e.c -= dt; e.mv = 0; const dh = D2(e, h), T = e.tgt && e.tgt.hp > 0 && (e.tgt.esc || e.tgt == F.den) && dh > 210 && !F.win ? e.tgt : h, a = Math.atan2(T.y - e.y, T.x - e.x), d = T == h ? dh : Math.max(1, D2(e, T) - (T.r || 40) + 20);
    if (e.st == 'flee') { e.tm -= dt; e.x -= Math.cos(a) * 330 * dt; e.y -= Math.sin(a) * 330 * dt; e.f = Math.cos(a) > 0 ? -1 : 1; e.mv = 1; e.ph += dt * 15; continue }
    if (e.st == 'stun') { e.tm -= dt; if (e.tm <= 0) { e.st = 'idle'; e.c = Math.max(e.c, .3) } continue }
    if (!e.woke) { if (d < (e.boss ? 330 : 290)) { e.woke = 1; for (const o of foes) if (D2(o, e) < 190) o.woke = 1; if (e.boss) ev(F, 'boss') } else continue }
    if (e.st == 'wind') {
      e.tm -= dt; if (!e.aim || e.tm > .16) e.aim = a; if (Math.abs(Math.cos(a)) > .1) e.f = Math.cos(a) < 0 ? -1 : 1;
      if (e.tm <= 0) { if (e.mvk == 'ring') { F.rings.push({ x: e.x, y: e.y - 20, r: 20, m: e.rr, team: 2 }); ev(F, 'foeroar', { e }); if (d < e.rr + 10) hitT(F, T, e.atk * 1.15, a); e.st = 'idle'; e.c = e.cd } else if (e.mvk == 'shot') { F.shots.push({ x: e.x + Math.cos(e.aim) * 30, y: e.y + Math.sin(e.aim) * 30, vx: Math.cos(e.aim) * 560, vy: Math.sin(e.aim) * 560, a: e.aim, d: e.atk, t: 1.1 }); ev(F, 'bang', { e }); if (e.more > 0) { e.more--; e.tm = .34; e.tm0 = .34; e.aim = null } else { e.st = 'idle'; e.c = e.cd * rnd(.8, 1.3) } } else { e.st = 'lunge'; e.tm = e.lt || (e.boss ? .36 : .26); e.got = 0 } }
      continue;
    }
    if (e.st == 'lunge') {
      e.tm -= dt; e.mv = 1; e.ph += dt * 16; const ls = e.ls || (e.boss ? 520 : 430); push(F, e, Math.cos(e.aim) * ls * dt, Math.sin(e.aim) * ls * dt);
      if (!e.got && d < e.r + 26) { e.got = 1; hitT(F, T, e.atk, e.aim) }
      if (e.tm <= 0) { if (e.more > 0) { e.more--; e.st = 'wind'; e.mvk = 'lunge'; e.tm = .3; e.aim = null } else { e.st = 'idle'; e.c = e.cd * rnd(.8, 1.3) * (e.mad ? .7 : 1) } }
      continue;
    }
    if (e.c <= 0 && d < e.reach && (tokens > 0 || e.boss)) {
      if (e.gun && !(e.boss && d < 300 && Math.random() < .6)) { tokens--; e.st = 'wind'; e.aim = null; e.mvk = 'shot'; e.tm = e.tm0 = .95; e.more = e.boss ? 2 : 0; ev(F, 'wind', { e }); continue }
      tokens--; e.st = 'wind'; e.aim = null; e.mvk = e.boss && Math.random() < (d < 110 ? .5 : .22) ? 'ring' : 'lunge'; e.rr = e.boss == 2 ? 175 : 140; e.tm = e.mvk == 'ring' ? .85 : e.boss ? .52 : .56; e.tm0 = e.tm; e.more = e.boss == 2 && e.mvk == 'lunge' ? (e.mad ? 2 : 1) : 0; ev(F, 'wind', { e }); continue;
    }
    if (e.home && Math.hypot(e.x - e.hx, e.y - e.hy) > e.home) { const b = Math.atan2(e.hy - e.y, e.hx - e.x); push(F, e, Math.cos(b) * e.spd * dt, Math.sin(b) * e.spd * dt); e.f = Math.cos(b) < 0 ? -1 : 1; e.mv = 1; e.ph += dt * 7; continue }
    const want = e.gun ? 300 : e.c < .5 ? e.reach * .7 : e.reach * .95, side = Math.sin(F.t * .7 + e.hx) > 0 ? 1 : -1, go = d > want ? 1 : d < want * .6 ? -.6 : 0; let vx = Math.cos(a) * go + Math.cos(a + 1.57) * side * .5, vy = Math.sin(a) * go + Math.sin(a + 1.57) * side * .5;
    for (const o of foes) if (o != e) { const q = D2(o, e); if (q < 62 && q > 0) { vx += (e.x - o.x) / q * .8; vy += (e.y - o.y) / q * .8 } }
    push(F, e, vx * e.spd * dt, vy * e.spd * dt); e.mv = 1; e.ph += dt * 9; if (Math.abs(Math.cos(a)) > .1) e.f = Math.cos(a) < 0 ? -1 : 1;
  }
  F.foes = F.foes.filter(e => e.st != 'flee' || e.tm > 0);

  // ---- 弾とわな。弾は木や岩で止まる
  for (const b of F.shots) { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; if (F.obs.some(o => o.k != 'pond' && Math.hypot(o.x - b.x, o.y - b.y) < o.r + 5)) b.t = 0; else if (Math.hypot(b.x - h.x, b.y - h.y) < 25 && h.inv <= 0) { b.t = 0; hurtHero(F, b.d, b.a) } }
  F.shots = F.shots.filter(b => b.t > 0);
  for (const t of F.traps) if (t.on && h.dash <= 0 && h.inv <= 0 && !F.win && Math.hypot(t.x - h.x, t.y - h.y) < 24) { t.on = 0; hurtHero(F, 4 + F.lv * 1.1, 0); h.snare = .9; ev(F, 'trap', { x: t.x, y: t.y }) }

  // ---- 仲間：ついて歩き、近い相手をひっかき、ときどき特技
  for (const p of F.pals) {
    p.c -= dt; p.sc -= dt; p.atkT = Math.max(0, p.atkT - dt); const t = foes.length && nearest(foes.filter(e => e.woke), h, 260), to = t || { x: h.x - h.f * (48 + p.i * 34), y: h.y + (p.i ? 34 : -22) }, d = D2(p, to), a = Math.atan2(to.y - p.y, to.x - p.x); p.mv = 0; p.r = 22;
    if (d > (t ? t.r + 34 : 22)) { const v = Math.min(t ? 190 : 260, d * 4); push(F, p, Math.cos(a) * v * dt, Math.sin(a) * v * dt); p.mv = v > 40 ? 1 : 0; p.ph += dt * 10; if (Math.abs(Math.cos(a)) > .2) p.f = Math.cos(a) < 0 ? -1 : 1 }
    else if (t && p.c <= 0) { p.c = 1; p.atkT = .2; p.f = t.x < p.x ? -1 : 1; hitFoe(F, t, S.atk * .4 * S.pals, a, 6) }
    if (D2(p, h) > 520) { p.x = h.x; p.y = h.y + 40 }
    if (p.sc <= 0 && !F.win) {
      if (p.sk == 'heal') { if (h.hp < h.mx * .65 && !F.lose) { const n = Math.round(h.mx * .16 * S.pals); h.hp = Math.min(h.mx, h.hp + n); p.sc = 11; ev(F, 'skill', { p, n }) } }
      else if (t && D2(t, p) < 190) {
        p.sc = p.sk == 'stun' ? 12 : 10; ev(F, 'skill', { p });
        if (p.sk == 'stun') { F.rings.push({ x: p.x, y: p.y - 20, r: 20, m: 150, team: 1 }); for (const e of foes) if (D2(e, p) < 165) { hitFoe(F, e, S.atk * .5 * S.pals, a, 20); if (e.st != 'flee') { e.st = 'stun'; e.tm = e.boss ? .7 : 1.6 } } }
        else if (p.sk == 'smash') hitFoe(F, t, S.atk * 2 * S.pals, a, 40, 1); else { h.gauge = Math.min(100, h.gauge + 35); h.inv = Math.max(h.inv, 1.2) }
      }
    }
  }
  // ---- 群れのほかの仲間：ボスのうしろを歩き、近くの相手を少しずつひっかく。子どもは、巣があれば巣で待つ
  const nA = F.crowd.filter(c => !c.small).length;
  for (const c of F.crowd) {
    c.c -= dt; c.atkT = Math.max(0, c.atkT - dt); c.mv = 0; c.r = c.small ? 12 : 20; const t = !c.small && foes.length ? nearest(foes.filter(e => e.woke), c, 150) : null, row = Math.floor(c.i / 5), col = c.i % 5 - 2;
    const home = c.small && F.den ? { x: F.den.x + col * 28, y: F.den.y + (row % 2 ? 22 : -4) } : { x: h.x - h.f * (72 + row * 40 + Math.abs(col) * 8), y: h.y + col * 30 + (c.small ? 16 : 0) }, to = t || home, dd = D2(c, to), an = Math.atan2(to.y - c.y, to.x - c.x);
    if (dd > (t ? t.r + 30 : 14)) { const v = Math.min(t ? 170 : 250, dd * 3); push(F, c, Math.cos(an) * v * dt, Math.sin(an) * v * dt); c.mv = v > 40 ? 1 : 0; c.ph += dt * 10; if (Math.abs(Math.cos(an)) > .2) c.f = Math.cos(an) < 0 ? -1 : 1 }
    else if (t && c.c <= 0) { c.c = 1.6; c.atkT = .2; c.f = t.x < c.x ? -1 : 1; hitFoe(F, t, S.atk * .5 * S.pals / Math.max(3, nA), an, 4) }
    if (D2(c, c.small && F.den ? home : h) > 600) { c.x = home.x; c.y = home.y }
  }
  // ---- 獲物・落とし物・迷子
  for (const p of F.prey) {
    const d = D2(p, h), run = d < 175; p.tm -= dt; if (run) p.a = Math.atan2(p.y - h.y, p.x - h.x) + Math.sin(F.t * 3 + p.ph) * .5; else if (p.tm <= 0) { p.tm = rnd(1, 3.5); p.a = rnd(0, 6.3); p.go = Math.random() < .5 }
    const v = run ? 178 : p.go ? 38 : 0, ox = p.x, oy = p.y; if (v) { push(F, p, Math.cos(p.a) * v * dt, Math.sin(p.a) * v * dt); if (run && Math.hypot(p.x - ox, p.y - oy) < v * dt * .5) p.a += 1.2; p.f = Math.cos(p.a) < 0 ? -1 : 1 } p.mv = v > 0 ? 1 : 0; p.ph += dt * (run ? 14 : 5);
    if ((h.dash > 0 || h.atkT > 0) && d < 66) { p.gone = 1; F.drops.push({ k: 'meat', x: p.x, y: p.y, t: 0 }); ev(F, 'prey', { x: p.x, y: p.y }) }
  }
  F.prey = F.prey.filter(p => !p.gone);
  for (const d of F.drops) { d.t += dt; if (d.t > .25 && D2(d, h) < 46 && !F.lose) { if (d.k == 'meat' && h.hp >= h.mx) continue; d.gone = 1; if (d.k == 'meat') { const n = Math.round(h.mx * .24 * S.eat); h.hp = Math.min(h.mx, h.hp + n); ev(F, 'eat', { n }) } else if (d.k == 'quest') { F.q.have++; ev(F, 'quest') } else ev(F, 'shine', { x: d.x, y: d.y }) } }
  F.drops = F.drops.filter(d => !d.gone);
  for (const n of F.npcs) if (n.kid) { const d = D2(n, h); if (!n.follow && d < 70) { n.follow = 1; ev(F, 'kid', { n }) } n.mv = 0; if (n.follow && d > 60) { const a = Math.atan2(h.y - n.y, h.x - n.x), v = Math.min(230, d * 3); push(F, n, Math.cos(a) * v * dt, Math.sin(a) * v * dt); n.f = Math.cos(a) < 0 ? -1 : 1; n.mv = 1; n.ph += dt * 13 } if (n.follow && F.q.st == 1 && D2(n, F.npcs[0]) < 150) { F.q.have = 1; ev(F, 'quest'); n.follow = 0; n.home = 1 } }
  // 送りとどける頼みごと。そばにいると歩き、はなれると止まる
  for (const n of F.npcs) if (n.esc && F.q.st == 1) {
    const g = F.q.to, dd = D2(n, g); n.mv = 0; n.hurt = Math.max(0, n.hurt - dt); n.stk = Math.max(0, (n.stk || 0) - dt);
    if (D2(n, h) < 250 && dd > 30) { const an = Math.atan2(g.y - n.y, g.x - n.x) + (n.stk ? 1.2 : 0), ox = n.x, oy = n.y; push(F, n, Math.cos(an) * 62 * dt, Math.sin(an) * 62 * dt); if (Math.hypot(n.x - ox, n.y - oy) < 62 * dt * .4) n.stk = 1; n.f = Math.cos(an) < 0 ? -1 : 1; n.mv = 1; n.ph += dt * 6 }
    if (dd < 40) { F.q.have = 1; n.esc = 0; n.mv = 0; for (const e of F.foes) if (e.tgt == n) e.tgt = null; ev(F, 'quest') }
  }
  for (const r of F.rings) r.r += dt * 520; F.rings = F.rings.filter(r => r.r < r.m);
  if (F.q && F.q.st == 1 && F.q.have >= F.q.need) { F.q.st = 2; ev(F, 'questok') }
}
if (typeof module != 'undefined') module.exports = { makeField, tick, heroStat, needXp, startQuest, D2, nearest, alive };
