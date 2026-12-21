// 縄張り争いの画面。計算は act.js、ここは描画と操作
const IN = { x: 0, y: 0, atk: 0, dash: 0, roar: 0, keys: new Set, sx: 0, sy: 0 };
let FD = null; // いま遊んでいる野原
const KEYS = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', KeyJ: 'atk', KeyZ: 'atk', KeyK: 'dash', KeyX: 'dash', Space: 'dash', KeyL: 'roar', KeyC: 'roar' };
function readInput() {
  const k = IN.keys, x = (k.has('r') ? 1 : 0) - (k.has('l') ? 1 : 0) || IN.sx, y = (k.has('d') ? 1 : 0) - (k.has('u') ? 1 : 0) || IN.sy;
  const o = { x, y, atk: IN.atk || IN.hold || k.has('atk'), dash: IN.dash, roar: IN.roar || k.has('roar') }; IN.atk = IN.dash = 0; return o;
}
const clearIn = () => { IN.keys.clear(); IN.sx = IN.sy = IN.atk = IN.hold = IN.dash = IN.roar = 0; const s = $('stick'); if (s) s.style.display = '' };
const FSIZE = { hyena: .84, young: .86, leader: 1.12, king: 1.3, leopard: .88, cheetah: .84, croc: 1.05, buffalo: 1.12, hunter: .88, jeep: 1.5 };
const whoOf = (F, e) => KIND[e.k] || ODD[e.k] ? e.k : 'lion:' + (e.k == 'young' ? 'l' : e.k == 'leader' ? 'b' : F.by);
const pause = ms => new Promise(r => setTimeout(r, ms));
const white = {};
function whiteOf(who, fr) { const c0 = CH[who.slice(5)], k = who + fr + (c0 ? c0.fur + c0.mane : ''); if (white[k]) return white[k]; const s = sprite(who, fr), c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(255,255,255,.72)'; g.fillRect(0, 0, c.width, c.height); return white[k] = c }

// res: {res:'win'|'lose'|'quit', sec}
async function playField(opt, hooks) {
  const F = makeField(opt), box = $('fight'); FD = F; clearIn();
  box.hidden = false; box.innerHTML = `<div class="load"><p>${hooks.name}へ歩いている</p><div class="bar"><i id="ldB"></i></div></div>`;
  const need = new Set(['lion:me', ...F.pals.map(p => 'lion:' + p.id), ...F.foes.map(e => whoOf(F, e)), ...F.prey.map(p => p.k), ...F.npcs.map(n => n.k), ...(F.waves || []).flat().map(e => whoOf(F, e)), ...F.crowd.map(c => 'lion:' + c.id), ...(F.herdAt ? ['elephant'] : [])]); if (F.boss && F.boss.k == 'king') need.add('lion:l');
  const jobs = [...need].flatMap(w => ['i', 'a', 0, 1, 2, 3, 4, 5].filter(f => f != 'a' || w.startsWith('lion') || [...F.foes, ...(F.waves || []).flat()].some(e => e.k == w)).map(f => [w, f])); let t0 = performance.now(), n = 0;
  for (const [w, f] of jobs) { sprite(w, f); n++; if (performance.now() - t0 > 40) { $('ldB').style.width = n / jobs.length * 100 + '%'; await pause(0); t0 = performance.now() } }
  const gnd = ground(opt.bio), pc = matchMedia('(hover:hover) and (pointer:fine)').matches && innerWidth >= 860;
  box.innerHTML = `<canvas id="cv" aria-label="縄張りの野原"></canvas>
    <div class="fh"><div class="me"><b>Lv<span id="fLv"></span><small>群れ${1 + F.pals.length + F.crowd.length}頭</small></b><div class="bar hp"><i id="fHp"></i></div><div class="bar th"><i id="fTh"></i><u></u></div></div><button id="fQ" class="sq" aria-label="ひと休み">Ⅱ</button></div>
    <div class="bossb" id="bossB" hidden><b></b><div class="bar hp"><i></i></div></div>
    <div id="goal"></div><div id="ftip"></div><div id="say"></div>
    <div id="pad" class="${pc ? 'pc' : ''}"><div id="stick"><i></i></div></div>
    <div class="btns"><button id="aR"><i></i><span>ほえる<small>${pc ? 'C 長押し' : 'ためて放す'}</small></span></button><button id="aD"><i></i><span>とびかかる<small>${pc ? 'X' : 'よけながら'}</small></span></button><button id="aA"><span>ひっかく</span>${pc ? '<small>Z</small>' : ''}</button></div>`;
  const cv = $('cv'), g = cv.getContext('2d'); let W, H, z, cam = null, raf = 0, last = 0, stop = false, shake = 0, fx = [], busy = false, endAt = 0, fin, talkN = null, tipT = 0, sayT = 0, slow = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); z = cl(Math.sqrt(W * H) / 640, .85, 1.5) };
  size(); addEventListener('resize', size);
  const say = (t, s = 1.6, c = '') => { const e = $('say'); e.textContent = t; e.className = c; e.style.animation = 'none'; e.offsetWidth; e.style.animation = ''; sayT = s };
  const tip = (t, s = 5) => { $('ftip').textContent = t; tipT = s };
  const text = (x, y, t, c, big) => fx.push({ k: 't', x: x + rnd(-10, 10), y, t, c, big, a: 0, m: .8 });
  const dust = (x, y, n, c = '#fff4') => { for (let i = 0; i < n; i++) fx.push({ k: 'd', x, y, vx: rnd(-90, 90), vy: rnd(-60, 10), r: rnd(3, 9), c, a: 0, m: rnd(.3, .6) }) };
  const level = up => { if (!up) return; const o = F.hero.mx; F.st = heroStat(S); F.hero.mx = F.st.mx; F.hero.hp = Math.min(F.hero.mx, F.hero.hp + F.hero.mx - o + F.hero.mx * .35); Snd.win(); say(`レベル ${S.lv}`, 1.8, 'gold') };
  const goal = () => {
    const q = F.q, a = []; if (F.mode == 'walk') a.push('歩きまわる。帰るときは右上のⅡ'); else a.push(F.den ? `巣を守る。${CH[F.by].n}の手下 ${F.wave}／3組` : F.boss.k == 'king' ? `${CH[F.by].n}に勝つ` : F.mode == 'hunt' ? '密猟団のジープを追い払う' : '奥にいる親分を追いだす');
    if (F.traps.some(t => t.on) && F.mode != 'hunt') a.push('人間のわなに気をつけろ'); if (q) a.push(q.st == 0 ? `${q.n}が困っている` : q.st == 1 ? (q.type == 'esc' ? `${q.n}を${q.what}まで守る` : `${q.what} ${q.have}／${q.need}`) : q.st == 2 ? `${q.n}に知らせる` : q.st == 4 ? `${q.n}は逃げてしまった` : ''); $('goal').innerHTML = a.filter(Boolean).map(x => `<p>${x}</p>`).join('');
  };
  const done = r => { if (stop) return; stop = true; cancelAnimationFrame(raf); removeEventListener('resize', size); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', clearIn); document.removeEventListener('visibilitychange', vis); clearIn(); box.hidden = true; box.innerHTML = ''; FD = null; fin({ res: r, sec: F.t, kills: F.kills }) };
  const hold = async f => { busy = true; clearIn(); await f(); busy = false; last = 0; const b = document.activeElement; if (b && b.blur) b.blur() };
  const quit = () => { if (busy || endAt) return; hold(async () => { const i = await ask(`<h2>ひと休み</h2>${F.mode == 'walk' ? '' : '<p>いま帰っても、もらった経験はそのまま残る。</p>'}<p class="fact">動く：左側をなぞる／矢印キー<br>ひっかく：Z　とびかかる：X か スペース<br>ほえる：C を長押しして放す。のばしすぎるとニャーになる</p>`, [['つづける', , 'main'], ['帰る']]); if (i) done(F.mode == 'walk' ? 'win' : 'quit') }) };
  const vis = () => { if (document.hidden && !window.FAST) quit() };
  const talkTo = () => hold(async () => {
    const q = F.q; if (!q.st) { const i = await talk([...q.ask, q.go].map(t => [q.who, q.n, t]), [['引き受ける', , 'main'], ['いまは、やめておく']]); if (!i) { startQuest(F); tip(q.type == 'find' ? '光っているところへ行こう' : q.type == 'hunt' ? 'ハイエナを追いはらおう' : q.type == 'esc' ? 'そばにいると歩きだす。ハイエナから守ろう' : '迷子をさがそう。近づくとついてくる') } else q.no = F.t + 6 }
    else if (q.st == 2) { q.st = 3; await hooks.quest(q); F.st = heroStat(S); F.hero.mx = F.st.mx } goal();
  });

  // ---- 操作
  const kd = e => { if (busy || stop) return; const k = KEYS[e.code]; if (e.code == 'Escape') return quit(); if (!k) return; e.preventDefault(); if (e.repeat) return; if (k == 'atk' && talkN) return talkTo(); if (k == 'dash') IN.dash = 1; else IN.keys.add(k); if (k == 'atk') IN.atk = 1 };
  const ku = e => { const k = KEYS[e.code]; if (k) IN.keys.delete(k) };
  addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', clearIn); document.addEventListener('visibilitychange', vis);
  { const p = $('pad'), s = $('stick'), kn = s.firstChild; let id = null, ox, oy;
    p.onpointerdown = e => { if (id != null) return; id = e.pointerId; try { p.setPointerCapture(id) } catch (_) { } ox = e.clientX; oy = e.clientY; s.style.display = 'block'; s.style.left = ox + 'px'; s.style.top = oy + 'px'; kn.style.transform = '' };
    p.onpointermove = e => { if (e.pointerId != id) return; let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy), m = 46; if (d > m) { if (d > m * 1.6) { ox += dx * (1 - m * 1.6 / d); oy += dy * (1 - m * 1.6 / d); s.style.left = ox + 'px'; s.style.top = oy + 'px' } dx *= m / d; dy *= m / d } kn.style.transform = `translate(${dx}px,${dy}px)`; IN.sx = d < 8 ? 0 : dx / m; IN.sy = d < 8 ? 0 : dy / m };
    p.onpointerup = p.onpointercancel = e => { if (e.pointerId != id) return; id = null; IN.sx = IN.sy = 0; s.style.display = '' } }
  const btn = (id, dn, up) => { const b = $(id); b.onpointerdown = e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (_) { } b.classList.add('on'); dn() }; b.onpointerup = b.onpointercancel = () => { b.classList.remove('on'); up && up() }; b.oncontextmenu = e => e.preventDefault() };
  btn('aA', () => { if (talkN) talkTo(); else IN.atk = IN.hold = 1 }, () => IN.hold = 0); btn('aD', () => IN.dash = 1); btn('aR', () => IN.roar = 1, () => IN.roar = 0); $('fQ').onclick = quit;

  // ---- 起きたこと → 音と飾り
  const react = e => {
    const h = F.hero; switch (e.k) {
      case 'hit': text(e.x, e.y, e.e.man && e.crit != null ? 'ひぃっ' : e.n, e.crit ? '#ffd447' : '#fff', e.crit); dust(e.x, e.y + 10, e.crit ? 7 : 3, '#ffe9b0aa'); Snd.hit(e.crit); if (e.crit) { shake = Math.max(shake, 5); slow = .05 } break;
      case 'swing': Snd.swing(); fx.push({ k: 'c', x: h.x + Math.cos(h.ang) * 44, y: h.y - 26 + Math.sin(h.ang) * 36, r: h.ang, n: e.n, a: 0, m: .2 }); break;
      case 'ouch': text(e.x, e.y, '−' + e.n, '#ff8d7a', 1); shake = 9; Snd.ouch(); break;
      case 'dash': Snd.dash(); dust(h.x, h.y, 8, '#e9cf9a99'); break;
      case 'roar': if (e.q) { Snd.roar(1, e.q); shake = 8 * e.q; if (e.q > 1.4) say('ガオーーーッ！', 1, 'gold') } else { Snd.nya(); S.nya++; say('ニャー', 1.2); } break;
      case 'foeroar': Snd.roar(.8, .9); shake = 7; break;
      case 'wind': if (e.e.boss) Snd.warn(); break;
      case 'boss': $('bossB').hidden = false; $('bossB').firstChild.textContent = F.boss.k == 'king' ? CH[F.by].n : F.mode == 'hunt' ? '密猟団のジープ' : '縄張りの親分'; Snd.scene('boss'); Snd.roar(.75, 1.1); if (hooks.first) tip('赤い印が出たら、とびかかるでよける'); break;
      case 'mad': say(`${CH[F.by].n}が本気を出した`, 1.8); Snd.roar(.7, 1.4); shake = 12; break;
      case 'down': text(e.e.x, e.e.y - 50, `経験 ＋${e.xp}`, '#ffe27a'); level(gainXp(e.xp)); Snd.down(); break;
      case 'win': Snd.big(); say(F.boss.k == 'king' ? '降参だ！' : F.mode == 'hunt' ? '追い払った！' : '縄張りを取った！', 2.4, 'gold'); endAt = F.t + 2.1; break;
      case 'bang': Snd.bang(); dust(e.e.x + Math.cos(e.e.aim || 0) * 34, e.e.y - 34, 5, '#ddda'); break;
      case 'trap': Snd.clank(); say('わなだ！', 1); goal(); break;
      case 'lose': Snd.lose(); say(e.den ? '巣が荒らされた……' : 'しっぽを巻いた……', 2.4); endAt = F.t + 1.9; break;
      case 'guts': say('根性で起き上がった！', 1.5, 'gold'); Snd.win(); break;
      case 'prey': Snd.hit(1); dust(e.x, e.y, 10, '#e9cf9a99'); S.hunts++; break;
      case 'eat': text(h.x, h.y - 50, `体力 ＋${e.n}`, '#a6f08a', 1); Snd.eat(); break;
      case 'skill': { const c = CH[e.p.id]; fx.push({ k: 'n', p: e.p, t: { heal: '手当て', smash: '大ひっかき', stun: 'ひと吠え', guard: 'かばう' }[c.sk], a: 0, m: 1 }); if (c.sk == 'heal') { text(h.x, h.y - 50, `体力 ＋${e.n}`, '#a6f08a', 1); Snd.eat() } else if (c.sk == 'stun') Snd.roar(1.3, .6); break }
      case 'shine': { const r = hooks.shine(); text(e.x, e.y - 40, r.t, '#ffe27a', 1); if (r.say) say(r.say, 2.6, 'gold'); level(r.up); F.st = heroStat(S); F.hero.mx = F.st.mx; Snd.win(); break }
      case 'tgt': text(e.T.x, e.T.y - (e.T == F.den ? 60 : 110), '−' + e.n, '#ff8d7a', 1); Snd.ouch(); break;
      case 'wave': say(e.last ? '親分が来た！' : e.n == 1 ? '攻めてきた！' : 'また来た！', 1.6); goal(); Snd.warn(); break;
      case 'herd': say('ゾウの群れが通る！', 1.8); tip('ゾウの群れは、いちばん年上のメスが先頭を歩く。ぶつかると、はじき飛ばされる', 5); Snd.roar(.5, .7); shake = 6; break;
      case 'questfail': say(`${F.q.n}は逃げてしまった`, 1.8); Snd.lose(); goal(); break;
      case 'quest': Snd.eat(); goal(); break; case 'questok': Snd.win(); say('頼まれごと、できた', 1.6, 'gold'); goal(); break; case 'kid': tip('ついてきた。親のところへ'); Snd.nya(); break;
    }
  };
  const obj = (who, fr, x, y, f, s, al = 1, hurt) => { const im = hurt ? whiteOf(who, fr) : sprite(who, fr); g.globalAlpha = al; g.save(); g.translate(x, y); g.scale(f * s, s); g.drawImage(im, -82, -116, SW, SH); g.restore(); g.globalAlpha = 1 };
  const shadow = (x, y, r, a = .28) => { g.fillStyle = `rgba(40,20,8,${a})`; g.beginPath(); g.ellipse(x, y, r, r * .32, 0, 0, 7); g.fill() };
  const frame = e => e.st == 'lunge' || e.dash > 0 || e.atkT > 0 ? 'a' : e.mv ? Math.floor(e.ph) % 6 : 'i';

  function draw() {
    const h = F.hero, vw = W / z, vh = H / z, ty = h.y - 20 + (W < 860 ? vh * .07 : 0), tx = h.x + Math.cos(h.ang) * 30; if (!cam) cam = { x: tx, y: ty }; cam.x += (tx - cam.x) * .1; cam.y += (ty - cam.y) * .1;
    const cx = cl(cam.x, vw / 2 - 60, F.w - vw / 2 + 60), cy = cl(cam.y, vh / 2 - 60, F.h - vh / 2 + (W < 860 ? 170 : 60)), L = (vw > F.w ? F.w / 2 : cx) - vw / 2, T = cy - vh / 2;
    g.save(); g.scale(z, z); g.translate(-L + rnd(-1, 1) * shake * .5, -T + rnd(-1, 1) * shake * .5);
    for (let x = Math.floor(L / 640) * 640 - 640; x < L + vw + 20; x += 640) for (let y = Math.floor(T / 640) * 640 - 640; y < T + vh + 20; y += 640) g.drawImage(gnd, x, y, 641, 641);
    // 野原の外は暗く
    g.fillStyle = 'rgba(30,14,6,.5)'; g.fillRect(-900, -900, F.w + 1800, 900); g.fillRect(-900, F.h, F.w + 1800, 900); g.fillRect(-900, 0, 900, F.h); g.fillRect(F.w, 0, 900, F.h);
    for (const b of F.obs) if (b.k == 'pond') { g.fillStyle = 'rgba(60,40,20,.5)'; g.beginPath(); g.ellipse(b.x, b.y, b.r + 9, b.r * .8 + 8, 0, 0, 7); g.fill(); const q = g.createLinearGradient(0, b.y - b.r, 0, b.y + b.r); q.addColorStop(0, '#8fd0d6'); q.addColorStop(1, '#2d7d8f'); g.fillStyle = q; g.beginPath(); g.ellipse(b.x, b.y, b.r, b.r * .8, 0, 0, 7); g.fill(); g.strokeStyle = '#fff6'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); const w = b.r * (.3 + i * .1), yy = b.y - b.r * .4 + i * b.r * .4; g.moveTo(b.x - w + Math.sin(F.t + i) * 8, yy); g.lineTo(b.x + w + Math.sin(F.t + i) * 8, yy); g.stroke() } }
    // 巣と、送りとどける先
    if (F.den) { const d = F.den; g.fillStyle = d.hurt > 0 ? 'rgba(200,60,30,.4)' : 'rgba(140,96,40,.38)'; g.beginPath(); g.ellipse(d.x, d.y, 96, 40, 0, 0, 7); g.fill(); g.fillStyle = '#4f6b2a'; for (const [x, y, r] of [[-92, -20, 26], [86, -24, 30], [-40, -44, 22], [48, -46, 24]]) { g.beginPath(); g.arc(d.x + x, d.y + y, r, 0, 7); g.fill() } }
    if (F.q && F.q.type == 'esc' && F.q.st == 1) { const t = F.q.to; g.strokeStyle = '#2f7f72'; g.lineWidth = 5; g.setLineDash([12, 8]); g.beginPath(); g.ellipse(t.x, t.y, 60, 24, 0, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = '#2f7f72'; g.font = '20px "Dela Gothic One",sans-serif'; g.textAlign = 'center'; g.fillText(F.q.what, t.x, t.y + 48) }
    // 攻撃の予告
    for (const e of F.foes) if (e.st == 'wind') { const q = 1 - Math.max(0, e.tm / (e.tm0 || .56)); g.fillStyle = 'rgba(226,40,24,.2)'; g.strokeStyle = 'rgba(226,40,24,.9)'; g.lineWidth = 3; if (e.mvk == 'shot') { const a = e.aim || 0; g.lineWidth = 2 + q * 3; g.setLineDash([14, 8]); g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x + Math.cos(a) * 600, e.y + Math.sin(a) * 600); g.stroke(); g.setLineDash([]) } else if (e.mvk == 'ring') { g.beginPath(); g.arc(e.x, e.y, e.rr, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(e.x, e.y, e.rr * q, 0, 7); g.fill() } else { const a = e.aim == null ? 0 : e.aim, R = e.ls ? e.ls * e.lt : e.boss ? 190 : 120, w = e.k == 'jeep' ? 46 : e.boss || e.heavy ? 32 : 24; g.save(); g.translate(e.x, e.y); g.rotate(a); g.beginPath(); g.roundRect ? g.roundRect(0, -w, R, w * 2, 14) : g.rect(0, -w, R, w * 2); g.fill(); g.stroke(); g.fillRect(0, -w, R * q, w * 2); g.restore() } }
    if (h.chg > 0) { const q = h.chg, R = 165 * (q < .3 ? .7 : q < .72 ? 1 : q < 1.02 ? 1.45 : 1.1); g.strokeStyle = q < .72 ? '#fff' : q < 1.02 ? '#ffd21f' : '#ff5b3a'; g.lineWidth = 4; g.setLineDash([12, 9]); g.beginPath(); g.arc(h.x, h.y, R, 0, 7); g.stroke(); g.setLineDash([]) }
    for (const t of F.traps) { shadow(t.x, t.y + 2, 19, .35); g.strokeStyle = t.on ? '#4a4a4e' : '#8a8780'; g.lineWidth = 4; g.beginPath(); g.ellipse(t.x, t.y, 17, 8, 0, 0, 7); g.stroke(); g.fillStyle = '#c9c9cf'; for (let i = 0; i < 9; i++) { const a = i * .7, x = t.x + Math.cos(a) * 17, y = t.y + Math.sin(a) * 8; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + (t.on ? 0 : (t.x - x) * .5), y - (t.on ? 10 : 4)); g.lineTo(x + 3, y); g.fill() } if (t.on) { g.fillStyle = '#d92a18'; g.beginPath(); g.arc(t.x, t.y, 3, 0, 7); g.fill() } }
    const ls = [];
    for (const b of F.shots) ls.push([b.y + 30, () => { shadow(b.x, b.y, 7); g.strokeStyle = '#ffe9a8'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(b.x - Math.cos(b.a) * 22, b.y - 24 - Math.sin(b.a) * 22); g.lineTo(b.x, b.y - 24); g.stroke(); g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(b.x, b.y - 24, 5, 0, 7); g.fill() }]);
    for (const b of F.obs) if (b.k != 'pond' && b.x > L - 130 && b.x < L + vw + 130 && b.y > T - 20 && b.y < T + vh + 240) ls.push([b.y, () => { shadow(b.x, b.y, b.k == 'tree' ? 46 * b.z : b.r * 1.3, .24); const tall = b.k == 'tree', near = tall && h.y < b.y && h.y > b.y - 170 * b.z && Math.abs(h.x - b.x) < 70; g.globalAlpha = near ? .45 : 1; const s = b.z * (tall ? 1.15 : 1); g.drawImage(prop(b.k, F.bio, b.v), b.x - 100 * s, b.y - 203 * s, 200 * s, 220 * s); g.globalAlpha = 1 }]);
    for (const d of F.drops) ls.push([d.y - 4, () => { const b = Math.sin(d.t * 4) * 3; if (d.k == 'meat') { shadow(d.x, d.y, 15); g.save(); g.translate(d.x, d.y - 12 + b * .4); g.rotate(-.4); g.strokeStyle = '#fff4dc'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-19, 0); g.lineTo(19, 0); g.stroke(); const q = g.createLinearGradient(0, -12, 0, 12); q.addColorStop(0, '#d6604a'); q.addColorStop(1, '#74211a'); g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, 14, 11, 0, 0, 7); g.fill(); g.fillStyle = '#f2b5a155'; g.beginPath(); g.ellipse(-4, -4, 6, 3, 0, 0, 7); g.fill(); g.restore() } else { const q = g.createRadialGradient(d.x, d.y - 12, 1, d.x, d.y - 12, 30); q.addColorStop(0, '#fffbe0'); q.addColorStop(.3, '#ffe27acc'); q.addColorStop(1, '#ffe27a00'); g.fillStyle = q; g.beginPath(); g.arc(d.x, d.y - 12 + b, 30, 0, 7); g.fill(); g.fillStyle = '#fff'; g.save(); g.translate(d.x, d.y - 12 + b); g.rotate(d.t); for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -15); g.lineTo(3.4, 0); g.lineTo(-3.4, 0); g.fill() } g.restore() } }]);
    for (const p of F.prey) ls.push([p.y, () => { const s = KIND[p.k].z * .86; shadow(p.x, p.y, 40 * s); obj(p.k, p.mv ? Math.floor(p.ph) % 6 : 'i', p.x, p.y, p.f, s) }]);
    for (const n of F.npcs) ls.push([n.y, () => { const s = KIND[n.k].z * (n.small ? .5 : 1); shadow(n.x, n.y, 46 * s); obj(n.k, n.mv ? Math.floor(n.ph) % 6 : 'i', n.x, n.y, n.f, s); if (!n.kid && F.q && F.q.st != 1 && F.q.st < 3) bubble(n.x, n.y - 118 * s, F.q.st ? '！' : '？') }]);
    for (const p of F.pals) ls.push([p.y, () => { shadow(p.x, p.y, 36); obj('lion:' + p.id, frame(p), p.x, p.y, p.f, .82) }]);
    for (const c of F.crowd) if (c.x > L - 90 && c.x < L + vw + 90 && c.y > T - 40 && c.y < T + vh + 140) ls.push([c.y, () => { shadow(c.x, c.y, c.small ? 18 : 32); obj('lion:' + c.id, frame(c), c.x, c.y, c.f, c.small ? .5 : .76) }]);
    for (const el of F.herd || []) ls.push([el.y, () => { const s = KIND.elephant.z * (el.small ? .55 : .9); shadow(el.x, el.y, 48 * s); obj('elephant', Math.floor(el.ph) % 6, el.x, el.y, el.vx < 0 ? -1 : 1, s) }]);
    const bar = (o, y, w) => { g.fillStyle = '#22160fcc'; g.fillRect(o.x - w / 2 - 2, y - 2, w + 4, 11); g.fillStyle = o.hp < o.mx * .3 ? '#e2452b' : '#59c36a'; g.fillRect(o.x - w / 2, y, w * Math.max(0, o.hp / o.mx), 7) };
    if (F.den) ls.push([F.den.y + 1, () => bar(F.den, F.den.y - 84, 130)]); for (const n of F.npcs) if (n.esc) ls.push([n.y + 1, () => bar(n, n.y - 46 - 140 * KIND[n.k].z * .5, 80)]);
    for (const e of F.foes) ls.push([e.y, () => { const w = whoOf(F, e), s = FSIZE[e.k], al = e.st == 'flee' ? cl(e.tm, 0, 1) : 1; shadow(e.x, e.y, 42 * s, .28 * al); const j = e.st == 'wind' ? rnd(-1.5, 1.5) : 0; obj(w, frame(e), e.x + j, e.y, e.f, s, al, e.hurt > .08); if (e.st == 'flee') return; if (e.st == 'wind') bubble(e.x, e.y - 96 * s, '！', 1); if (e.st == 'stun') { g.fillStyle = '#ffe27a'; for (let i = 0; i < 3; i++) { const a = F.t * 5 + i * 2.1; g.beginPath(); g.arc(e.x + e.f * 30 * s + Math.cos(a) * 20, e.y - 92 * s + Math.sin(a) * 6, 4, 0, 7); g.fill() } } if (!e.boss && e.hp < e.mx) { g.fillStyle = '#0008'; g.fillRect(e.x - 24, e.y - 88 * s, 48, 6); g.fillStyle = '#ef6a4a'; g.fillRect(e.x - 23, e.y - 88 * s + 1, 46 * e.hp / e.mx, 4) } }]);
    ls.push([h.y, () => { shadow(h.x, h.y, 42); g.strokeStyle = '#ffffffb0'; g.lineWidth = 2; g.beginPath(); g.ellipse(h.x, h.y, 40, 13, 0, 0, 7); g.stroke(); const bl = h.inv > 0 && h.hurt <= 0 && h.dash <= 0 && Math.floor(F.t * 14) % 2; const s = .95 * (1 + Math.min(h.chg, .9) * .1); obj('lion:me', F.lose ? 'i' : h.roarT > 0 ? 'a' : frame(h), h.x, h.y, h.f, s, bl ? .45 : 1, h.hurt > .12); if (h.chg > 0) { g.fillStyle = '#22160f'; g.fillRect(h.x - 33, h.y - 112, 66, 11); g.fillStyle = '#ffd21f'; g.fillRect(h.x - 31 + 62 * .72 / 1.25, h.y - 110, 62 * .3 / 1.25, 7); g.fillStyle = '#fff'; g.fillRect(h.x - 31 + 62 * Math.min(1, h.chg / 1.25) - 2, h.y - 113, 4, 13) } }]);
    ls.sort((a, b) => a[0] - b[0]); for (const l of ls) l[1]();
    for (const r of F.rings) for (let i = 0; i < 3; i++) if (r.r > i * 22) { g.strokeStyle = r.team == 1 ? `rgba(255,244,205,${.85 * (1 - r.r / r.m) + .12})` : `rgba(255,96,60,${.85 * (1 - r.r / r.m) + .12})`; g.lineWidth = 9 - i * 2.4; g.beginPath(); g.arc(r.x, r.y, r.r - i * 22, 0, 7); g.stroke() }
    g.textAlign = 'center'; g.lineJoin = 'round';
    for (const f of fx) { const q = f.a / f.m; if (f.k == 'd') { g.globalAlpha = 1 - q; g.fillStyle = f.c; g.beginPath(); g.arc(f.x + f.vx * f.a, f.y + f.vy * f.a, f.r * (1 + q), 0, 7); g.fill() } else if (f.k == 'c') { g.globalAlpha = 1 - q; g.save(); g.translate(f.x, f.y); g.rotate(f.r + (f.n % 2 ? .5 : -.5)); g.fillStyle = f.n == 3 ? '#ffe27a' : '#fff'; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 13, -34); g.quadraticCurveTo(i * 13 + 25 * (.4 + q), 0, i * 13, 34); g.quadraticCurveTo(i * 13 + 13 * (.4 + q), 0, i * 13, -34); g.fill() } g.restore() } else { const x = f.p ? f.p.x : f.x, y = (f.p ? f.p.y - 92 : f.y) - 34 * q; g.globalAlpha = q > .7 ? (1 - q) / .3 : 1; g.font = `${f.big ? 23 : 18}px "Dela Gothic One",sans-serif`; g.lineWidth = 5; g.strokeStyle = '#22160f'; g.strokeText(f.t, x, y); g.fillStyle = f.c || '#fff'; g.fillText(f.t, x, y) } g.globalAlpha = 1 }
    g.restore();
    // 時刻の色と、雨季の雨
    const tint = ['rgba(255,214,140,.07)', 'rgba(255,240,200,.05)', 'rgba(255,104,20,.17)', 'rgba(18,28,92,.36)'][F.slot]; if (tint) { g.fillStyle = tint; g.fillRect(0, 0, W, H) }
    if (F.wet && F.bio != 'ds') { g.strokeStyle = 'rgba(225,240,250,.3)'; g.lineWidth = 1.4; g.beginPath(); for (let i = 0; i < 46; i++) { const x = (i * 97.3 + F.t * 60) % (W + 60) - 30, y = (i * 171.7 + F.t * 760) % (H + 40) - 20; g.moveTo(x, y); g.lineTo(x + 3, y + 17) } g.stroke() }
    // 画面の外にいる相手への矢印
    const arrow = (o, c, t) => { const x = (o.x - L) * z, y = (o.y - T) * z, bot = W < 860 ? 230 : 60; if (x > 24 && x < W - 24 && y > 60 && y < H - bot) return; const a = Math.atan2(y - H / 2, x - W / 2), px = cl(x, 30, W - 30), py = cl(y, W < 860 ? 206 : 128, H - bot); g.save(); g.translate(px, py); g.fillStyle = c; g.strokeStyle = '#22160f'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.stroke(); g.save(); g.rotate(a); g.beginPath(); g.moveTo(26, 0); g.lineTo(16, -8); g.lineTo(16, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); g.fillStyle = '#fff'; g.font = '15px "Dela Gothic One",sans-serif'; g.textAlign = 'center'; g.fillText(t, 0, 5.5); g.restore() };
    if (F.boss && F.boss.st != 'flee' && F.foes.includes(F.boss)) arrow(F.boss, '#c8321e', F.mode == 'hunt' ? '車' : '親'); if (F.den) arrow(F.den, F.den.hurt > 0 ? '#c8321e' : '#2f7f72', '巣'); if (F.q && F.q.type == 'esc' && F.q.st == 1) arrow(F.npcs[0], '#2f7f72', '守'); if (F.q) { const q = F.q; if (q.st == 0 || q.st == 2) arrow(F.npcs[0], '#2f7f72', q.st ? '！' : '？'); else if (q.st == 1 && q.type == 'kid') { const k = F.npcs[1]; arrow(k.follow ? F.npcs[0] : k, '#2f7f72', k.follow ? '親' : '子') } else if (q.st == 1 && q.type == 'find') { const d = nearest(F.drops.filter(d => d.k == 'quest'), h, 1e4); if (d) arrow(d, '#2f7f72', '光') } else if (q.st == 1) { const d = nearest(F.foes.filter(e => e.k == 'hyena'), h, 1e4); if (d) arrow(d, '#2f7f72', '笑') } }
    if (F.mode == 'walk') { const d = nearest(F.drops.filter(d => d.k == 'shine'), h, 1e4); if (d && F.q == null) arrow(d, '#c28a12', '光') }
  }
  const bubble = (x, y, t, red) => { y += Math.sin(F.t * 6) * 2; g.fillStyle = red ? '#d92a18' : '#fff'; g.strokeStyle = '#22160f'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); g.stroke(); g.fillStyle = red ? '#fff' : '#22160f'; g.font = '18px "Dela Gothic One",sans-serif'; g.textAlign = 'center'; g.fillText(t, x, y + 6.5) };

  const ui = {}; const set = (id, p, v) => { if (ui[id + p] !== v) { ui[id + p] = v; p == 'w' ? $(id).style.width = v : $(id).textContent = v } };
  function step(dt) {
    const I = readInput(); if (F.win || F.lose) I.x = I.y = I.atk = I.dash = I.roar = 0; if (slow > 0) { slow -= dt; dt *= .25 }
    tick(F, I, dt); const l = F.ev; F.ev = []; l.forEach(react); for (const f of fx) f.a += dt; fx = fx.filter(f => f.a < f.m); shake = Math.max(0, shake - dt * 30);
    if (tipT > 0 && (tipT -= dt) <= 0) $('ftip').textContent = ''; if (sayT > 0 && (sayT -= dt) <= 0) $('say').textContent = '';
    const h = F.hero, q = F.q, n = q && q.st != 1 && q.st < 3 && !(q.no > F.t) && D2(h, F.npcs[0]) < 105 && !alive(F).some(e => e.woke && D2(e, h) < 260) ? F.npcs[0] : null; if (n != talkN) { talkN = n; $('aA').firstChild.textContent = n ? '話す' : 'ひっかく' }
    if (endAt && F.t > endAt) done(F.win ? 'win' : 'lose');
  }
  function loop(t) {
    if (stop) return; raf = requestAnimationFrame(loop); if (busy) { last = 0; return } const dt = last ? Math.min(.05, (t - last) / 1000) : .016; last = t;
    for (let i = 0; i < (window.FAST || 1) && !stop && !busy; i++) step(window.FAST ? .033 : dt); if (stop) return; draw(); const h = F.hero;
    set('fLv', 't', S.lv); set('fHp', 'w', (h.hp / h.mx * 100).toFixed(1) + '%'); set('fTh', 'w', h.gauge.toFixed(0) + '%'); if (F.boss) { const b = $('bossB').lastChild.firstChild; b.style.width = Math.max(0, F.boss.hp / F.boss.mx * 100) + '%' }
    $('aD').firstChild.style.height = h.dcd / F.st.dcd * 100 + '%'; $('aR').classList.toggle('no', h.gauge < 30 && h.chg <= 0); $('aR').firstChild.style.height = 100 - h.gauge + '%';
  }
  goal(); Snd.scene('field'); { const n = 1 + F.pals.length + F.crowd.length; if (F.den) say('巣を守れ！', 1.8); else if (n > 2) say(`群れ${n}頭で乗りこむ`, 1.6) } if (hooks.first) tip(matchMedia('(pointer:coarse)').matches || W < 860 ? '左側をなぞると歩く。右のボタンでひっかく' : '矢印キーで歩く。Zでひっかく、Xでとびかかる、Cでほえる', 9); else if (hooks.tip) tip(hooks.tip);
  return new Promise(ok => { fin = ok; raf = requestAnimationFrame(loop) });
}
