// ライオンの顔を写実寄りに描く。下塗り（光と影）の色を拾いながら、毛を1本ずつ重ねる。
// 画像ファイルは使わない。描いた絵は furCache に残して使い回す。
const furCache = {};
function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255] }
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), rgb = (a, al = 1) => `rgba(${a.map(v => Math.max(0, Math.min(255, Math.round(v)))).join()},${al})`;
const LIGHT = [255, 240, 214], DARK = [38, 20, 10];

function furFace(c, st) {
  const key = c.n + st + c.fur + c.mane + (c.small ? 'c' : '') + (c.mn ?? ''); if (furCache[key]) return furCache[key];
  const PX = 470, K = PX / 224, cv = document.createElement('canvas'); cv.width = cv.height = PX;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(K, K); g.translate(12, 12); g.lineCap = 'round'; g.lineJoin = 'round';
  let seed = 7; for (const ch of c.n) seed = (seed * 31 + ch.charCodeAt()) >>> 0;
  const rn = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }, rr = (a, b) => a + rn() * (b - a);
  const fur = hex(c.fur), roar = st == 'roar', flat = st == 'pounce' || st == 'lose', puffed = st == 'breath', old = c.acc == 'brow';
  const up = roar ? -7 : 0, lift = roar ? 1 : 0;
  // ぼかした色の玉。光と影はこれだけで付ける
  const blob = (x, y, rx, ry, col, al, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    q.addColorStop(0, rgb(col, al)); q.addColorStop(.5, rgb(col, al * .62)); q.addColorStop(1, rgb(col, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
  };
  const both = (f) => { f(-1); f(1) };
  // 先の細い毛を1本
  const hair = (x, y, a, len, w, col, al, bend = 0) => {
    const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len, mx = x + Math.cos(a - bend) * len * .55, my = y + Math.sin(a - bend) * len * .55, nx = -Math.sin(a) * w / 2, ny = Math.cos(a) * w / 2;
    g.fillStyle = rgb(col, al); g.beginPath(); g.moveTo(x + nx, y + ny); g.quadraticCurveTo(mx + nx, my + ny, ex, ey); g.quadraticCurveTo(mx - nx, my - ny, x - nx, y - ny); g.fill();
  };

  // ---- たてがみ（外から内へ重ねる。下ほど長く垂れ、左上から光が当たる）
  const puff = { hold: 1.1, roar: 1.06, lose: .9, pounce: .97 }[st] || 1;
  const mn = c.mn ?? 1, ml = .34 + .66 * mn; // たてがみの伸びぐあい（0〜1）
  const maneRing = (n, r0, r1, l0, l1, a0, a1, tone) => {
    const m1 = hex(c.mane), m2 = hex(c.mane2);
    for (let i = 0; i < n; i++) {
      const th = rr(a0, a1), q = rn(), r = r0 + (r1 - r0) * q, dn = Math.max(0, Math.sin(th)), x = 100 + Math.cos(th) * r * .95, y = 92 + Math.sin(th) * r * (1 + dn * .1);
      const lit = .5 + .5 * Math.cos(th + 2.3), lock = Math.sin(th * 23 + r * .12) * .5 + .5;
      let col = mix(m2, m1, Math.min(1, Math.max(0, tone + lock * .45 - q * .25 + rr(-.15, .15)))); col = mix(col, DARK, (1 - lit) * .38 + (1 - lock) * .2); col = mix(col, LIGHT, lit * lock * rr(0, .3));
      const a = th + Math.sin(th * 9 + c.sp) * .22 + rr(-.16, .16) + (Math.PI / 2 - th) * dn * .12;
      hair(x, y, a, rr(l0, l1) * ml * puff * (1 + dn * .18 * mn), rr(1.5, 3.4), col, rr(.75, 1), rr(-.35, .35));
    }
  };
  if (c.mane) { blob(100, 102, (64 + 32 * mn) * puff, (70 + 28 * mn) * puff, mix(hex(c.mane2), DARK, .45), 1); blob(100, 102, 62 + 18 * mn, 68 + 16 * mn, mix(hex(c.mane2), DARK, .45), 1); maneRing(1500, 46 + 2 * mn, 54 + 12 * mn, 26, 42, -Math.PI, Math.PI, .05); maneRing(1300, 38, 56, 24, 38, -Math.PI, Math.PI, .4) }
  else { // たてがみのないメスは、首と肩
    const nk = mix(fur, DARK, .28); g.fillStyle = rgb(nk); g.beginPath(); g.moveTo(58, 118); g.bezierCurveTo(52, 160, 34, 186, 22, 212); g.lineTo(178, 212); g.bezierCurveTo(166, 186, 148, 160, 142, 118); g.fill(); blob(100, 178, 34, 46, LIGHT, .5); blob(100, 160, 50, 24, DARK, .5);
    for (let i = 0; i < 1500; i++) { const y = rr(135, 211), w = 40 + (y - 135) * .5, x = 100 + rr(-w, w), d = Math.abs(x - 100) / w; hair(x, y, Math.PI / 2 + (x - 100) * .008 + rr(-.2, .2), rr(6, 12), 1, mix(mix(fur, LIGHT, (1 - d) * .55), DARK, d * .35 + rr(0, .22)), .7) }
  }

  // ---- 耳
  both(s => {
    const ex = 100 + s * (c.mane ? 43 : 41), ey = flat ? 56 : 42, r = c.mane ? 14 : c.small ? 24 : 17; g.save(); g.translate(ex, ey); g.rotate(s * (flat ? 1.15 : .45)); if (flat) g.scale(1, .72);
    g.fillStyle = rgb(mix(fur, DARK, .22)); g.beginPath(); g.ellipse(0, 0, r, r * 1.12, 0, 0, 7); g.fill(); g.restore();
    blob(ex, ey + 2, r * .72, r * .8, DARK, .85);
    for (let i = 0; i < 190; i++) { const a = rr(-Math.PI, Math.PI), q = rr(.7, 1); hair(ex + Math.cos(a) * r * q, ey + Math.sin(a) * r * q * (flat ? .75 : 1.05), a + rr(-.4, .4), rr(3, 6), 1, mix(mix(fur, LIGHT, rr(0, .5)), DARK, rr(0, .35)), .8) }
    for (let i = 0; i < 60; i++) hair(ex - s * rr(2, 9), ey + rr(0, 9), -Math.PI / 2 + s * rr(-.1, .9), rr(7, 13), .9, mix(LIGHT, fur, rr(0, .6)), .75);
  });

  // ---- 顔の下塗り
  const jaw = roar ? 191 : 166, ck = puffed ? 9 : 0, P = new Path2D();
  P.moveTo(100, 36); P.bezierCurveTo(126, 35, 145, 52, 146, 80); P.bezierCurveTo(147, 102, 142 + ck, 112, 135 + ck, 128); P.bezierCurveTo(130 + ck, 144, 124, jaw - 6, 100, jaw);
  P.bezierCurveTo(76, jaw - 6, 70 - ck, 144, 65 - ck, 128); P.bezierCurveTo(58 - ck, 112, 53, 102, 54, 80); P.bezierCurveTo(55, 52, 74, 35, 100, 36);
  g.save(); g.clip(P); g.fillStyle = rgb(fur); g.fillRect(0, 0, 200, 212);
  const pale = mix(LIGHT, [255, 255, 255], .45), warm = mix(fur, [196, 104, 40], .45), deep = mix(fur, DARK, .62), wy = 130 + up;
  blob(100, 46, 40, 22, warm, .55); both(s => { blob(100 + s * 48, 100, 24, 52, deep, .85); blob(100 + s * 36, 62, 20, 20, deep, .3) });
  blob(86, 58, 34, 24, LIGHT, .35);                                                   // ひたいの光
  blob(99, 88 + up * .5, 11, 36, mix(fur, LIGHT, .65), .75);                          // 鼻すじ
  both(s => { blob(100 + s * 14, 96 + up * .5, 7, 26, deep, .62, s * .12); blob(100 + s * 25, 97, 14, 7, pale, .85, s * -.25); blob(100 + s * 24, 71, 13, 6, pale, .5, s * -.3); blob(100 + s * 34, 112, 15, 14, warm, .5) });
  both(s => blob(100 + s * (15 + ck * .6), wy + 2, 21 + ck, 17 + ck * .6, pale, 1));  // 口もと
  blob(100, jaw - 9, 25, 15, pale, .95); both(s => blob(100 + s * 31, jaw - 22, 13, 24, deep, .6));
  if (st == 'hold' || st == 'pounce') both(s => blob(100 + s * 20, 75, 15, 7, deep, .85, s * -.35));
  if (roar || st == 'pounce') for (let i = 0; i < 4; i++) both(s => blob(100 + s * 12, 92 + up + i * 6, 10, 1.9, deep, .75, s * .5)); // 鼻のしわ
  if (c.small) { blob(100, 62, 40, 26, LIGHT, .35); for (let i = 0; i < 26; i++) blob(rr(66, 134), rr(42, 70), rr(2, 4), rr(2, 4), deep, .7) } // 子どもの斑点
  g.restore();

  // ---- 顔の毛。下塗りの色を拾い、鼻先から外へ流す
  const img = g.getImageData(0, 0, PX, PX).data, at = (x, y) => { const i = (Math.round((y + 12) * K) * PX + Math.round((x + 12) * K)) * 4; return [img[i], img[i + 1], img[i + 2]] };
  const inside = (x, y) => g.isPointInPath(P, (x + 12) * K, (y + 12) * K);
  for (let i = 0; i < 6800; i++) {
    const x = rr(46, 154), y = rr(34, jaw + 1); if (!inside(x, y)) continue;
    const dx = x - 100, dy = y - (116 + up), near = Math.hypot(dx, dy), a = Math.atan2(dy + (dy > 0 ? 6 : 0), dx * (dy < 0 ? .75 : 1.1)) + rr(-.22, .22), v = rn();
    const col = v < .34 ? mix(at(x, y), DARK, rr(.1, .36)) : v < .72 ? mix(at(x, y), LIGHT, rr(.08, .42)) : at(x, y);
    hair(x, y, a, near < 34 ? rr(2.4, 4.5) : rr(4, 8), near < 34 ? .75 : 1, col, rr(.45, .85), rr(-.2, .2));
  }
  if (c.mane) { // 顔のふちに、たてがみがかぶさる
    maneRing(520, 43, 50, 16, 30, -Math.PI * .97, -Math.PI * .03, .62);
    both(s => { const m1 = hex(c.mane), m2 = hex(c.mane2); for (let i = 0; i < 330; i++) { const y = rr(78, jaw - 6), q = (y - 78) / 88, x = 100 + s * (49 - q * q * 20 + rr(-2, 4)); hair(x, y, s > 0 ? rr(.25, 1.1) : Math.PI - rr(.25, 1.1), rr(14, 27) * (.5 + .5 * mn), rr(1.2, 2.5), mix(mix(m2, m1, rr(.15, 1)), s > 0 ? DARK : LIGHT, rr(0, s > 0 ? .4 : .22)), .9, rr(-.3, .3)) } });
  }

  // ---- 目：琥珀色の虹彩、丸いひとみ、黒いふち、目がしらの黒い筋
  const open = { roar: .16, lose: .42, pounce: .55, hold: .72, nya: 1.5, breath: .95 }[st] || .9;
  both(s => {
    g.save(); if (c.small) { g.translate(100 + s * 24, 86); g.scale(1.42, 1.42); g.translate(-100 - s * 24, -83) } // 子どもは目が大きい
    const x = 100 + s * 24, y = 83, ix = x - s * 10, ox = x + s * 9.5, iy = y + 4, oy = y - 2.5, E = new Path2D();
    E.moveTo(ix, iy); E.quadraticCurveTo(x - s * 2, y - 9.5 * open, ox, oy); E.quadraticCurveTo(x + s * 1, y + 2 + 7 * open, ix, iy);
    g.strokeStyle = 'rgba(22,11,7,.95)'; g.lineWidth = 3.6; g.stroke(E); g.save(); g.clip(E); g.fillStyle = '#e8d9b8'; g.fillRect(x - 14, y - 14, 28, 28);
    const q = g.createRadialGradient(x, y + 2, 1, x, y, 7.6); q.addColorStop(0, '#f7cf57'); q.addColorStop(.55, '#d8912a'); q.addColorStop(.9, '#7c4312'); q.addColorStop(1, '#2d1608'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 7.6, 0, 7); g.fill();
    g.strokeStyle = 'rgba(90,45,10,.35)'; g.lineWidth = .5; for (let i = 0; i < 22; i++) { const a = i * .2856; g.beginPath(); g.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke() }
    g.fillStyle = '#120905'; g.beginPath(); g.arc(x, y, st == 'nya' ? 4.6 : 3, 0, 7); g.fill(); blob(x, y - 7 * open, 11, 5, [10, 5, 2], .75);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(x - 2.4, y - 2.2, 1.3, 0, 7); g.fill(); g.restore();
    g.strokeStyle = 'rgba(24,12,7,.95)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(ix, iy); g.quadraticCurveTo(x - s * 2, y - 9.5 * open, ox + s * 2.5, oy - .8); g.stroke();
    g.lineWidth = 2.3; g.strokeStyle = 'rgba(40,20,10,.72)'; g.beginPath(); g.moveTo(ix, iy); g.quadraticCurveTo(ix - s * 2, iy + 6, ix - s * 1.4, iy + 13); g.stroke();
    g.restore(); if (old) for (let i = 0; i < 46; i++) hair(x + rr(-11, 11), y - 11 + rr(-3, 2), -Math.PI / 2 + s * rr(.3, 1.2), rr(6, 12), 1, [248, 244, 234], .85);
  });

  // ---- 口
  const ny = 117 + up, tooth = (x, y, w, h) => { const q = g.createLinearGradient(x - w, 0, x + w, 0); q.addColorStop(0, '#fffdf2'); q.addColorStop(1, '#cdbb8e'); g.fillStyle = q; g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * .5, y + h * .7, x, y + h); g.quadraticCurveTo(x + w * .7, y + h * .6, x + w, y); g.fill() };
  if (roar) {
    const M = new Path2D(); M.moveTo(73, 133); M.quadraticCurveTo(100, 122, 127, 133); M.bezierCurveTo(129, 156, 120, 178, 100, 180); M.bezierCurveTo(80, 178, 71, 156, 73, 133);
    g.strokeStyle = 'rgba(28,12,8,.95)'; g.lineWidth = 3.2; g.stroke(M); g.save(); g.clip(M); const q = g.createLinearGradient(0, 126, 0, 182); q.addColorStop(0, '#1b0505'); q.addColorStop(.55, '#4d0f10'); q.addColorStop(1, '#8c2f2c'); g.fillStyle = q; g.fillRect(60, 120, 80, 64);
    blob(100, 167, 17, 18, [214, 104, 100], 1); blob(96, 162, 8, 9, [246, 170, 160], .7); g.strokeStyle = 'rgba(110,30,32,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(100, 154); g.lineTo(100, 176); g.stroke();
    for (let i = -2; i <= 2; i++) tooth(100 + i * 4.2, 129, 2, 4.5); tooth(84, 130, 4.2, 19); tooth(116, 130, 4.2, 19); tooth(87, 177, 3.4, -13); tooth(113, 177, 3.4, -13); for (let i = -2; i <= 2; i++) tooth(100 + i * 3.6, 178, 1.6, -4); g.restore();
    both(s => { blob(100 + s * 14, 127, 17, 10, pale, 1); for (let i = 0; i < 170; i++) { const x = 100 + s * rr(1, 28), y = 126 + rr(-6, 5) + Math.abs(x - 100) * .12; hair(x, y, Math.PI / 2 - s * rr(.2, 1), rr(3, 6), .9, mix(pale, fur, rr(0, .45)), .8) } });
  } else {
    const dy = 12, my = ny + 9, w = st == 'nya' || puffed ? 9 : 21; g.strokeStyle = 'rgba(34,16,10,.9)'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(100, ny + 6); g.lineTo(100, my + 5); g.stroke();
    if (st == 'nya' || puffed) { g.fillStyle = '#3a0c0c'; g.beginPath(); g.ellipse(100, my + 11, st == 'nya' ? 7 : 5, st == 'nya' ? 8 : 5, 0, 0, 7); g.fill(); g.stroke(); blob(100, my + 14, 5, 4, [214, 104, 100], .9) }
    if (st == 'pounce') { g.fillStyle = '#2b0808'; g.beginPath(); g.moveTo(76, my + 8); g.quadraticCurveTo(100, my, 124, my + 8); g.quadraticCurveTo(118, my + 22, 100, my + 20); g.quadraticCurveTo(82, my + 22, 76, my + 8); g.fill(); g.stroke(); tooth(85, my + 5, 3.2, 12); tooth(115, my + 5, 3.2, 12); for (let i = -2; i <= 2; i++) tooth(100 + i * 4, my + 4, 1.8, 4); tooth(90, my + 20, 2.4, -8); tooth(110, my + 20, 2.4, -8) }
    else both(s => { g.lineWidth = 2; g.beginPath(); g.moveTo(100, my + 5); g.bezierCurveTo(100 + s * 6, my + (st == 'lose' ? 5 : dy), 100 + s * w * .7, my + (st == 'lose' ? 6 : dy), 100 + s * w, my + (st == 'lose' ? 13 : 6)); g.stroke(); blob(100 + s * 13, my + 13, 13, 4, deep, .5) });
  }
  // ---- 鼻：しめった革の質感
  const N = new Path2D(); N.moveTo(100, ny - 6); N.bezierCurveTo(107, ny - 7, 114, ny - 6, 115, ny - 2); N.bezierCurveTo(115, ny + 4, 106, ny + 8, 100, ny + 10); N.bezierCurveTo(94, ny + 8, 85, ny + 4, 85, ny - 2); N.bezierCurveTo(86, ny - 6, 93, ny - 7, 100, ny - 6);
  { const q = g.createLinearGradient(0, ny - 7, 0, ny + 10); q.addColorStop(0, '#8a5548'); q.addColorStop(.45, '#5c322b'); q.addColorStop(1, '#1f0f0c'); g.fillStyle = q; g.fill(N); g.strokeStyle = 'rgba(24,10,8,.8)'; g.lineWidth = 1; g.stroke(N) }
  g.save(); g.clip(N); for (let i = 0; i < 130; i++) { g.fillStyle = rn() < .5 ? 'rgba(20,8,6,.28)' : 'rgba(225,170,150,.2)'; g.beginPath(); g.arc(rr(85, 115), rr(ny - 7, ny + 9), rr(.4, .9), 0, 7); g.fill() } blob(95, ny - 3, 8, 2.6, [255, 232, 220], .75); g.restore();
  both(s => { g.fillStyle = '#120605'; g.beginPath(); g.ellipse(100 + s * 8.2, ny + 1.4, 3.9, 2.3, s * -.45, 0, 7); g.fill() });
  // ---- ひげ
  both(s => {
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const x = 100 + s * (13 + k * 4.6 + r % 2 * 1.5 + ck * .5), y = wy - 4 + r * 4 + k * .4; g.fillStyle = 'rgba(40,20,12,.75)'; g.beginPath(); g.arc(x, y, .85, 0, 7); g.fill();
      if (k > 0) { const L = rr(28, 46); g.strokeStyle = 'rgba(255,252,240,.8)'; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + s * L * .6, y - 3 + r * 2, x + s * L, y + 3 + r * 5); g.stroke() }
    }
  });
  if (old) for (let i = 0; i < 240; i++) hair(100 + rr(-13, 13), jaw - 6 + rr(-5, 3), Math.PI / 2 + rr(-.25, .25), rr(12, 25), 1.2, mix([250, 247, 240], [170, 160, 145], rn()), .85);
  return furCache[key] = cv.toDataURL('image/webp', .9);
}
