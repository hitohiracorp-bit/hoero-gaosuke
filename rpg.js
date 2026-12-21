// ロールプレイング部分の決まりだけ。画面は触らない
if (typeof require != 'undefined' && typeof MAPS == 'undefined') { global.MAPS = require('./map.js'); Object.assign(global, require('./data.js'), require('./act.js'), require('./life.js')) }
let S = null;
const pick = a => a[Math.floor(Math.random() * a.length)];
const pl = id => PL[S.map][id], adj = id => MAPS[S.map].adj[id] || [], ids = () => Object.keys(PL[S.map]);
const mine = id => !!S.own[id], ownN = () => ids().filter(mine).length;
const hard = () => HOMES[S.home].k * (1 + Math.min(.45, S.claims * .022)); // お守りや頼みごとで強くなるぶん、先へ進むほど相手も強く
function newGame(home, name) {
  S = { v: 2, home, name: name || CH.me.n, map: home, lv: 1, xp: 0, tr: {}, add: { ...HOMES[home].add }, eq: null, bag: [], pals: ['saba'], party: ['saba'], claims: 0, learn: 0, seen: {}, camped: {}, campAt: 0, helped: {}, time: 0, ko: 0, hunts: 0, nya: 0, rest: 0 }; lifeInit(S);
  setStage([['r1', HOMES[home].r[0]], ['r2', HOMES[home].r[1]]], HOMES[home].start); return S;
}
// 王の本拠地から順番に広げて、どの土地がどの王のものかを決める
function setStage(kings, start) {
  S.own = {}; S.reg = {}; S.king = {}; S.cl = {}; const q = {};
  for (const [k, h] of kings) { S.king[k] = { home: h, beat: 0 }; S.reg[h] = k; q[k] = [h]; S.cl[k] = 0 }
  while (Object.values(q).some(l => l.length)) for (const [k] of kings) { const i = q[k].shift(); if (i) for (const a of adj(i)) if (!S.reg[a]) { S.reg[a] = k; q[k].push(a) } }
  S.own[start] = 1; S.seen[S.map + start] = 1;
}
function toContinent() { S.map = 'af'; S.time1 = S.time; setStage(['kN', 'kW', 'kC', 'kE', 'kS'].map(k => [k, CH[k].home == S.home ? 'na' : CH[k].home]), S.home) }
const isHome = id => Object.keys(S.king).some(k => S.king[k].home == id && !S.king[k].beat);
const landsOf = k => ids().filter(i => S.reg[i] == k && !mine(i));
const needFor = k => { const l = ids().filter(i => S.reg[i] == k && i != S.king[k].home && !(S.map == 'af' ? i == S.home : i == HOMES[S.home].start)).length; return Math.max(0, Math.min(S.map == 'af' ? 3 : 2, l) - S.cl[k]) };
const near = id => !mine(id) && adj(id).some(mine);
const canEnter = id => near(id) && !(isHome(id) && needFor(S.reg[id]) > 0);
const targets = () => ids().filter(near);
const lvOf = id => 1 + Math.floor(S.claims * .9) + (isHome(id) ? 1 : 0);
// 縄張りを取る。本拠地なら王が降参し、その王の土地がまとめて手に入って、王が仲間になる
function claim(id) {
  const k = S.reg[id], r = { king: null, extra: [] }; seasonPass(S); S.claims++; S.rest = 0; S.cl[k]++;
  if (isHome(id)) { r.king = k; r.extra = landsOf(k).filter(i => i != id); for (const i of r.extra) S.own[i] = S.seen[S.map + i] = 1; S.king[k].beat = 1; if (!S.pals.includes(k)) { S.pals.push(k); if (S.party.length < 2) S.party.push(k) } }
  S.own[id] = 1; S.seen[S.map + id] = 1; return r;
}
const unified = () => ownN() == ids().length;
// 経験。上がった数を返す。特技は2レベルごとに1つ
function gainXp(n) { let up = 0; S.xp += Math.round(n); while (S.xp >= needXp(S.lv)) { S.xp -= needXp(S.lv); S.lv++; up++ } return up }
const pendingLearn = () => Math.floor(S.lv / 2) - S.learn;
function offer() { const l = TRAITS.filter(t => (S.tr[t.id] || 0) < t.max), o = []; while (o.length < 3 && l.length) o.push(l.splice(Math.floor(Math.random() * l.length), 1)[0]); return o }
function learnTrait(id) { S.tr[id] = (S.tr[id] || 0) + 1; S.learn++ }
const palSkill = id => CH[id].sk;
function fieldOpt(id, mode) {
  const quest = (mode == 'land' || mode == 'walk') && !S.helped[S.map + id] ? pick(QUESTS) : null; let seed = 11; for (const c of S.map + id) seed = seed * 33 % 99991 + c.charCodeAt();
  return { P: S, lv: mode == 'walk' ? Math.max(1, lvOf(id) - 1) : mode == 'final' ? lvOf(id) + 1 : lvOf(id), bio: pl(id).b, mode, by: mode == 'final' ? 'kF' : S.reg[id], pals: S.party.map(p => ({ id: p, sk: palSkill(p) })), quest, hard: hard(), seed, slot: S.slot, wet: wet(S), herdOn: mode == 'walk' && Math.random() < .4,
    crowd: [...S.pals.filter(p => !S.party.includes(p)).map(id => ({ id })), ...(S.mem || []).filter(m => m.baby).map(m => ({ id: m.id, small: 1 }))], man: mode == 'land' && S.claims >= 3 && Math.random() < .4 };
}
function nextCharm() { const l = Object.keys(CHARMS).filter(k => !CHARMS[k].g && !S.bag.includes(k)); return l.length ? pick(l) : null }
const getS = () => S, setS = x => S = x;
if (typeof module != 'undefined') module.exports = { newGame, toContinent, claim, unified, gainXp, pendingLearn, offer, learnTrait, fieldOpt, targets, canEnter, isHome, near, nextCharm, getS, pick, ids, needFor, ownN };
