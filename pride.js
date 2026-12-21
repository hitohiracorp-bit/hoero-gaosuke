// 群れの家族：加入・つがい・子育て・代替わり。前半は決まり、後半（pe〜）は会話
// 時間は「取った縄張りの数」で数える。S.mem = [{id,n,s:'f'|'m',fur,mane,mane2,sp,sk,join,ma,pa,g,born,kind}]
const ME0 = { ...CH.me }, KF0 = { ...CH.kF };
const KINDS = { pow: ['力持ち', '力 ＋4', { atk: 4 }], big: ['がんじょう', '体力 ＋30', { hp: 30 }], fast: ['すばしこい', '足の速さ ＋8%', { spd: .08 }], loud: ['声が大きい', 'ほえる力 ＋20%', { voice: .2 }] };
const NAMES = { f: ['ハナ', 'ミミ', 'ソラ', 'ナツ', 'リリ', 'マメ', 'ユキ', 'アン'], m: ['ゴン', 'テツ', 'クロ', 'ダイ', 'ヒデ', 'ロク', 'ブン', 'ケン'], kf: ['モモ', 'スズ', 'ユズ', 'コハル', 'チャコ', 'ワカ', 'ノン', 'アズキ'], km: ['コテツ', 'ハル', 'ゲン', 'タロ', 'マル', 'リク', 'ガク', 'ポン'] };
const LOOK = { f: ['#e9b565', '#dfa85c', '#f0c98a', '#d39a58'], m: [['#d99a4a', '#7a3d1c', '#4a2210'], ['#c98f50', '#3f2a20', '#22140e'], ['#e6b768', '#a9763a', '#6e4a20']] };
const blend = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join('');
const GROW = 4, BIRTH = 2, MAXMEM = 18, MAXGEN = 2;

const grown = m => !m.ma || S.claims - m.born >= GROW;
const adults = () => S.mem.filter(m => grown(m) && !m.baby), cubs = () => S.mem.filter(m => m.baby);
const prideN = () => 1 + S.pals.length + S.mem.filter(m => m.baby).length;
// 名前・見た目を登場人物表（CH）へ反映。保存を読んだときと、家族が変わったときに呼ぶ
function syncPride() {
  if (!S.mem) Object.assign(S, { mem: [], gen: 0, look: null, old: null, mid: 0, preg: null, tJoin: -2, tMate: 0, tRival: 0, tHeir: -9, born: 0 }); lifeInit(S);
  CH.me = { ...ME0, ...(S.look || {}), n: S.name }; lifeLook(); wear(); if (S.old) CH.old = { ...ME0, ...S.old, sk: 'stun', join: '先代のボス。ひと吠えで、まわりを止める。' };
  for (const m of S.mem) CH[m.id] = { n: m.n, fur: m.fur, mane: m.baby ? null : m.mane, mane2: m.mane2, sp: m.sp, c: '#e8d39a', sk: m.sk, join: m.join, small: m.baby };
  CH.kF = { ...KF0, n: ['父', '祖父', 'ひいじいさん'][S.gen] + '・ガオゾウ' };
}
function newName(k) { const used = new Set([S.name, ...S.mem.map(m => m.n), S.old && S.old.n, ...(S.gone || [])]), l = NAMES[k].filter(n => !used.has(n)); return l.length ? pick(l) : pick(NAMES[k]) + '2世' }
const SK = { heal: '傷をなめて治してくれる。', smash: '大きくひっかく。', stun: 'ひと吠えで、まわりを止める。', guard: '前に立って、しばらく守ってくれる。' };
function addMem(o) { const m = { id: 'm' + ++S.mid, born: S.claims, g: S.gen, ...o }; S.mem.push(m); if (!m.baby) S.pals.push(m.id); syncPride(); return m }
function dropMem(id) { const m = S.mem.find(x => x.id == id); S.mem = S.mem.filter(x => x.id != id); S.pals = S.pals.filter(x => x != id); S.party = S.party.filter(x => x != id); if (m) (S.gone = S.gone || []).push(m.n); return m }
const mySex = () => CH.me.mane ? 'm' : 'f';
// よそから加わる1頭。ボスがオスならメス、メスならオス（つがいになれる相手）
function makeJoin() { const s = mySex() == 'm' ? 'f' : 'm', l = s == 'f' ? [pick(LOOK.f), null, null] : pick(LOOK.m), sk = pick(['heal', 'smash', 'guard']); return { n: newName(s), s, fur: l[0], mane: l[1], mane2: l[2], sp: 14, sk, join: SK[sk] } }
// つがいの相手。同じ代でよそから来た者だけ（親子・兄弟は選ばれない）
const mates = () => [...(S.gen == 0 ? [{ id: 'saba', n: CH.saba.n, fur: CH.saba.fur }] : []), ...S.mem.filter(m => !m.ma && m.g == S.gen && m.s != mySex())];
function giveBirth() {
  const p = S.preg; S.preg = null; const dad = p.mane, n = 2 + (Math.random() < .5) + (Math.random() < .15), out = []; let boy = 0;
  for (let i = 0; i < n; i++) { const s = i ? (i == 1 ? (boy ? 'f' : 'm') : pick(['f', 'm'])) : pick(['f', 'm']); boy = boy || s == 'm'; const t = Math.random(), kind = pick(Object.keys(KINDS)), sk = pick(['smash', 'guard', 'stun', 'heal']); out.push(addMem({ baby: 1, n: newName('k' + s), s, ma: p.ma, fur: blend(CH.me.fur, p.fur, t), mane: s == 'm' ? blend(dad[0], pick(['#5a3018', '#c98a3a', '#2c1c16']), .2 + Math.random() * .4) : null, mane2: s == 'm' ? blend(dad[1], '#2a160e', .3) : null, sp: 13, kind, sk, join: SK[sk] })) }
  S.born += n; S.add.hp = (S.add.hp || 0) + 8; return out;
}
function growUp() { const l = cubs().filter(grown); for (const m of l) { m.baby = 0; S.pals.push(m.id) } syncPride(); return l }
const heirs = () => S.gen < MAXGEN ? adults().filter(m => m.ma && m.g == S.gen) : [];
// 代替わり。レベルと特技は受けつぎ、性格のぶん強くなる。先代は仲間に残る
function succeed(id) {
  const prev = { n: S.name, fur: CH.me.fur, mane: CH.me.mane, mane2: CH.me.mane2, sp: CH.me.sp, mn: CH.me.mn }, m = S.mem.find(x => x.id == id), k = KINDS[m.kind]; dropMem(id);
  S.old = prev; S.name = m.n; S.look = { fur: m.fur, mane: m.mane, mane2: m.mane2, sp: 14 }; S.gen++; S.bossAt = m.born; S.mane = Math.min(60, 12 + (S.claims - m.born) * 5); raise(S, 'bond', -8); S.was = null; S.tHeir = S.tMate = S.tRival = S.claims; S.tJoin = S.claims - 2; S.preg = null;
  for (const x in k[2]) S.add[x] = (S.add[x] || 0) + k[2][x]; if (!S.pals.includes('old')) S.pals.splice(1, 0, 'old'); syncPride(); return k;
}
// 次に起きること。1回の縄張り争いのあとに1つまで
function nextPride() {
  const c = S.claims; if (S.preg && c >= S.preg.due) return 'birth'; if (cubs().some(grown)) return 'grow';
  if (heirs().length && c - S.tHeir >= 5) return 'heir'; if (c >= 7 && c - S.tRival >= (S.mane >= 60 ? 9 : 7) && adults().length) return 'rival';
  if (c >= 5 && c - (S.tPoach || -2) >= 7) return 'poach';
  if (c >= 4 && c - (S.tDef ?? 1) >= 6 && raidFrom()) return 'raid';
  if (!S.preg && c >= 3 && c - S.tMate >= (S.gen ? 2 : 3) && S.mem.length < MAXMEM - 3 && cubs().length < 3 && heirs().length < 3 && mates().length) return 'mate';
  if (c >= 2 && c - S.tJoin >= (S.mane >= 60 ? 4 : 5) && S.mem.length < MAXMEM) return 'join'; return null;
}

// よその王の手下が攻めてくる縄張り。まだ負かしていない王の土地ととなり合う、自分の縄張り（はじめの土地はのぞく）
function raidFrom() { const l = []; for (const id of ids().filter(mine)) { if (id == S.home || id == HOMES[S.home].start) continue; for (const a of adj(id)) { const k = S.reg[a]; if (!mine(a) && S.king[k] && !S.king[k].beat) l.push([k, id]) } } return l.length ? pick(l) : null }
// 縄張りを明けわたす。攻めてきた王の土地になり、取りかえすこともできる
function giveUp(id, k) { S.own[id] = 0; const o = S.reg[id]; if (S.king[o] && !S.king[o].beat && S.cl[o] > 0) S.cl[o]--; S.reg[id] = k }

// ---- ここから会話
const JOINS = {
  f: [['ねえ。この縄張り、日かげがいいね。……住んでもいい？', '狩りはできる。早起きはできない。'], ['前の群れは、オスのいびきがひどくて。', 'あなたのも聞いた。……まだ、ましなほう。'], ['さっきの吠え声、聞いたよ。', '途中でうらがえってた。でも、最後まで吠えたから。'], ['迷子じゃないよ。住む場所を選んでるの。', 'ここ、水も近いし。あなたも、悪くないし。']],
  m: [['放浪中です。たてがみには、自信があります。', '狩りには、ありません。'], ['強いボスがいると聞いて来ました。', '守ってもらえますか。……逆でしたか。']]
};
const face = (m, st) => `<span class="fm">${lion(CH[m.id], st)}${esc(m.n)}<small>${m.s == 'f' ? 'メス' : 'オス'}</small></span>`;
const PE = {
  async join() {
    S.tJoin = S.claims; const o = makeJoin(), f = o.s == 'f'; CH.cand = { ...o, n: f ? '放浪のメス' : '放浪のオス' }; Snd.scene('camp');
    const i = await talk([...pick(JOINS[o.s]).map(t => ['cand', , t]), ['saba', , '群れに入りたいって。どうする？']], [['ようこそ', '仲間がふえる', 'main'], ['ことわる', '肉を分けて見送る。体力 ＋8']]);
    if (i) { S.add.hp = (S.add.hp || 0) + 8; return talk([['cand', , 'そう。じゃあ、肉だけもらっていく。……いい群れだね。']]) }
    const m = addMem(o); raise(S, 'bond', 3); Snd.win(); await ask(lion(CH[m.id]) + `<h2>${m.n}が群れに入った</h2><p>${m.join}</p><p class="fact">群れは${prideN()}頭。おとながふえるほど、ボスの体力が少し上がる。<br>本物の群れのメスは、だいたい親子や姉妹。よそ者が入れるのは、めずらしい。</p>`);
  },
  async mate() {
    const l = mates(), m = l[Math.floor(Math.random() * l.length)]; S.tMate = S.claims; Snd.scene('camp');
    const i = await talk([[m.id, , pick(['ねえ。しばらく、ふたりで出かけない？', '今日は、狩りに行かない。……となり、あいてる？'])], [m.id, , pick(['みんなには「見回り」って言っておいた。', '群れのことは、だれかがやってくれるよ。'])]], [['ふたりで出かける', , 'main'], ['いまは縄張りが大事', '力 ＋1']]);
    if (i) { S.add.atk = (S.add.atk || 0) + 1; return talk([[m.id, , '……そう。じゃあ、ひとりで見回ってくる。']]) }
    const k = S.gen + m.id, again = (S.pairs = S.pairs || []).includes(k); S.pairs.push(k); const dad = mySex() == 'm' ? CH.me : CH[m.id]; S.preg = { due: S.claims + BIRTH, ma: mySex() == 'm' ? m.id : 'me', mom: mySex() == 'm' ? m.n : S.name, fur: CH[m.id].fur, mane: [dad.mane0 || dad.mane, dad.mane20 || dad.mane2] }; raise(S, 'bond', 4); Snd.win();
    await ask(`<div class="duo">${lion(CH.me)}${lion(CH[m.id])}</div><h2>${esc(S.name)}と${m.n}は、${again ? 'またふたりで出かけた' : 'つがいになった'}</h2><p>4日ほど、ふたりは群れに帰ってこなかった。帰ってきたとき、どちらも腹をすかせていた。</p><p class="fact">本物のつがいも数日のあいだ離れず、狩りもほとんどしない。子は、おなかの中で110日ほど育つ。</p>`);
  },
  async birth() {
    const mom = S.preg.mom, l = giveBirth(); raise(S, 'bond', 5); Snd.big(); Snd.scene('camp');
    await ask(`<div class="cubs">${l.map(m => face(m, 'nya')).join('')}</div><h2>子どもが${l.length}頭生まれた</h2><p>${esc(mom)}が、しげみの奥から連れてきた。全員、ボスのしっぽをかんでいる。<br>守るものがふえて、体力 ＋8。</p><p class="fact">母ライオンは、生まれた子を6週間ほど隠して育てる。子どもは、縄張りを${GROW}か所ふやすころに大きくなる。</p>`);
  },
  async grow() {
    const l = growUp(), sons = l.filter(m => m.s == 'm'); Snd.win();
    await ask(`<div class="cubs">${l.map(m => face(m)).join('')}</div><h2>子どもたちが大きくなった</h2><p>連れて歩ける仲間になった。「群れ」で選べる。</p><p class="fact">${l.map(m => `${m.n}：${KINDS[m.kind][0]}。${SK[m.sk]}`).join('<br>')}</p>`);
    if (sons.length) {
      const n = sons.map(m => m.n).join('と'), i = await talk([['saba', , `${n}、もうすぐ3歳だよ。オスは、外へ出すころ。`], ['me', , '（おれが追い出されたのも、3歳だった）'.replace('おれ', S.gen ? '先代' : 'おれ')]], [['うちに残れ', '仲間として残る', 'main'], ['旅に出す', '力 ＋2。いつか、どこかの王になる']]);
      if (i) { for (const m of sons) { dropMem(m.id); CH[m.id] = { ...CH[m.id] } } S.add.atk = (S.add.atk || 0) + 2; await talk([[sons[0].id, , '朝ごはんは？'], ['me', , '……食べてから行け。']]) } else await talk([[sons[0].id, , 'いいの？　……朝ごはんも？']]);
    }
  },
  async heir() {
    const l = heirs(); S.tHeir = S.claims; Snd.scene('camp');
    const i = await talk([['saba', , `ねえ、${S.name}。たてがみに、白いのが混ざってきたよ。`.replace('たてがみ', mySex() == 'm' ? 'たてがみ' : '耳')], ['saba', , 'そろそろ、次のボスを考えるころかもね。']], [['代をゆずる', '子どもが新しい主人公になる', 'main'], ['まだ早い', 'このまま続ける。体力 ＋12']]);
    if (i) { S.add.hp = (S.add.hp || 0) + 12; return talk([['saba', , 'はいはい。じゃあ、もうひと働きね。']]) }
    await PE.crown(l, 0);
  },
  // だれに継がせるか。lost=1 は、のっとりに負けたあと
  async crown(l, lost) {
    const i = await ask(`<h2>だれが次のボスになる？</h2><p>レベルと特技は、そのまま受けつぐ。</p>`, l.map(m => [`${lion(CH[m.id])}${m.n}（${m.s == 'f' ? 'メス' : 'オス'}）`, `${KINDS[m.kind][0]}。${KINDS[m.kind][1]}`, 'sub heir'])), o = S.name, k = succeed(l[i].id); Snd.big(); Snd.roar(1.1, 1.3); save();
    await talk(lost ? [['old', , '負けた。……のどが、もう続かん。'], ['me', , 'あとは、こっちで吠える。'], ['old', , '……声だけは、大きくなったな。']] : [['old', , 'きょうから、おまえがボスだ。'], ['me', , '何をすればいい？'], ['old', , '吠えて、寝ろ。あとは、サバ子に聞け。']]);
    await ask(lion(CH.me, 'roar') + `<h2>${S.gen + 1}代目ボス、${esc(S.name)}</h2><p>${k[0]}。${k[1]}。<br>先代の${esc(o)}は、仲間として連れて歩ける。</p><p class="fact">本物の群れでも、オスがボスでいられるのは2〜4年ほど。代替わりは、よくあることだ。</p>`);
  },
  // 密猟団。わなと銃。勝っても負けても、だれも死なない
  async poach() {
    S.tPoach = S.claims; Snd.scene('boss'); const i = await talk([['saba', , '……鉄のにおい。人間だ。それも、こっそり来るほうの。'], ['saba', , 'わなを置いて、銃を持ってる。子どもたちが踏んだら、たいへん。'], ['me', , '吠えたら、逃げるかな。']], [['吠えに行く', '密猟団を追い払う', 'main'], ['みんなで隠れる', '通りすぎるのを待つ']]);
    if (i) return talk([['saba', , '行ったみたい。……わなは、レンジャーが見つけてくれるといいけど。']]);
    const id = pick(ids().filter(mine)), o = fieldOpt(id, 'hunt'); o.quest = null; o.hard *= .9; const r = await playField(o, hooks(id, { tip: '赤い線は銃のねらい。木や岩のかげに入ると当たらない' })); S.time += r.sec; Snd.scene('map');
    if (r.res != 'win') return talk([['saba', , '無事でよかった。相手は道具を持ってるからね。'], ['saba', , 'レンジャーの車の音がする。あとは、あの人たちにまかせよう。']]);
    const c = giveCharm(); S.poach = (S.poach || 0) + 1; if (!c) S.add.hp = (S.add.hp || 0) + 10; Snd.big();
    await ask(lion(CH.me, 'roar') + `<h2>密猟団を追い払った</h2><p>ジープは、自分たちが掘った穴にはまっていた。あとからレンジャーが来て、全員つれていった。<br>${c ? `落とし物の「${CHARMS[c].n}」を拾った。` : '体力 ＋10。'}</p><p class="fact">密猟は法律で禁じられている。針金のわなは、ほかの動物をねらったものでも、ライオンがかかって命を落とすことがある。</p>`);
  },
  async raid() {
    const [k, id] = raidFrom(), p = pl(id), c = CH[k]; S.tDef = S.claims; Snd.scene('boss');
    const i = await talk([['saba', , `たいへん。${c.n}の手下が、${p.n}に入ってきた。`], ['saba', , cubs().length ? '子どもたちのいる巣のほうへ、まっすぐ来てる。' : 'みんなの昼寝場所のほうへ、まっすぐ来てる。'], ['me', , pick(['（朝ごはんの途中だった）', '（昼寝の途中だった）', '（せっかく、たてがみを整えたのに）'])]], [['守りに行く', '巣を守る。親分を追い払えば勝ち', 'main'], ['ゆずる', `${p.n}を明けわたす`]]);
    if (i) { giveUp(id, k); raise(S, 'mane', -2); return talk([['saba', , `${p.n}は、${c.n}のものになった。……となりから、取りかえせるよ。`]]) }
    const o = fieldOpt(id, 'def'); o.by = k; o.quest = null; const r = await playField(o, hooks(id, { tip: '巣にいる仲間を守れ。3組目の親分を追い払えば勝ち' })); S.time += r.sec; pass(); Snd.scene('map');
    if (r.res != 'win') { giveUp(id, k); raise(S, 'mane', -3); raise(S, 'bond', -2); syncPride(); return talk([['saba', , r.res == 'lose' ? `巣は荒らされたけど、みんな逃げきったよ。${p.n}は、取られちゃった。` : `${p.n}は、ゆずることにしたよ。みんな無事。`], ['saba', , 'となりから、取りかえせる。白いふちになってるはず。']]) }
    S.defs = (S.defs || 0) + 1; raise(S, 'mane', 3); raise(S, 'bond', 4); gainXp(4 + 2 * o.lv); syncPride(); Snd.big();
    await ask(lion(CH.me, 'roar') + `<h2>${esc(p.n)}を守りぬいた</h2><p>${esc(c.n)}の手下は、しっぽを巻いて帰っていった。<br>たてがみ ＋3、きずな ＋4。</p><p class="fact">本物のライオンも、縄張りの境を見回り、ほえて「ここはうちだ」と知らせる。よその群れとの争いは、命がけになる。</p>`); await growth();
  },
  async rival() {
    S.tRival = S.claims; const lk = pick(LOOK.m); CH.ch = { n: pick(['放浪のガンテツ', '流れ者のジロリ', 'どろぼうネコのゴンザ', '三男坊のブラリ']), fur: lk[0], mane: lk[1], mane2: lk[2], sp: 16, c: '#8a5a2a', acc: 'scar' };
    Snd.scene('boss'); const i = await talk([['saba', , '起きて。知らないオスが3頭、うちの昼寝場所に来てる。'], ['ch', , 'ここのボスは、だいぶ寝ぼけた顔だな。きょうから、おれの群れだ。']], [['受けて立つ', '負けると、ボスの座があぶない', 'main'], ['肉をやって帰ってもらう', '体力 −6']]);
    if (i) { S.add.hp = (S.add.hp || 0) - 6; return talk([['ch', , '話の分かるボスだ。……また来る。'], ['saba', , '来なくていいよ。']]) }
    const id = pick(ids().filter(mine)), o = fieldOpt(id, 'king'); o.by = 'ch'; o.lv = Math.max(1, lvOf(id)); o.hard *= .9; o.quest = null; const r = await playField(o, hooks(id, { tip: '群れを守れ！' })); S.time += r.sec; Snd.scene('map');
    if (r.res == 'win') { S.add.atk = (S.add.atk || 0) + 1; S.kept = (S.kept || 0) + 1; raise(S, 'mane', 4); return talk([['ch', , 'ボスは、起きていたか……。', 'lose'], ['saba', , 'おつかれさま。みんな、見てたよ。力 ＋1だね。']]) }
    raise(S, 'mane', -6); raise(S, 'bond', -5); const l = heirs(); if (l.length) { await talk([['ch', , '口ほどにもない。きょうから、ここは……'], [l[0].id, , '待て。'], ['saba', , `子どもたちが立ち上がったよ。${S.name}、ここは、まかせよう。`]]); return PE.crown(l, 1) }
    const g = adults().filter(m => !m.ma).pop(); if (!g) return talk([['ch', , '……なんだ、この群れ。昼寝しかしてないぞ。帰る。'], ['saba', , '勝ったみたいなものだね。']]);
    dropMem(g.id); await talk([['ch', , '今日のところは、これで引きあげてやる。'], [g.id, , 'ごめんね。あっちの声のほうが、大きかったから。'], ['saba', , `${g.n}、行っちゃった。……次は、起きていようね。`]]);
  }
};
async function prideEvent() { const k = nextPride(); if (!k) return; await PE[k](); Snd.scene('map'); syncPride(); save(); paint() }
