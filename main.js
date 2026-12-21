// 地図・会話・仲間・物語の流れ
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';');
const KEY = 'lion_save2'; // 陣取り版の lion_save1 とは形が違うので分けている
let sel = null, view = null, lock = false, els = {};

// アプリ版の広告と買い切り。ウェブには window.APP_STORE が無いので、どれも何もしない。
// 区切りの広告は、野原から地図にもどった所だけ。出すかどうかは向こうが決める（初回まで・前の広告からの間）。
const INAPP = () => !!window.APP_STORE;
const ADBREAK = () => window.APP_STORE ? window.APP_STORE.next() : Promise.resolve(false);
const ADSHOP = () => { if (window.APP_STORE) window.APP_STORE.open() };

// ---- 保存（何かが変わるたびに自動で）
function load() { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && d.v == 2 && HOMES[d.home] ? d : null } catch (e) { return null } }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) { } }
function wipe() { try { localStorage.removeItem(KEY) } catch (e) { } }

// ---- 窓。btns: [名前, 説明, 見た目]。押した番号を返す
function ask(html, btns = [['つぎへ']], cls = '', bind) {
  return new Promise(ok => {
    const d = $('dlg'); d.className = '';
    d.innerHTML = `<div class="box ${cls}">${html}<div class="ch">${btns.map((b, i) => `<button class="${b[2] || (btns.length > 1 ? 'sub' : 'main')}" data-i="${i}">${b[1] ? `<b>${b[0]}</b><small>${b[1]}</small>` : b[0]}</button>`).join('')}</div></div>`;
    d.hidden = false; d.scrollTop = 0; if (bind) bind(d);
    d.querySelectorAll('.ch button').forEach(b => b.onclick = () => { Snd.init(); Snd.tap(); d.hidden = true; d.innerHTML = ''; ok(+b.dataset.i) });
    d.querySelector('.ch button').focus({ preventScroll: true });
  });
}
// 会話。l: [だれ, 名前（なくてよい）, せりふ, 表情]。最後のせりふに選択肢が付く
const pic = (w, st) => CH[w] ? lion(CH[w], st) : `<img class="lion beast" alt="" src="${sprite(w, 'i').toDataURL()}">`;
async function talk(l, btns = [['つぎへ', , 'main']]) {
  for (let i = 0; i < l.length; i++) {
    const [w, n, t, st] = l[i], end = i == l.length - 1, b = end ? btns : [['つぎへ', , 'main']];
    const r = await new Promise(ok => {
      const d = $('dlg'); d.className = 'talk'; d.innerHTML = `<div class="tk"><div class="who">${pic(w, st)}</div><div class="bal"><h2>${esc(w == 'me' ? S.name : n || CH[w].n)}</h2><p>${esc(t)}</p><div class="ch">${b.map((x, k) => `<button class="${x[2] || 'sub'}" data-i="${k}">${x[1] ? `<b>${x[0]}</b><small>${x[1]}</small>` : x[0]}</button>`).join('')}</div></div></div>`;
      d.hidden = false; d.querySelectorAll('.ch button').forEach(x => x.onclick = () => { Snd.init(); Snd.tap(); ok(+x.dataset.i) }); d.querySelector('.ch button').focus({ preventScroll: true });
    });
    if (end) { $('dlg').hidden = true; $('dlg').innerHTML = ''; return r }
  }
}
function toast(l) {
  const t = $('toast');
  for (const [c, m] of l.slice(0, 5)) { const p = document.createElement('p'); p.className = c; p.textContent = m; t.append(p); setTimeout(() => p.remove(), 4200) }
  while (t.children.length > 5) t.firstChild.remove();
}

// ---- 地図
const BC = { sv: '#e6cb7f', ds: '#f1dfb4', fo: '#8db873', mt: '#c3b295', wt: '#a7cfae', co: '#f2d596' };
const colorOf = id => mine(id) ? CH.me.c : CH[S.reg[id]].c;
function drawMap() {
  const M = MAPS[S.map], N = Object.entries(M.nodes); els = {};
  const sw = S.map == 'af' ? ISLANDS.flatMap(i => adj(i).map(a => `M${M.nodes[i].x} ${M.nodes[i].y}L${M.nodes[a].x} ${M.nodes[a].y}`)).join('') : '';
  $('map').innerHTML = `<path class="swim" d="${sw}"/>` + N.map(([id, n]) => `<path class="t" data-id="${id}" fill="${colorOf(id)}" d="${n.d}" tabindex="0" role="button"/>`).join('')
    + `<path class="grid" d="${M.grid}"/><path class="sel2"/><path class="sel"/>` + N.map(([id, n]) => `<text data-t="${id}" x="${n.x}" y="${n.y}"></text>`).join('');
  $('map').querySelectorAll('path.t').forEach(p => els[p.dataset.id] = { p });
  $('map').querySelectorAll('text').forEach(t => els[t.dataset.t].x = t);
  whole(S.map == 'af' && innerWidth < 860); paint();
}
const px = () => { const r = $('map').getBoundingClientRect(); return Math.min(r.width / view.w, r.height / view.h) || 1 };
function whole(near) {
  const M = MAPS[S.map], l = ids().filter(mine);
  if (near && l.length && l.length < 14) { const av = k => l.reduce((a, i) => a + M.nodes[i][k], 0) / l.length; view = { x: av('x') - 230, y: av('y') - 210, w: 460, h: 420 } }
  else view = { x: 0, y: 0, w: M.w, h: M.h };
  setV();
}
function setV() {
  const M = MAPS[S.map];
  view.x = Math.max(-view.w * .5, Math.min(M.w - view.w * .5, view.x)); view.y = Math.max(-view.h * .5, Math.min(M.h - view.h * .5, view.y));
  $('map').setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`); labels();
}
function zoom(k, cx = view.x + view.w / 2, cy = view.y + view.h / 2) {
  const r = Math.max(170, Math.min(MAPS[S.map].w * 1.15, view.w * k)) / view.w;
  view = { x: cx - (cx - view.x) * r, y: cy - (cy - view.y) * r, w: view.w * r, h: view.h * r }; setV();
}
function labels() { // 文字は画面上でいつも同じ大きさ。入りきらない土地は省く
  const s = px(), M = MAPS[S.map], cell = S.map == 'af' ? 17 : S.home == 'za' ? 44 : 40;
  for (const id in els) {
    const n = M.nodes[id], sz = Math.sqrt(n.n) * cell * s, t = els[id].x, name = sz > (pl(id).n.length * 13 + 8), f = 13 / s, mk = (isHome(id) ? '♛' : '') + (near(id) ? 'Lv' + lvOf(id) : mine(id) && helpable(id) ? '？' : '');
    t.setAttribute('class', 'm'); t.setAttribute('stroke-width', 3.4 / s);
    t.innerHTML = sz < 25 && id != sel ? '' : name ? `<tspan x="${n.x}" dy="${mk ? -.2 * f : .35 * f}" font-size="${f}">${pl(id).n}</tspan>${mk ? `<tspan x="${n.x}" dy="${1.25 * f}" font-size="${f * 1.1}">${mk}</tspan>` : ''}` : `<tspan font-size="${f}" dy="${.35 * f}">${mk}</tspan>`;
  }
}
const helpable = id => !S.helped[S.map + id];
function paint() {
  const tg = new Set(targets().filter(canEnter));
  for (const id in els) {
    const p = els[id].p; p.setAttribute('fill', colorOf(id)); p.setAttribute('class', 't' + (mine(id) ? ' mine' : tg.has(id) ? ' goal' : ' far'));
    p.setAttribute('aria-label', `${pl(id).n} ${mine(id) ? '自分の縄張り' : CH[S.reg[id]].n + 'の縄張り'}`);
  }
  for (const c of ['.sel', '.sel2']) $('map').querySelector(c).setAttribute('d', sel ? MAPS[S.map].nodes[sel].d : '');
  labels(); hud(); clock(); info();
}

// ---- 上の帯と、右（下）のらん
function hud() {
  const n = ownN(), a = ids().length;
  $('hFace').innerHTML = lion(CH.me); $('hName').textContent = S.name; $('hLv').textContent = 'Lv' + S.lv; $('hXp').style.width = S.xp / needXp(S.lv) * 100 + '%'; $('hXpT').textContent = `つぎまで ${needXp(S.lv) - S.xp}`;
  $('hGoal').textContent = `${S.map == 'af' ? 'アフリカ大陸' : PL.af[S.home].n} ${n}／${a}`; $('hBar').style.width = n / a * 100 + '%';
  $('packB').textContent = `群れ ${prideN()}頭`; $('campB').classList.toggle('dot', hasCamp() || careOK(S)); $('rivB').classList.toggle('dot', freeLeft() && missing().length > 0);
}
// 見こみ。敵とのレベル差で5段階
const chance = id => { const d = S.lv - lvOf(id) - (isHome(id) ? 1 : 0) + S.claims * .12; return d >= 4 ? ['余裕', 5] : d >= 2 ? ['有利', 4] : d >= -.5 ? ['互角', 3] : d >= -2 ? ['きびしい', 2] : ['無謀', 1] };
const od = id => { const [o, k] = chance(id); return `<em class="od od${k}">${o}</em>` };
function advice() {
  const tg = targets(), k = tg.find(i => isHome(i));
  if (!S.claims) return '白いふちの土地が、となりの縄張り。奥にいる親分を追いだせば、こっちのもの。';
  if (hasCamp()) return 'ちょっと昼寝しない？ 話したいことがあるの。';
  if (careOK(S) && S.claims < 4) return '昼寝のあいだに、からだを育てられるよ。力でも、たてがみでも。';
  if (S.ko > 1) return 'まともに受けないで、赤い印が出たら横へとびかかるの。';
  if (k && canEnter(k)) return `${pl(k).n}に、${CH[S.reg[k]].n}がいる。勝てば、残りの縄張りもまとめて手に入るよ。`;
  if (k) return `${CH[S.reg[k]].n}のところへ行くには、手下の縄張りをあと${needFor(S.reg[k])}か所。`;
  if (S.party.length < 2 && S.pals.length > 1) return '特技を使う仲間を2頭まで選べるよ。「群れ」から。ほかのみんなも、ついてくる。';
  return '近くの縄張りから、順番にいこう。困っている動物がいたら、助けてあげて。';
}
function info() {
  const e = $('info');
  if (!sel) {
    const l = targets().sort((a, b) => canEnter(b) - canEnter(a) || isHome(b) - isHome(a) || lvOf(a) - lvOf(b)).slice(0, innerWidth < 860 ? 6 : 8);
    e.innerHTML = `<div class="hd">${lion(CH.saba)}<div><p>${advice()}</p></div></div><div class="list">${l.map(t => `<button data-go="${t}"><i style="background:${colorOf(t)}"></i><b>${isHome(t) ? '♛' : ''}${pl(t).n}</b><span>Lv${lvOf(t)}</span>${canEnter(t) ? od(t) : '<em class="od">まだ</em>'}</button>`).join('')}</div>`;
    e.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { Snd.init(); Snd.tap(); choose(b.dataset.go, true) }); return;
  }
  const p = pl(sel), k = S.reg[sel], back = '<button class="text back" id="bk">もどる</button>';
  if (mine(sel)) {
    e.innerHTML = back + `<div class="hd"><div><h2>${p.n}</h2><span>あなたの縄張り・${BIO[p.b].n}</span></div></div><button class="main" id="cW">歩きまわる<small>${helpable(sel) ? '困っている動物がいるらしい' : '狩りをして、経験をつむ'}</small></button><p class="mt">${p.d}</p>`;
    $('cW').onclick = () => walk(sel);
  } else {
    const h = isHome(sel), can = canEnter(sel), c = h ? CH[k] : CH.b;
    e.innerHTML = back + `<div class="hd">${lion(c)}<div><h2>${p.n}</h2><span>${h ? CH[k].n + 'の本拠地' : CH[k].n + 'の手下'}・${BIO[p.b].n}</span></div></div>
      <div class="nums"><div>相手<b>Lv${lvOf(sel)}</b></div><div>あなた<b>Lv${S.lv}</b></div><div>見こみ<b>${near(sel) ? chance(sel)[0] : '遠い'}</b></div></div>
      <button class="main" id="cA" ${can ? '' : 'disabled'}>${!near(sel) ? 'となりまで広げると行ける' : !can ? `手下の縄張りを、あと${needFor(k)}か所` : h ? '王にいどむ' : '縄張り争いをしかける'}<small>いまは${SLOTS[S.slot].n}。${SLOTS[S.slot].d}</small></button><p class="mt">${p.d}</p>`;
    $('cA').onclick = () => attack(sel);
  }
  $('bk').onclick = () => { if (lock) return; sel = null; Snd.tap(); paint() };
}
function choose(id, center) {
  if (lock) return; sel = id;
  if (center && view.w < MAPS[S.map].w * .9) { const n = MAPS[S.map].nodes[id]; view.x = n.x - view.w / 2; view.y = n.y - view.h / 2; setV() }
  paint(); $('info').scrollTop = 0;
}

// ---- 野原へ出る。頼みごとのお礼と、光る落とし物もここ
const giveCharm = () => { const c = nextCharm(); if (c) { S.bag.push(c); if (!S.eq) S.eq = c } return c };
const hooks = (id, more) => ({
  name: pl(id).n, ...more,
  shine() { const c = Math.random() < .34 && giveCharm(); if (c) return { t: 'お守り！', say: `${CHARMS[c].n}を拾った`, up: 0 }; const n = 4 + lvOf(id) * 3; return { t: `経験 ＋${n}`, up: gainXp(n) } },
  async quest(q) {
    S.helped[S.map + id] = 1; S.quests = (S.quests || 0) + 1; raise(S, 'bond', 2); const c = S.quests % 2 && giveCharm(), hp = c ? 0 : 12, at = c ? 0 : 1; S.add.hp = (S.add.hp || 0) + hp; S.add.atk = (S.add.atk || 0) + at; Snd.win();
    await talk([[q.who, q.n, q.ok], ['saba', , c ? `お礼に「${CHARMS[c].n}」をもらったね。${CHARMS[c].d}。付けかえは「群れ」で。` : `お礼に木の実をもらったね。体力 ＋${hp}、力 ＋${at}。`]]); save();
  }
});
async function growth() {
  while (pendingLearn() > 0) {
    const o = offer(); if (!o.length) { S.learn++; continue } Snd.win();
    const i = await ask(lion(CH.me) + `<h2>特技をおぼえる</h2><p>レベル${S.lv}。どれを身につける？</p>`, o.map(x => [x.n + (S.tr[x.id] ? `（${S.tr[x.id] + 1}回目）` : ''), x.d])); learnTrait(o[i].id); save();
  }
}
async function walk(id) {
  if (lock) return; lock = true; Snd.init(); const r = await playField(fieldOpt(id, 'walk'), hooks(id)); S.time += r.sec; Snd.scene('map');
  if (r.res == 'lose') { toast([['bad', `${pl(id).n}でハイエナに笑われた。`]]) } else if (Math.random() < .5) await visit(); pass(); await growth(); await ADBREAK(); lock = false; save(); paint();
}
async function attack(id) {
  if (lock || !canEnter(id)) return; lock = true; Snd.init(); const king = isHome(id), k = S.reg[id], p = pl(id);
  if (king) { Snd.scene('boss'); const i = await talk([...CH[k].say.map(t => [k, , t]), ['me', , '（なんて言おう）']], [['ここは、もらう', 'はじめから のど満タン'], ['昼寝の場所をゆずってほしい', 'はじめの体力 ＋15%']]); S.mood = i } else S.mood = -1;
  const opt = fieldOpt(id, king ? 'king' : 'land'); opt.hard *= Math.max(.6, 1 - .1 * S.ko); opt.mood = S.mood;
  const r = await playField(opt, hooks(id, { first: !S.claims, tip: S.claims == 1 ? 'ほえるは長押し。黄色の輪で放すと、いちばん強い' : S.claims == 3 ? 'シマウマやヌーをつかまえると、肉で体力がもどる' : '' })); S.time += r.sec;
  pass(); if (r.res == 'win') {
    S.ko = 0; raise(S, 'mane', king ? 3 : 1); const w = claim(id); if (w.king) raise(S, 'bond', 3); syncPride(); gainXp(5 + 2 * lvOf(id)); Snd.scene('map'); save(); paint();
    if (w.king) {
      const c = CH[w.king]; await talk([[w.king, , c.out, 'lose'], [w.king, , `${c.join}……ということで、ついていく。`]], [['よろしく', , 'main']]);
      await ask(lion(c) + `<h2>${c.n}が仲間になった</h2><p>${c.join}</p>${w.extra.length ? `<p class="fact">${w.extra.map(i => pl(i).n).join('、')}も、あなたの縄張りになった。</p>` : ''}${S.party.includes(w.king) ? '' : '<p>連れて歩く2頭は「群れ」で選べる。</p>'}${unified() ? '' : seasonLine()}`);
      if (S.map == 'af') { const n = Object.values(S.king).filter(x => x.beat).length; if (RUMOR[n - 1]) await talk(RUMOR[n - 1].map(x => S.gen && x[0] == 'me' ? ['old', ...x.slice(1)] : x)) }
    } else await ask(`<h2>${p.n}を縄張りにした</h2><p class="fact">${p.d}</p>${seasonLine()}`);
    await growth(); if (!unified()) await prideEvent();
  } else { S.ko++; S.lost = (S.lost || 0) + 1; if (r.res == 'lose') { raise(S, 'mane', -3); raise(S, 'bond', -1); syncPride() } Snd.scene('map'); if (r.res == 'lose') await talk([['saba', , S.ko == 1 ? 'おかえり。生きて帰ったなら、負けじゃないよ。経験は残ってるしね。' : '相手も疲れてるみたい。次は、さっきより弱ってるはず。']], [['もう一度考える', , 'main']]); else toast([['bad', 'しっぽを巻いて帰った。']]) }
  sel = null; await growth(); save(); paint(); if (!unified()) await ADBREAK(); lock = false; if (unified()) finish();
}

// ---- 昼寝（会話）
const hasCamp = () => S.campAt < CAMPS.length && S.claims >= S.campAt * 2 + 1;
async function camp() {
  if (lock) return; lock = true; Snd.init(); Snd.scene('camp');
  if (!hasCamp()) await rest();
  else {
    const c = CAMPS[S.campAt++], i = await talk(c.t.map(t => [c.w, , t]), c.c.map(x => [x[0], x[1]])), [, , g, say] = c.c[i]; for (const k of ['hp', 'atk']) if (g[k]) S.add[k] = (S.add[k] || 0) + g[k]; if (g.xp) gainXp(needXp(S.lv) * g.xp);
    Snd.win(); raise(S, 'bond', 3); await talk([[c.w, , say]], [['目をとじる', , 'main']]); pass(); await growth();
  }
  Snd.scene('map'); lock = false; save(); paint();
}

// ---- 群れ（強さ・お守り・連れて歩く仲間）
async function pack() {
  if (lock) return; lock = true; Snd.init();
  for (let go = 1; go;) {
    go = 0; const s = heroStat(S), tr = TRAITS.filter(t => S.tr[t.id]);
    const i = await ask(`<h2>${esc(S.name)}の群れ</h2><p>${S.gen + 1}代目のボスと、${prideN() - 1}頭${S.preg ? `。${esc(S.preg.mom)}のおなかに、子どもがいる` : ''}。</p><div class="nums"><div>レベル<b>${S.lv}</b></div><div>体力<b>${s.mx}</b></div><div>力<b>${Math.round(s.atk)}</b></div></div>
      ${cubs().length ? `<h3>子ども（あと${Math.max(1, GROW - S.claims + cubs()[0].born)}か所で大きくなる）</h3><div class="cubs">${cubs().map(m => face(m)).join('')}</div>` : ''}<h3>特技を使う仲間（2頭まで）</h3><p class="mt">選ばなかった仲間と子どもも、みんな野原についてくる。</p><div class="pals">${S.pals.map(p => `<button data-p="${p}" aria-pressed="${S.party.includes(p)}" class="${S.party.includes(p) ? 'on' : ''}">${lion(CH[p])}<span><b>${CH[p].n}</b>${CH[p].join}</span></button>`).join('')}</div>
      <h3>お守り（1つだけ）</h3><div class="pals">${S.bag.length + riverGear().length ? [...S.bag, ...riverGear()].map(b => `<button data-c="${b}" aria-pressed="${S.eq == b}" class="${S.eq == b ? 'on' : ''}"><span><b>${CHARMS[b].n}</b>${CHARMS[b].d}</span></button>`).join('') : '<p>まだない。困っている動物を助けるか、光る落とし物をさがそう。</p>'}</div>
      <h3>特技</h3><p>${tr.length ? tr.map(t => t.n + (S.tr[t.id] > 1 ? '×' + S.tr[t.id] : '')).join('、') : 'まだない。レベルが2つ上がるごとに1つおぼえる。'}</p>`, [['とじる']], 'wide', d => {
      const re = () => { Snd.tap(); go = 1; const y = d.scrollTop; d.querySelector('.ch button').click(); setTimeout(() => d.scrollTop = y, 0) };
      d.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = b.dataset.p; if (S.party.includes(p)) S.party = S.party.filter(x => x != p); else { S.party.push(p); if (S.party.length > 2) S.party.shift() } re() });
      d.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.eq = S.eq == b.dataset.c ? null : b.dataset.c; re() });
    });
  }
  lock = false; save(); paint();
}

// ---- 物語
const RUMOR = [
  [['saba', , 'ねえ、気づいた？ みんな負けたあと、同じことを言うの。「あいつの声に似てる」って。'], ['me', , '……あいつって、だれだ。']],
  [['saba', , '昔、この大陸を声だけでひとつにしかけたオスがいたんだって。'], ['saba', , 'でも途中で、家に帰ったらしいよ。子どもが生まれるからって。']],
  [['me', , '父さんは、おれに一度もほめ言葉をくれなかった。'], ['saba', , '「声がでかい」って言ってたよ。あれ、ほめてたんじゃない？']],
  [['saba', , '国から知らせ。知らないオスが、あなたの昼寝場所に座ってるって。'], ['saba', , '動かないんだって。だれかを待ってるみたいに。']]
];
async function intro() {
  lock = true; Snd.scene('map');
  await talk([['kF', , 'おまえも、もう3歳だ。出ていけ。'], ['me', , '朝ごはんは？'], ['kF', , '自分の縄張りで食え。'], ['saba', , 'というわけで、追い出されたね。私もひまだから、ついていくよ。'], ['saba', , 'まずは国じゅうの縄張りをひとつにして、昼寝場所を確保しよう。大陸は、そのあとで。']], [['ついてこい', '声がうらがえった', 'main']]);
  lock = false; save(); paint();
}
async function finish() {
  lock = true; Snd.big(); Snd.roar(1, 1.3);
  if (S.map != 'af') {
    const n = PL.af[S.home].n;
    await ask(lion(CH.me, 'roar') + `<h2>${n}を統一した</h2><p>国じゅうの縄張りがひとつになった。<br>夜、国境の向こうから声が聞こえる。ひとつではない。</p>`, [['声のするほうへ']]);
    await talk([['saba', , '次は、アフリカ大陸。54か国と、1つの地域。'], ['saba', , '5頭の王がいるよ。勝てば、その王の縄張りがまとめて手に入る。仲間にもなってくれるかもね。'], ['me', , '昼寝場所、もう足りてないか。']], [['大陸へ出る', , 'main']]);
    toContinent(); sel = null; lock = false; save(); drawMap(); return;
  }
  await talk([['saba', , `${PL.af[S.home].n}に帰ってきたよ。昼寝場所に、だれか座ってる。`], ...(S.gen ? ['……見ない顔だ。声だけは、聞きおぼえがある。', `追い出したのは息子だけだ。${S.gen > 1 ? 'ひ孫' : '孫'}まで来いとは、言っていない。`, '言わせてみろ。'] : CH.kF.say).map(t => ['kF', , t])], [['ほえる', , 'main']]);
  for (; ;) {
    const o = fieldOpt(S.home, 'final'); o.hard *= Math.max(.6, 1 - .1 * S.ko); const r = await playField(o, hooks(S.home)); S.time += r.sec; if (r.res == 'win') break;
    S.ko++; S.lost = (S.lost || 0) + 1; save(); await talk([['kF', , '声が小さい。もう一度だ。']], [['もう一度', , 'main']]); await growth();
  }
  S.ko = 0; Snd.scene('camp'); await talk([['kF', , S.gen ? '……いい声だ。みんなで、飯にするか。' : CH.kF.out], ['me', , '……朝ごはんは？'], ['kF', , S.gen ? '……うちの家系は、そればっかりだな。' : `冷めた。${Math.max(3, Math.round(S.claims / 2))}年前に。`]], [['食べる', , 'main']]);
  const m = Math.round(S.time / 60), l = S.lost || 0, rk = l == 0 ? ['太陽にとどく声', '一度も負けなかった。昼寝も、だれにもじゃまされない。'] : l <= 4 ? ['ちゃんとした百獣の王', '王と名乗って、笑われない。'] : l <= 12 ? ['転んでも王', '負けた数だけ、起き上がった。'] : ['あきらめない大王', '大陸でいちばん負けて、いちばん最後に立っていた。'];
  $('scr').innerHTML = `<div class="title">${scene('sv')}<div class="hero">${lion(CH.me, 'roar')}</div><h1 class="s">アフリカ統一</h1><p>${esc(S.name)}は、大陸じゅうに聞こえる声でほえた。<br>そして、20時間寝た。</p><div class="go"><button class="main" id="res">成績を見る</button></div></div>`;
  $('res').onclick = async () => {
    await ask(`<h2>${rk[0]}</h2><p>${rk[1]}</p><div class="st"><div>レベル<b>${S.lv}</b></div><div>風格<b>${rankOf(dignity(S))}</b></div><div>旅した年月<b>${Math.round(S.claims / 2)}年</b></div><div>野原にいた時間<b>${m}分</b></div><div>追い返された<b>${l}回</b></div><div>助けた動物<b>${S.quests || 0}頭</b></div><div>群れ<b>${prideN()}頭</b></div><div>ボス<b>${S.gen + 1}代目</b></div><div>生まれた子<b>${S.born}頭</b></div><div>追い払った密猟団<b>${S.poach || 0}組</b></div><div>守りぬいた縄張り<b>${S.defs || 0}回</b></div><div>ニャー<b>${S.nya}回</b></div></div><p class="fact">本物のライオンの縄張りは小さくなり続けていて、昔の1割もないとされる。野生の数は2万頭あまりと見積もられている。</p>`, [['表紙へもどる']]);
    await ADBREAK(); wipe(); title();
  };
  lock = false;
}

// ---- 表紙・国えらび・メニュー
function title() {
  $('game').hidden = true; Snd.scene('map'); const d = load();
  $('scr').innerHTML = `<div class="title">${scene('sv')}<div class="hero">${lion({ ...CH.me, mn: 1 }, 'roar')}</div><h1>ほえろ！<br>ガオスケ</h1><p>〜アフリカ統一〜<br>追い出された1頭が、国へ、大陸へ。</p><div class="go">${d ? `<button class="main" id="cont">つづきから（Lv${d.lv}）</button><button class="sub" id="new">はじめから</button>` : '<button class="main" id="new">はじめる</button>'}<a href="privacy.html" target="_blank" rel="noopener">プライバシーと広告について</a></div></div>`;
  if (d) $('cont').onclick = () => { Snd.init(); Snd.roar(); setS(d); syncPride(); play() };
  $('new').onclick = async () => {
    Snd.init(); Snd.roar();
    if (d && await ask('<h2>はじめから遊ぶ？</h2><p>国をえらぶと、いまの続きは消える。</p>', [['続きを残してもどる'], ['新しくはじめる']]) == 0) return;
    homes();
  };
}
function homes() {
  const mini = (id, h) => { const M = MAPS[id]; return `<svg viewBox="0 0 ${M.w} ${M.h}" aria-hidden="true">${Object.entries(M.nodes).map(([k, n]) => `<path d="${n.d}" fill="${k == h.start ? '#f27a1a' : BC[PL[id][k].b]}" stroke="#3b2a1c" stroke-width="7"/>`).join('')}</svg>` };
  $('scr').innerHTML = `<div class="pick"><h1>どの国から始める？</h1><label>ライオンの名前<input id="nm" maxlength="8" value="${ME0.n}" autocomplete="off"></label><div class="homes">${Object.entries(HOMES).map(([id, h]) => `<button data-h="${id}">${mini(id, h)}<span><b>${PL.af[id].n}</b><em>${h.lv}</em>・縄張り${Object.keys(MAPS[id].nodes).length}か所<br>${h.say}。<br>${h.perk}。</span></button>`).join('')}</div></div>`;
  $('scr').scrollTop = 0;
  $('scr').querySelectorAll('[data-h]').forEach(b => b.onclick = () => { Snd.init(); Snd.tap(); newGame(b.dataset.h, $('nm').value.trim()); syncPride(); save(); play(); intro() });
}
function play() { $('scr').innerHTML = ''; $('game').hidden = false; sel = null; lock = false; drawMap(); if (unified()) finish() }
$('menuB').onclick = async () => {
  if (lock) return; lock = true; Snd.init();
  const M = [['あそびにもどる', , 'main'], ['縄張り手帳'], ['あそびかた'], [`音：${Snd.on ? 'あり' : 'なし'}`]];
  if (INAPP()) M.push(['広告を消す']);
  M.push(['表紙へもどる（自動で保存ずみ）']);
  const i = await ask('<h2>メニュー</h2>', M), a = M[i][0];
  if (a == '縄張り手帳') {
    const l = Object.entries(PL[S.map]), got = k => S.seen[S.map + k];
    await ask(`<h2>縄張り手帳</h2><p>${l.filter(([k]) => got(k)).length}／${l.length}か所</p><div class="book" tabindex="0">${l.map(([k, p]) => got(k) ? `<div><b>${p.n}</b>${p.d}</div>` : `<div class="no"><b>${p.n}</b>まだ行っていない。</div>`).join('')}</div>`, [['とじる']], 'wide');
  }
  if (a == 'あそびかた') await ask(`<h2>あそびかた</h2><div class="fact"><p><b>縄張り争い。</b>野原の奥にいる親分を追いだすと、その土地が手に入る。</p><p><b>ひっかく。</b>3回目が強い。当てるほど「のど」がたまる。</p><p><b>とびかかる。</b>とんでいるあいだは当たらない。赤い印が出たら、横へ。</p><p><b>ほえる。</b>長押しでため、黄色の輪で放すと一番強い。まわりの相手がすくむ。のばしすぎると「ニャー」。</p><p><b>歩きまわる。</b>自分の縄張りでは、狩り、落とし物さがし、動物の頼みごとができる。</p><p><b>時間。</b>行動すると、朝・昼・夕方・夜と進む。縄張りを1つ取ると、半年たつ。負けても年はとらない。</p><p><b>からだづくり。</b>昼寝のとき、半年に1回、力・体・足・声・たてがみ・きずなのどれかを育てられる。「ボス」で見られる。</p><p><b>昼寝。</b>サバ子と話すと、強くなることがある。</p><p><b>ほかの相手。</b>ヒョウ、チーター、ワニ、バッファローもいる。密猟者の赤い線は銃のねらい。木や岩のかげに入るか、ほえれば逃げだす。わなは、とびこえられる。</p><p><b>群れ。</b>縄張りがふえると、仲間が加わったり、つがいになって子どもが生まれたりする。子どもが育てば、ボスの座をゆずれる。</p><p><b>守り。</b>よその王の手下が、巣をめがけて攻めてくることがある。3組目の親分を追い払えば勝ち。巣が荒らされると、その縄張りを取られる。</p><p><b>川。</b>1日1回、無料で何かが流れてくる。お守りか、見た目のかざり。なくても最後まで遊べる。</p><p><b>王♛。</b>手下の縄張りをいくつか取ると、いどめる。勝つと仲間になる。</p><p>負けても、経験は残る。負けが続くと相手が少し弱くなる。</p><p>パソコン：矢印キーで動く、Z ひっかく、X とびかかる、C ほえる。</p></div>`, [['とじる']]);
  if (a.startsWith('音：')) { Snd.set(!Snd.on); try { localStorage.setItem('lion_mute', Snd.on ? '' : '1') } catch (e) { } }
  if (a == '広告を消す') ADSHOP();
  lock = false; if (a.startsWith('表紙へもどる')) { save(); title() }
};
$('packB').onclick = pack; $('bossB2').onclick = $('when').onclick = boss; $('campB').onclick = camp; $('rivB').onclick = river; $('zIn').onclick = () => zoom(.7); $('zOut').onclick = () => zoom(1.43); $('zAll').onclick = () => whole();

// ---- 地図の指の操作（1本で動かす、2本で拡大、動かさずはなすと選ぶ）
{
  const m = $('map'), ps = new Map(); let moved = 0, hit = null, dist = 0;
  const toV = (x, y) => { const p = new DOMPoint(x, y).matrixTransform(m.getScreenCTM().inverse()); return [p.x, p.y] };
  m.addEventListener('pointerdown', e => {
    if (lock) return; Snd.init(); ps.set(e.pointerId, [e.clientX, e.clientY]);
    if (ps.size == 1) { moved = 0; hit = e.target.dataset.id } else moved = 99;
    dist = 0; try { m.setPointerCapture(e.pointerId) } catch (_) { }
  });
  m.addEventListener('pointermove', e => {
    const o = ps.get(e.pointerId); if (!o) return;
    const dx = e.clientX - o[0], dy = e.clientY - o[1]; ps.set(e.pointerId, [e.clientX, e.clientY]);
    if (ps.size == 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved > 7) { const s = px(); view.x -= dx / s; view.y -= dy / s; setV() } }
    else { const [a, b] = [...ps.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (dist) zoom(dist / d, ...toV((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)); dist = d }
  });
  const end = e => {
    if (!ps.delete(e.pointerId)) return; dist = 0;
    if (e.type == 'pointerup' && moved <= 7 && !ps.size) { Snd.tap(); if (hit) choose(hit); else { sel = null; paint() } }
  };
  m.addEventListener('pointerup', end); m.addEventListener('pointercancel', end);
  m.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : .87, ...toV(e.clientX, e.clientY)) }, { passive: false });
  m.addEventListener('keydown', e => { if ((e.key == 'Enter' || e.key == ' ') && e.target.dataset.id) { e.preventDefault(); choose(e.target.dataset.id) } });
}
addEventListener('resize', () => { if (S && !$('game').hidden) { labels(); info() } });
try { if (localStorage.getItem('lion_mute')) Snd.on = false } catch (e) { }
// Android の戻るボタン。何かしているあいだは下げない。土地を選んでいたら、選びを外す
window.appBack = () => { if (lock) return true; if (sel) { sel = null; paint(); return true } return false };
wear(); title();
