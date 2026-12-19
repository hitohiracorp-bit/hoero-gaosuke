// 川に流れ着くもの（ガチャ）。1日1回は無料、広告動画を見ると1日5回まで追加で引ける。
// 持ち物は本編と別に残す（はじめから遊んでも消えない）。身につけられるお守りは1つだけなので、数を集めても強さは積み上がらない。
const RK = 'lion_river', RATE = [['よくある', 60], ['めずらしい', 30], ['とっておき', 10]], ADMAX = 5, SHELL = 3;
const RIVER = {
  stick: { r: 0, n: 'いい感じの流木', d: '力 ＋3、体力 ＋15', t: 'ライオンでも、いい感じの棒は捨てられない。', e: { atk: 3, hp: 15 } },
  sandal: { r: 0, n: '片方だけのサンダル', d: '足の速さ ＋7%', t: 'もう片方の持ち主は、上流で片足で立っている。', e: { spd: .07 } },
  lid: { r: 0, n: 'なべのふた', d: '受ける痛み −10%', t: 'なべは、いまも流れている。', e: { def: .1 } },
  leaf: { r: 0, n: '頭の葉っぱ', d: '見た目', t: 'かくれているつもり。', acc: 'leaf' },
  flower: { r: 0, n: '耳もとの花', d: '見た目', t: 'サバ子とおそろい。サバ子は、気づいていないふり。', acc: 'flower' },
  bell: { r: 1, n: 'ヤギの鈴', d: 'ほえる力 ＋20%、のどの回復 ＋20%', t: '狩りには、まったく向かない。', e: { voice: .2, gain: .2 } },
  lunch: { r: 1, n: '流れてきた弁当箱', d: '肉の回復 ＋50%、体力 ＋20', t: '中身はない。においは、ある。', e: { eat: .5, hp: 20 } },
  mirror: { r: 1, n: 'くもった手鏡', d: '力 ＋3、受ける痛み −7%', t: 'のぞくと、ぼんやりした王がいる。', e: { atk: 3, def: .07 } },
  scarf: { r: 1, n: '砂漠の青い布', d: '見た目', t: 'バルバロの洗濯ものかもしれない。', acc: 'scarf' },
  pearl: { r: 1, n: '貝の首かざり', d: '見た目', t: '奥さまの気分になる。', acc: 'pearl' },
  drum: { r: 2, n: '嵐の太鼓', d: 'ほえる力 ＋20%、体力 ＋25', t: 'たたくと、カバが起きる。', e: { voice: .2, hp: 25 } },
  chain: { r: 2, n: '金ぴかの首かざり', d: '見た目', t: '重い。走ると、あごに当たる。', acc: 'chain' },
  crown: { r: 2, n: '流れてきた王冠', d: '見た目', t: 'どこかの王が、いま、あわてている。', acc: 'crown' }
};
for (const k in RIVER) if (RIVER[k].e) CHARMS['g_' + k] = { n: RIVER[k].n, d: RIVER[k].d, e: RIVER[k].e, g: 1 };
const RI = { own: {}, look: null, free: '', day: '', ad: 0, shell: 0, n: 0 };
try { const d = JSON.parse(localStorage.getItem(RK)); if (d) { Object.assign(RI, d); RI.own = Object.fromEntries(Object.entries(d.own || {}).filter(([k]) => RIVER[k])); if (!RI.own[RI.look]) RI.look = null } } catch (e) { }
const saveR = () => { try { localStorage.setItem(RK, JSON.stringify(RI)) } catch (e) { } };
const today = () => { const d = new Date; return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}` };
const freeLeft = () => RI.free != today(), adLeft = () => ADMAX - (RI.day == today() ? RI.ad : 0), missing = () => Object.keys(RIVER).filter(k => !RI.own[k]);
const riverGear = () => Object.keys(RIVER).filter(k => RI.own[k] && RIVER[k].e).map(k => 'g_' + k);
const wear = () => { CH.me.acc = RI.look ? RIVER[RI.look].acc : undefined };
// 1回引く。{id, dup}
function drawRiver(rnd = Math.random) { let x = rnd() * 100, r = 0; while (r < 2 && x >= RATE[r][1]) x -= RATE[r++][1]; const l = Object.keys(RIVER).filter(k => RIVER[k].r == r), id = l[Math.floor(rnd() * l.length)], dup = !!RI.own[id]; RI.own[id] = (RI.own[id] || 0) + 1; RI.n++; if (dup) RI.shell++; return { id, dup } }

const ICON = {
  stick: '<path d="M18 78Q44 58 84 20M52 50l24 6" stroke="#8a5a30" stroke-width="10"/><path d="M22 74Q44 56 78 24" stroke="#c08a52" stroke-width="3"/>',
  sandal: '<ellipse cx="50" cy="52" rx="20" ry="36" fill="#e2703a"/><path d="M34 52Q50 24 66 52M50 34v-14" stroke="#22160f" stroke-width="6"/>',
  lid: '<path d="M12 64Q50 10 88 64Z" fill="#9fb0b8"/><path d="M8 66h84" stroke="#5d6d75" stroke-width="8"/><circle cx="50" cy="28" r="8" fill="#22160f"/>',
  bell: '<path d="M30 70Q32 26 50 24T70 70Z" fill="#d9a520"/><path d="M24 72h52" stroke="#8f6a0c" stroke-width="8"/><circle cx="50" cy="82" r="7" fill="#22160f"/><path d="M42 22q8-14 16 0" stroke="#8f6a0c" stroke-width="5"/>',
  lunch: '<rect x="14" y="34" width="72" height="42" rx="8" fill="#c8321e"/><path d="M14 48h72" stroke="#7d1c10" stroke-width="5"/><rect x="42" y="42" width="16" height="13" rx="3" fill="#ffc93c"/>',
  mirror: '<circle cx="50" cy="38" r="26" fill="#cfe9ee" stroke="#8a5a30" stroke-width="7"/><path d="M50 66v26" stroke="#8a5a30" stroke-width="10"/><path d="M36 40l14-14M44 48l18-18" stroke="#fff" stroke-width="5"/>',
  drum: '<path d="M22 30L34 86H66L78 30Z" fill="#9a5426"/><path d="M26 44L38 80 50 44 62 80 74 44" stroke="#ffc93c" stroke-width="4"/><ellipse cx="50" cy="30" rx="29" ry="11" fill="#f3ede1" stroke="#22160f" stroke-width="4"/>'
};
const thing = k => RIVER[k].acc ? lion({ ...CH.me, acc: RIVER[k].acc }) : `<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">${ICON[k]}</svg>`;
const rk = k => `<em class="rk r${RIVER[k].r}">${RATE[RIVER[k].r][0]}</em>`;

async function showGot(k, dup, seen) {
  Snd.tap(); const d = RIVER[k], own = d.acc ? RI.look == k : S.eq == 'g_' + k;
  if (!seen) setTimeout(() => RIVER[k].r == 2 ? Snd.big() : Snd.win(), 700);
  const i = await ask(`${ART[k] ? artSvg(k) : `<div class="flow"><div class="${seen ? '' : 'got'}">${thing(k)}</div></div>`}${rk(k)}<h2>${d.n}</h2><p>${ART[k] ? ART[k][0] + '<br>' : ''}${d.t}</p><p class="fact">${d.acc ? '身につけると、見た目が変わる。強さは変わらない。' : `お守り：${d.d}`}</p>${dup ? `<p>もう持っていた。かわりに、貝がらを1枚。（${RI.shell}枚）</p>` : ''}`, own ? [['とじる']] : [['身につける', , 'main'], ['しまっておく']]);
  if (!own && i == 0) { if (d.acc) { RI.look = k; wear() } else S.eq = 'g_' + k; saveR(); save() }
}
async function river() {
  if (lock) return; lock = true; Snd.init(); let note = '';
  for (; ;) {
    const free = freeLeft(), left = adLeft(), all = Object.keys(RIVER), ms = missing(), ads = AD.on && left > 0 && ms.length, act = [];
    if (ms.length && free) act.push(['free', ['今日の1回を引く', '無料', 'main']]);
    if (ads) act.push(['ad', AD.free ? ['もう1回引く', '広告なし（購入ずみ）', free ? 'sub' : 'main'] : ['広告動画を見て1回引く', '広告をさがしています…', free ? 'sub' : 'main']]);
    if (ms.length && RI.shell >= SHELL) act.push(['shell', [`貝がら${SHELL}枚と交換`, '持っていないものから、好きな1つ']]);
    act.push(['', ['もどる']]);
    const i = await ask(`<h2>川に流れ着くもの</h2><p>${ms.length ? 'のぞくと、何かが流れてくる。はずれは、ない。' : 'ぜんぶ集めた。川は、今日もきれいだ。'}</p>${note ? `<p class="note" role="status">${note}</p>` : ''}
      <div class="rates">${RATE.map(([n, p], r) => `<div><em class="rk r${r}">${n}</em><b>${p}%</b><small>${all.filter(k => RIVER[k].r == r).length}種類から1つ</small></div>`).join('')}</div>
      <p class="rule">無料は1日1回。${!AD.on ? '' : AD.free ? `追加の1回は、広告なしで引ける（今日はあと${left}回）。` : `広告動画は、最後まで見ると1回引ける（今日はあと${left}回）。途中でとじてもよいが、そのときは引けない。`}持っているものが出たら、貝がら1枚になる（いま${RI.shell}枚）。</p>
      <p class="rule">何が出るかは、のぞいた時に決まる。金色の川なら、かならず「とっておき」。ほえかたで中身は変わらない。</p>
      <h3>図鑑 ${all.length - ms.length}／${all.length}</h3><p class="rule">${RATE.map(([n], r) => `${n} ${all.filter(k => RIVER[k].r == r && RI.own[k]).length}／${all.filter(k => RIVER[k].r == r).length}`).join('　')}。持っているものは、押すと身につく。</p><div class="things">${all.map(k => { const o = RI.own[k], on = o && (RIVER[k].acc ? RI.look == k : S.eq == 'g_' + k); return `<button data-k="${k}" ${o ? '' : 'disabled'} aria-pressed="${!!on}" class="${on ? 'on' : ''}"><i>${o ? thing(k) : goods(k)}</i><span>${rk(k)}<b>${RIVER[k].n}</b>${RIVER[k].d}${o ? '' : '・まだ'}</span></button>` }).join('')}</div>
      ${laws()}<h3>とっておきの一枚絵</h3><div class="arts3">${Object.keys(ART).map(k => RI.own[k] ? `<button data-a="${k}" aria-label="${RIVER[k].n}の一枚絵を見る">${artSvg(k)}</button>` : `<div class="no">${goods(k)}<span>まだ見ていない</span></div>`).join('')}</div>`, act.map(a => a[1]), 'wide riv', d => {
      d.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { Snd.tap(); const s = document.createElement('div'); s.className = 'artv'; s.innerHTML = `${artSvg(b.dataset.a)}<p>${ART[b.dataset.a][0]}</p><button class="main">とじる</button>`; d.append(s); const x = s.querySelector('button'); x.onclick = () => { s.remove(); b.focus() }; x.focus() });
      d.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (RIVER[k].acc) { RI.look = RI.look == k ? null : k; wear() } else S.eq = S.eq == 'g_' + k ? null : 'g_' + k; saveR(); save(); Snd.tap(); const on = RIVER[k].acc ? RI.look == k : S.eq == 'g_' + k; d.querySelectorAll('[data-k]').forEach(x => { if (!RIVER[x.dataset.k].acc == !RIVER[k].acc) { x.classList.toggle('on', x == b && on); x.setAttribute('aria-pressed', x == b && on) } }) });
      if (ads && !AD.free) { const b = d.querySelectorAll('.ch button')[act.findIndex(a => a[0] == 'ad')], m = b.querySelector('small'); b.disabled = true; AD.find(ok => { b.disabled = !ok; m.textContent = ok ? `今日はあと${left}回` : 'いまは広告がありません。時間をおいて、また来てください' }) }
    });
    const a = act[i][0]; note = ''; if (!a) break;
    if (a == 'shell') { const k = ms[await ask('<h2>どれにする？</h2>', ms.map(k => [RIVER[k].n, `${RATE[RIVER[k].r][0]}・${RIVER[k].d}`]))]; RI.shell -= SHELL; RI.own[k] = 1; saveR(); await showGot(k); continue }
    if (a == 'ad') { if (!await AD.show()) { note = '最後まで見ていないので、引けなかった。回数は減っていない。'; continue } RI.ad = ADMAX - left + 1; RI.day = today() } else RI.free = today();
    const g = drawRiver(); saveR(); await riverShow(g.id); await showGot(g.id, g.dup, true);
  }
  lock = false; save(); paint();
}
