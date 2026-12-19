// 川のガチャの見せ方。中身は river.js の drawRiver で先に決まり、保存も済んでいる。ここは見せるだけ。
// 約束：予兆は、出る品より良く見せない（金色の川なら、かならず「とっておき」）。ほえかたで中身は変わらない。
// 予兆が品より低いときは、途中で上がる。flip＝川の色が変わる、break＝流木が割れて中から出る。
function planShow(r, rnd = Math.random) {
  const x = rnd(), omen = r == 0 ? 0 : r == 1 ? (x < .35 ? 0 : 1) : x < .12 ? 0 : x < .45 ? 1 : 2;
  const up = omen == r ? '' : rnd() < .5 ? 'flip' : 'break', y = rnd(), min = r == 2 && y < .45 ? 2 : r && y < (r == 2 ? .65 : .45) ? 1 : 0, l = Object.keys(ZOO).filter(k => !min || ZOO[k].min == min);
  return { omen, up, zoo: l[Math.floor(rnd() * l.length)], brk: min > 0 };
}
// 川に来る動物。いつもの様子には意味がなく、いつもとちがう（くずれた）ときだけ、出る品が min 以上に決まっている。
const meer = (x, y, z, c = '') => `<g transform="translate(${x} ${y}) scale(${z})"><g class="${c}"><path d="M12 92Q34 96 40 84" stroke="#8d6b43" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M-12 92Q-17 56-8 38H8Q17 56 12 92Z" fill="#b98f5c"/><path d="M-6 90Q-9 60-4 44H4Q9 60 6 90Z" fill="#ead2a6"/><path d="M-9 46Q-3 60-2 68M9 46Q3 60 2 68" stroke="#97713f" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-12" cy="20" r="4.5" fill="#3a2a1c"/><circle cx="12" cy="20" r="4.5" fill="#3a2a1c"/><ellipse cy="25" rx="14" ry="15" fill="#c79d69"/><ellipse cx="-5.5" cy="23" rx="4.6" ry="4" fill="#3a2a1c"/><ellipse cx="5.5" cy="23" rx="4.6" ry="4" fill="#3a2a1c"/><circle cx="-4.6" cy="22" r="1.4" fill="#fff"/><circle cx="6.4" cy="22" r="1.4" fill="#fff"/><ellipse cy="33" rx="6" ry="5" fill="#ead2a6"/><ellipse cy="30.5" rx="2.6" ry="2" fill="#241811"/><path d="M-9 93h7M2 93h7" stroke="#8d6b43" stroke-width="5" stroke-linecap="round"/></g></g>`;
const scales = Array.from({ length: 26 }, (_, i) => { const a = i * 2.4, q = Math.sqrt(i + .5) * 7.2; return `<path transform="translate(${(60 + Math.cos(a) * q).toFixed(1)} ${(58 + Math.sin(a) * q * .9).toFixed(1)}) rotate(${Math.round(a * 57.3) % 360})" d="M-9-7Q4-9 10 0Q4 9-9 7Z" fill="${['#8a6238', '#a3784a', '#74502c'][i % 3]}" stroke="#4d3319" stroke-width="1.2"/>` }).join('');
const ZOO = {
  meer: { n: 'ミーアキャット', a: '3匹で立っている', b: '4匹いたら、めずらしい以上', min: 1, v: '0 0 170 100', s: meer(34, 8, .9) + meer(122, 2, .92) + meer(78, 0, 1) + meer(152, 22, .76, 'x') },
  dung: { n: 'フンコロガシ', a: '右へころがす', b: '左へころがしたら、めずらしい以上', min: 1, v: '0 0 150 100', s: '<g class="ball"><circle cx="102" cy="54" r="40" fill="#6b4a2b"/><path d="M76 34Q96 22 118 30M70 62Q90 76 124 70M92 46Q108 50 126 44" stroke="#4a3019" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="84" cy="56" r="5" fill="#8c683f"/><circle cx="112" cy="82" r="4" fill="#8c683f"/></g><g stroke="#17130f" stroke-width="5" fill="none" stroke-linecap="round"><path d="M44 66L62 46 70 40M38 62L54 38 68 30M34 76L26 92M46 78L52 93"/></g><ellipse cx="36" cy="66" rx="25" ry="16" transform="rotate(-24 36 66)" fill="#26201b"/><path d="M18 70Q34 50 56 54" stroke="#6b6156" stroke-width="3" fill="none"/><circle cx="17" cy="78" r="10" fill="#17130f"/><circle cx="13" cy="77" r="2.4" fill="#ffc93c"/>' },
  pan: { n: 'センザンコウ', a: '丸まったまま', b: '顔を出したら、とっておき確定', min: 2, v: '0 0 130 100', s: `<g class="x"><path d="M84 66Q112 58 124 84Q104 92 80 84Z" fill="#c7a17a"/><circle cx="103" cy="72" r="3.6" fill="#1b120c"/><circle cx="104.2" cy="70.8" r="1.1" fill="#fff"/><circle cx="122" cy="84" r="2.6" fill="#3a2a1c"/><path d="M88 62Q92 52 98 63Z" fill="#a3784a"/></g><ellipse cx="60" cy="58" rx="43" ry="38" fill="#5f4122"/>${scales}<path d="M20 70Q40 100 92 88" stroke="#4d3319" stroke-width="5" fill="none" stroke-linecap="round"/>` },
  shoe: { n: 'ハシビロコウ', a: 'まったく動かない', b: '動いたら、とっておき確定', min: 2, v: '0 0 110 150', s: '<path d="M50 104V144M64 104V144M40 146h16M56 146h18" stroke="#3b3f45" stroke-width="5" stroke-linecap="round"/><path d="M84 112Q100 92 84 66Q72 46 52 54Q30 72 38 100Q52 118 84 112Z" fill="#8494a3"/><g class="wing"><path d="M92 112Q96 76 70 64Q52 78 58 106Q74 118 92 112Z" fill="#5f7080"/><path d="M66 78Q78 88 84 108M60 88Q70 96 74 110" stroke="#48566a" stroke-width="2.5" fill="none"/></g><g class="x"><path d="M46 74Q40 52 48 36L66 38Q68 58 62 74Z" fill="#8f9fae"/><ellipse cx="54" cy="26" rx="19" ry="17" fill="#8f9fae"/><path d="M68 14Q80 8 82 2Q84 14 72 22Z" fill="#6f8090"/><path d="M50 18Q22 14 6 34Q4 44 12 46Q34 48 52 38Z" fill="#d9b98a"/><path d="M8 38Q28 34 50 31" stroke="#a07f4f" stroke-width="2.6" fill="none"/><path d="M24 22l8 4M18 41l10 1" stroke="#b7935f" stroke-width="3"/><circle cx="55" cy="22" r="6" fill="#ffe27a"/><circle cx="54" cy="22" r="2.8" fill="#1b120c"/><path d="M47 15L62 18" stroke="#5f7080" stroke-width="3.4"/></g>' }
};
const zoo = (k, cls = '') => `<svg class="zoo z-${k} ${cls}" viewBox="${ZOO[k].v}" aria-hidden="true">${ZOO[k].s}</svg>`;
RI.law = RI.law || {}; const learn = (k, b) => { if (!(RI.law[k] & b)) { RI.law[k] |= b; saveR() } };
const laws = () => `<h3>動物の法則 ${Object.keys(ZOO).filter(k => RI.law[k] & 2).length}／4</h3><p class="rule">川には、動物が1種類やって来る。いつもとちがう様子は、良い品の合図。いつもどおりでも、良い品は出る。</p><div class="laws">${Object.keys(ZOO).map(k => { const w = RI.law[k] || 0, z = ZOO[k]; return `<div class="${w ? '' : 'no'}"><i>${zoo(k, w & 2 ? 'brk' : '')}</i><span><b>${w ? z.n : '？？？'}</b>いつも：${w & 1 ? z.a : '？'}<br>ちがう時：${w & 2 ? z.b : '？'}</span></div>` }).join('')}</div>`;

// 身につけるものは、その品だけを切り出して見せる
const CUT = { leaf: '54 -4 108 46', flower: '112 18 60 60', scarf: '22 8 172 92', pearl: '42 138 116 62', chain: '42 158 116 50', crown: '54 4 92 48' };
const goods = k => RIVER[k].acc ? `<svg viewBox="${CUT[RIVER[k].acc]}" aria-hidden="true">${ACC[RIVER[k].acc]}</svg>` : thing(k);
const HIPPO = '<svg viewBox="0 0 130 62" aria-hidden="true"><ellipse cx="78" cy="44" rx="50" ry="28" fill="#574548"/><ellipse cx="44" cy="36" rx="30" ry="25" fill="#6f595b"/><ellipse cx="27" cy="48" rx="27" ry="18" fill="#8d7173"/><ellipse cx="52" cy="11" rx="6" ry="8" fill="#574548"/><ellipse cx="32" cy="13" rx="5" ry="7" fill="#574548"/><circle cx="36" cy="27" r="4.4" fill="#1b1110"/><circle cx="37.4" cy="25.6" r="1.4" fill="#fff"/><ellipse cx="16" cy="40" rx="3.4" ry="2.4" fill="#2b1c1c"/><ellipse cx="29" cy="39" rx="3.4" ry="2.4" fill="#2b1c1c"/><path d="M6 53Q26 61 49 51" stroke="#4a3739" stroke-width="2.4" fill="none"/></svg>';
const FISH = '<svg viewBox="0 0 60 30" aria-hidden="true"><path d="M4 4L18 14Q34-2 56 15Q34 31 18 16L4 27Z" fill="#dfe9ee"/><path d="M18 14Q34-2 56 15Z" fill="#6f97a8"/><circle cx="48" cy="13" r="2" fill="#14232b"/></svg>';

// 「とっておき」だけの一枚絵
const rays = (x, y, c, o) => `<g fill="${c}" opacity="${o}">${Array.from({ length: 14 }, (_, i) => `<path d="M${x} ${y}L${x + 620 * Math.cos(i * .4488)} ${y + 620 * Math.sin(i * .4488)}L${x + 620 * Math.cos(i * .4488 + .2)} ${y + 620 * Math.sin(i * .4488 + .2)}Z"/>`).join('')}</g>`;
const put = (s, x, y, w, h, fl) => `<g transform="translate(${x} ${y})${fl ? ` translate(${w} 0) scale(-1 1)` : ''}">${s.replace('<svg ', `<svg width="${w}" height="${h}" `)}</g>`;
const beast = (w, x, y, z, fl) => `<g transform="translate(${x} ${y})${fl ? ` translate(${170 * z} 0) scale(-1 1)` : ''}"><image href="${sprite(w, 'i').toDataURL()}" width="${170 * z}" height="${130 * z}"/></g>`;
const ART = {
  drum: ['雷と、いい勝負をした。', () => `<rect width="600" height="400" fill="#27464f"/>${rays(300, 210, '#9fe0dc', .16)}<g fill="#16303a"><ellipse cx="90" cy="30" rx="170" ry="56"/><ellipse cx="330" cy="14" rx="190" ry="54"/><ellipse cx="540" cy="40" rx="150" ry="58"/></g><path d="M104 70L70 158H104L78 236L152 132H116L140 70Z" fill="#ffe27a"/><path d="M506 80L484 146H508L490 206L544 128H516L532 80Z" fill="#ffe27a"/><g stroke="#bfe9ee" stroke-width="2" opacity=".45">${Array.from({ length: 34 }, (_, i) => `<path d="M${i * 41 % 600} ${i * 67 % 300}l-9 30"/>`).join('')}</g><rect y="318" width="600" height="82" fill="#1c5b66"/>${put(lion({ ...CH.me, acc: undefined }, 'roar'), 172, 34, 256, 256)}${put(HIPPO, 18, 258, 180, 86)}${put(HIPPO, 402, 258, 180, 86, 1)}<rect y="342" width="600" height="58" fill="#2f7f8b"/>${put(thing('drum'), 218, 232, 164, 164)}`],
  chain: ['まぶしくて、だれも目を合わせない。', () => `<rect width="600" height="400" fill="#f3a63c"/><circle cx="300" cy="190" r="170" fill="#ffe9a8"/>${rays(300, 190, '#fff6cf', .5)}<path d="M0 320Q160 270 320 312T600 296V400H0Z" fill="#c9782e"/>${beast('gazelle', -6, 226, 1, 1)}${beast('cheetah', 436, 230, 1)}${put(lion({ ...CH.me, acc: 'chain' }), 150, 46, 300, 300)}<g fill="#fff">${[[206, 300, 1], [300, 350, 1.6], [392, 296, 1.1], [262, 336, .8], [346, 332, .9]].map(([x, y, z]) => `<path transform="translate(${x} ${y}) scale(${z})" d="M0-20L4-4 20 0 4 4 0 20-4 4-20 0-4-4Z"/>`).join('')}</g><path d="M0 372Q300 340 600 372V400H0Z" fill="#8f4d1c"/>`],
  crown: ['とりあえず、みんな並んだ。', () => `<rect width="600" height="400" fill="#b8402a"/>${rays(300, 170, '#ffc93c', .55)}<circle cx="300" cy="170" r="140" fill="#ffe27a"/><path d="M0 300Q300 250 600 300V400H0Z" fill="#6b2c22"/>${put(lion({ ...CH.me, acc: 'crown' }, 'roar'), 158, 14, 284, 284)}${beast('zebra', -4, 218, 1.1)}${beast('gnu', 112, 258, 1.05)}${beast('warthog', 300, 262, 1, 1)}${beast('giraffe', 430, 176, 1.3, 1)}<g>${Array.from({ length: 26 }, (_, i) => `<rect x="${i * 83 % 590}" y="${i * 47 % 210}" width="9" height="15" rx="2" fill="${['#ffc93c', '#fff', '#59c36a', '#3a6fb5'][i % 4]}" transform="rotate(${i * 37} ${i * 83 % 590} ${i * 47 % 210})"/>`).join('')}</g>`]
};
const artSvg = k => `<svg class="art" viewBox="0 0 600 400" role="img" aria-label="${RIVER[k].n}の一枚絵">${ART[k][1]()}</svg>`;

// 見せる。終わるか「とばす」で戻る
async function riverShow(k) {
  const r = RIVER[k].r, pl = planShow(r), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, d = $('dlg'), c = Snd.ctx, mus = Snd.mus && Snd.mus.m.gain;
  let cut = null, off = false; const skip = new Promise(f => cut = () => { off = true; f() }), wait = ms => off ? skip : Promise.race([skip, new Promise(f => setTimeout(f, ms))]);
  const vol = v => { if (mus) mus.setTargetAtTime(v, c.currentTime, .05) };
  d.className = 'rshow'; d.innerHTML = `<div class="rv o${pl.omen}"><div class="sky"></div><svg class="far" viewBox="0 0 600 150" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 120Q150 84 300 112T600 100V150H0Z" fill="#c9502a" opacity=".55"/>${acacia(150, 142, 1.05, '#6b2c22')}${acacia(440, 142, .8, '#6b2c22')}<path d="M0 138Q300 124 600 138V150H0Z" fill="#6b2c22"/></svg><div class="water"><i class="w1"></i><i class="w2"></i><i class="wv"></i></div>
    <div class="hp a">${HIPPO}</div><div class="hp b">${HIPPO}</div><div class="fs">${[0, 1, 2].map(i => `<i style="--i:${i}">${FISH}</i>`).join('')}</div>
    <div class="bank"></div><div class="shade"></div><div class="item"></div><div class="leo">${lion(CH.me)}</div><div class="vis${pl.zoo == 'dung' && pl.brk ? ' left' : ''} v-${pl.zoo}">${pl.zoo ? zoo(pl.zoo) : ''}</div><p class="word" role="status">何か、流れてくる……</p>
    <div class="pull" hidden><div class="gauge"><u></u><b></b></div><button class="main">長押しで、ほえる</button></div><div class="ch skip"><button class="sub">とばす</button></div></div>`;
  d.hidden = false; const v = d.querySelector('.rv'), q = s => v.querySelector(s), word = (t, g) => { const w = q('.word'); w.textContent = t; w.classList.toggle('gold', !!g); w.style.animation = 'none'; w.offsetWidth; w.style.animation = '' }, face = st => q('.leo').innerHTML = lion(CH.me, st), glow = n => { v.className = `rv o${n}`; if (n == 2) { Snd.big(); word('川が、金色だ！', 1) } else if (n == 1) { Snd.tone(660, 990, .3, .16, 'triangle'); word('水が、光った！') } };
  q('.skip button').onclick = () => { Snd.tap(); cut() }; q('.skip button').focus({ preventScroll: true }); vol(.2);

  // 1 予兆
  await wait(700); if (!off && pl.omen) glow(pl.omen);
  if (pl.zoo) { await wait(pl.brk ? 500 : 1100); if (!off && pl.brk) { q('.zoo').classList.add('brk'); word('……ん？'); Snd.tone(1180, 1180, .09, .16, 'triangle'); Snd.tone(1570, 1570, .3, .16, 'triangle', .11); learn(pl.zoo, 2); await wait(1100) } else if (!off) learn(pl.zoo, 1) } else await wait(1100);
  if (!off && pl.up == 'flip') { word('…………'); await wait(650); if (!off) { glow(r); await wait(900) } }

  // 2 ほえて引き上げる
  if (!off) {
    const p = q('.pull'), b = p.querySelector('button'), bar = p.querySelector('b'); p.hidden = false; v.classList.add('ready'); word('ほえて、引き上げろ！'); b.focus({ preventScroll: true });
    const g = await Promise.race([skip.then(() => null), new Promise(done => {
      let t0 = 0, raf = 0, beat = 0, end = false; const fin = x => { if (end) return; end = true; cancelAnimationFrame(raf); clearTimeout(idle); done(x) }, idle = setTimeout(() => t0 || fin(.75), 7000);
      const tick = () => { if (off) return cancelAnimationFrame(raf); const now = performance.now(), x = Math.min(1.2, (now - t0) / 1100); bar.style.width = Math.min(100, x * 100) + '%'; if (!calm) v.style.setProperty('--sh', (x * 5).toFixed(1) + 'px'); if (now > beat) { Snd.tone(120 + x * 60, 52, .14, .3 + x * .15); beat = now + 260 - x * 170 } if (x >= 1.2) return fin(x); raf = requestAnimationFrame(tick) };
      const on = () => { if (t0 || end) return; Snd.init(); t0 = performance.now(); v.classList.add('hold'); face('breath'); tick() }, up = () => { if (t0) fin((performance.now() - t0) / 1100) };
      b.onpointerdown = e => { try { b.setPointerCapture(e.pointerId) } catch (x) { } on() }; b.onpointerup = b.onpointercancel = up; b.oncontextmenu = e => e.preventDefault();
      b.onkeydown = e => { if (e.key == ' ' || e.key == 'Enter') { e.preventDefault(); if (!e.repeat) on() } }; b.onkeyup = e => { if (e.key == ' ' || e.key == 'Enter') up() }; b.onblur = up; b.onclick = e => { if (!t0 && !e.detail) fin(.75) }; // 読み上げソフトなどの「押す」
    })]);
    if (g != null) {
      p.hidden = true; v.classList.remove('hold', 'ready'); q('.skip button').focus({ preventScroll: true }); const nya = g > 1.08, good = g >= .6 && !nya;
      face(nya ? 'nya' : 'roar'); if (nya) Snd.nya(); else Snd.roar(1, good ? 1.6 : .6); word(nya ? 'ニャー……でも、上がった！' : good ? 'ガオーーーッ！' : 'がおっ', good); if (!calm) v.style.setProperty('--sh', good ? '9px' : '3px'); v.classList.add('boom');
      await wait(good ? 1000 : 750); v.classList.remove('boom');
      // 3 一瞬の無音
      if (!off) { vol(0); v.classList.add('hush'); word(''); await wait(520) }
      const it = q('.item');
      if (!off && pl.up == 'break') { // 4 昇格：まず流木が上がる
        it.innerHTML = thing('stick'); it.className = 'item up'; v.classList.remove('hush'); Snd.hit(); face('idle'); word('流木か……'); await wait(1000);
        if (!off) { word('まだだ！'); face('roar'); Snd.roar(1.1, .8); it.classList.add('crack'); for (let i = 0; i < 3 && !off; i++) { Snd.tone(200 + i * 90, 70, .1, .35, 'square'); await wait(210) } }
        if (!off) { Snd.bang(); v.className = `rv o${r}` }
      }
      if (!off) { v.classList.remove('hush'); it.innerHTML = goods(k); it.className = `item up g${r}`; it.offsetWidth; v.classList.add('flash'); word(RATE[r][0] + '！', r == 2); Snd.hit(1); r == 2 ? Snd.big() : r ? Snd.win() : Snd.eat(); face(r ? 'roar' : 'idle'); await wait(r == 2 ? 1500 : 900) }
    }
  }
  if (off) r == 2 ? Snd.big() : r ? Snd.win() : Snd.eat();
  vol(.62); d.hidden = true; d.innerHTML = ''; d.className = '';
}
