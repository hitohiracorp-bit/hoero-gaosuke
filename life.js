// 時間とバロメーター。前半は決まりだけ（dev/sim.js でも使う）、後半（ここから画面〜）は見せ方
// 時刻 S.slot は、行動するたびに進む。季節と年は、縄張りを1つ取るたびに半年進む（負けても、歩きまわっても、年はとらない）
const SLOTS = [
  { n: '朝', d: '足の速さ ＋6%', t: 'すずしくて、足がよく動く。', e: { spd: .06 }, c: '#ffd98a' },
  { n: '昼', d: '受ける痛み −8%、のどの回復 −15%', t: '暑い。相手も、だるい。', e: { def: .08, gain: -.15 }, c: '#ffb52e' },
  { n: '夕方', d: '肉の回復 ＋40%', t: '狩りどき。腹もへる。', e: { eat: .4 }, c: '#f27a1a' },
  { n: '夜', d: 'ほえる力 ＋15%、ハイエナが1頭多い', t: '声が遠くまで届く。静かな夜なら、8キロ先でも聞こえるとされる。', e: { voice: .15 }, c: '#9db4ea' }
];
const START = 6; // はじまりは3歳（半年×6）
const CARE = {
  atk: { n: '力', a: '爪をとぐ', d: '力 ＋1', say: '木が1本、ささくれたね。' },
  hp: { n: '体', a: 'よく食べて寝る', d: '体力 ＋5', say: '食べて、寝て、起きて、また食べたね。' },
  spd: { n: '足', a: '朝の見回り', d: '足の速さ ＋1%', say: '走って帰ってきたの？ なにか忘れもの？' },
  voice: { n: '声', a: '遠くへほえる練習', d: 'ほえる力 ＋2%', say: '山のむこうから、返事が来たよ。「うるさい」って。' },
  mane: { n: 'たてがみ', a: 'たてがみの手入れ', d: 'たてがみ ＋7', say: '枝が3本と、知らない鳥が1羽、出てきたよ。' },
  bond: { n: 'きずな', a: 'みんなと遊ぶ', d: 'きずな ＋7', say: '全員に、しっぽをかまれてたね。' }
};
const ageOf = P => (P.claims - (P.bossAt == null ? -START : P.bossAt)) / 2, wet = P => P.claims % 2 == 0;
const lifeInit = P => { if (P.mane == null) Object.assign(P, { slot: 0, mane: P.gen ? 45 : P.claims ? Math.min(80, 25 + P.claims * 4) : 25, bond: P.claims ? 45 : 30, bossAt: P.gen ? P.tHeir - 5 : -START, care: -1 }); return P };
const raise = (P, k, n) => { const o = P[k]; P[k] = Math.max(5, Math.min(100, P[k] + n)); return P[k] - o };
// 年による力と体力。5歳から10歳がさかり、そのあとは少しずつおとろえる（下げどまり −10%）
const prime = P => { const a = ageOf(P); return a < 5 ? 1 : a <= 10 ? 1.04 : Math.max(.9, 1.04 - .02 * (a - 10)) };
const lifeMod = P => ({ e: P.slot >= 0 ? SLOTS[P.slot].e : {}, prime: P.mane == null ? 1 : prime(P), pals: 1 + .2 * (P.bond || 0) / 100 });
const awe = P => .08 * (P.mane || 0) / 100; // たてがみを見て、親分と王がひるむ
// 半年たつ。たてがみは7歳ごろまで伸び、11歳をすぎると薄くなる
function seasonPass(P) { P.was = baro(P).map(x => x.v); const a = ageOf(P); raise(P, 'mane', a < 7 ? 4 : a < 11 ? 1 : -3); raise(P, 'bond', 1) }
const careOK = P => P.care !== P.claims;
function careFor(P, k) { P.care = P.claims; if (k == 'mane' || k == 'bond') raise(P, k, 7); else P.add[k] = (P.add[k] || 0) + { atk: 1, hp: 5, spd: .01, voice: .02 }[k] }
// 6つのバロメーター（0〜100）。時刻の影響は入れない
function baro(P) {
  const s = heroStat({ ...P, slot: -1 }), v = x => Math.round(Math.max(4, Math.min(100, x)));
  return [['atk', s.atk / 1.4, `ひっかく力 ${Math.round(s.atk)}`], ['hp', s.mx / 8, `体力 ${s.mx}`], ['spd', (s.spd - 185) / 1.05, `足の速さ ${Math.round(s.spd / 2.05)}%`], ['voice', (s.voice - .8) / .012, `ほえる力 ${Math.round(s.voice * 100)}%`], ['mane', P.mane, `親分と王の体力 −${(awe(P) * 100).toFixed(0)}%`], ['bond', P.bond, `仲間の力 ＋${Math.round((lifeMod(P).pals - 1) * 100)}%`]].map(([k, x, d]) => ({ k, v: v(x), d }));
}
const RANK = [[0, 'ひよっこ'], [26, '若ライオン'], [42, 'いっちょまえ'], [60, '堂々たるボス'], [78, '百獣の王']];
const dignity = P => Math.round(baro(P).reduce((a, x) => a + x.v, 0) / 6), rankOf = n => RANK.filter(r => n >= r[0]).pop()[1];
if (typeof module != 'undefined') module.exports = { SLOTS, CARE, ageOf, wet, lifeInit, raise, prime, lifeMod, awe, seasonPass, careOK, careFor, baro, dignity, rankOf };

// ---- ここから画面
const maneName = () => mySex() == 'm' ? 'たてがみ' : '毛なみ', careN = k => k == 'mane' ? maneName() : CARE[k].n;
const ageText = () => { const a = ageOf(S); return `${Math.floor(a)}歳${a % 1 ? '半' : ''}` }, seasonN = () => wet(S) ? '雨季' : '乾季';
// 見た目。たてがみは数字のとおりに伸び、濃くなり、8歳ごろから白いものが混ざる
function lifeLook() {
  const m = CH.me, a = ageOf(S); m.mane0 = m.mane; m.mane20 = m.mane2; m.mn = Math.round(S.mane / 10) / 10; if (!m.mane) return;
  const w = Math.max(0, Math.min(.5, (Math.floor(a) - 8) * .08)), d = m.mn * .2; m.mane = blend(blend(m.mane, '#2a120a', d), '#cfc8bb', w); m.mane2 = blend(m.mane2, '#b9b2a6', w);
}
const reLook = () => syncPride();
const pass = () => { S.slot = (S.slot + 1) % 4 };
const sky = i => `<svg class="sun" viewBox="0 0 24 24" aria-hidden="true">${i == 3 ? '<path d="M15 2.5A9.6 9.6 0 1 0 21.5 15 7.6 7.6 0 0 1 15 2.5Z" fill="#9db4ea"/>' : i == 1 ? `<circle cx="12" cy="12" r="5.4" fill="#ffc93c"/><g stroke="#ffc93c" stroke-width="2.4" stroke-linecap="round">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M12 1.6v2.6" transform="rotate(${a} 12 12)"/>`).join('')}</g>` : `<path d="M4 16a8 8 0 0 1 16 0Z" fill="${i ? '#f27a1a' : '#ffd98a'}"/><path d="M1.5 19.5h21" stroke="${i ? '#f27a1a' : '#ffd98a'}" stroke-width="2.4" stroke-linecap="round"/>`}</svg>`;
function clock() { const b = $('when'); $('mapW').dataset.slot = S.slot; b.innerHTML = `${sky(S.slot)}<span><b>${SLOTS[S.slot].n}</b>${seasonN()}・${ageText()}</span>` }
const seasonLine = () => `<p class="fact">半年たって、${seasonN()}になった。${esc(S.name)}は${ageText()}。</p>`;
function radar() {
  const b = baro(S), P = (i, r) => [150 + Math.sin(i * Math.PI / 3) * r, 112 - Math.cos(i * Math.PI / 3) * r].map(x => x.toFixed(1)).join(), poly = f => b.map((x, i) => P(i, f(x, i))).join(' ');
  return `<svg class="radar" viewBox="0 0 300 226" role="img" aria-label="${b.map(x => careN(x.k) + x.v).join('、')}">${[1, .75, .5, .25].map((q, i) => `<polygon points="${poly(() => 82 * q)}" fill="${i % 2 ? '#fff' : '#f3ede1'}" stroke="#d8cdb8"/>`).join('')}${b.map((x, i) => `<path d="M150 112L${P(i, 82)}" stroke="#d8cdb8"/>`).join('')}${S.was ? `<polygon points="${poly((x, i) => Math.max(4, S.was[i]) * .82)}" fill="none" stroke="#6a5a4b" stroke-width="2" stroke-dasharray="4 4"/>` : ''}<polygon points="${poly(x => x.v * .82)}" fill="#f27a1a66" stroke="#c9500a" stroke-width="3" stroke-linejoin="round"/>${b.map((x, i) => { const [a, y] = P(i, 98).split(','); return `<text x="${a}" y="${+y + 5}" text-anchor="${i % 3 ? i < 3 ? 'start' : 'end' : 'middle'}">${careN(x.k)} ${x.v}</text>` }).join('')}</svg>`;
}
async function boss() {
  if (lock) return; lock = true; Snd.init(); const d = dignity(S), nx = RANK.find(r => r[0] > d), a = ageOf(S), z = SLOTS[S.slot];
  await ask(`<div class="bt">${lion(CH.me)}<div><em>${rankOf(d)}</em><h2>${esc(S.name)}</h2><p>${S.gen + 1}代目のボス。${ageText()}。${a < 5 ? 'まだ育ちざかり。' : a <= 10 ? 'いまが、さかり。力と体力 ＋4%。' : `年をとってきた。力と体力 ${prime(S) >= 1 ? '＋' : '−'}${Math.abs(Math.round((prime(S) - 1) * 100))}%。`}</p></div></div>
    ${radar()}<p class="rule">風格 ${d}。${nx ? `あと${nx[0] - d}で「${nx[1]}」。` : 'これより上は、ない。'}${S.was ? '点線は、半年前。' : ''}</p>
    <div class="baro">${baro(S).map(x => `<div><b>${careN(x.k)}</b><span class="bar"><i style="width:${x.v}%"></i></span><b>${x.v}</b><small>${x.d}</small></div>`).join('')}</div>
    <p class="fact">${mySex() == 'm' ? 'たてがみは、勝つと伸び、負けると抜け、年をとると白くなる。本物のライオンでも、黒くて長いたてがみのオスは、ほかのオスに避けられ、メスに好かれるという研究がある。' : 'メスのボスは、たてがみのかわりに毛なみで見られる。勝つとつやが出て、負けると荒れる。'}<br>昼寝のとき、半年に1回、どれか1つを育てられる。</p>
    <h3>いまの時間</h3><p>${z.n}。${z.t}<br><b>${z.d}</b></p><p>${wet(S) ? '雨季。水たまりがふえ、獲物はちらばる。' : '乾季。水場に獲物が集まる。'}</p>`, [['とじる']], 'wide');
  lock = false;
}
// 昼寝のすごしかた。育てるのは半年に1回。寝るだけなら、起きる時刻をえらべる
async function rest() {
  const ks = Object.keys(CARE);
  if (careOK(S)) {
    const b = baro(S), i = await ask('<h2>どうすごす？</h2><p>半年に1回、どれか1つを育てられる。（）は、いまの数字。</p>', [...ks.map(k => [k == 'mane' ? maneName() + 'の手入れ' : CARE[k].a, `${CARE[k].d.replace('たてがみ', maneName())}（${b.find(x => x.k == k).v}）`]), ['ただ寝る', '育てずに、起きる時刻をえらぶ']], 'care');
    if (i < 6) { careFor(S, ks[i]); reLook(); Snd.win(); await talk([['saba', , CARE[ks[i]].say]], [[CARE[ks[i]].d.replace('たてがみ', maneName()), , 'main']]); pass(); return }
  }
  const l = [1, 2, 3].map(n => (S.slot + n) % 4), w = pick(S.pals);
  const i = await talk([[w, , w == 'saba' ? pick(['……すう。', 'もう寝たよ。', 'ライオンは1日20時間寝るんだって。まだ12時間残ってる。']) : `${pick(['……むにゃ。', '昼寝はいい。', '日かげを、半分ゆずる。'])}`]], [...l.map(x => [`${SLOTS[x].n}まで寝る`, SLOTS[x].d]), ['やっぱり起きる']]); if (i < 3) S.slot = l[i];
}
