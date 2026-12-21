// 野原を走る動物と、木や岩の絵。下塗りのあと毛を重ねるのは fur.js と同じやり方
// 絵の大きさは 170×130（地面は y=118）。右向きに描き、左は反転して使う
const SPR = {}, SW = 170, SH = 130, SZ = 1.7;
const KIND = {
  lion: { L: 54, H: 25, leg: 36, neck: [17, -9], head: 14, sn: 11, tail: 1, z: 1 },
  hyena: { L: 44, H: 22, leg: 34, neck: [16, -9], head: 11, sn: 12, col: '#a58a5e', slope: 9, spots: 1, ear: 1.3, tail: .5, dark: '#2c1f17', z: .86 },
  leopard: { L: 52, H: 21, leg: 29, neck: [15, -7], head: 11, sn: 9, col: '#dba652', rose: 1, tail: 1.15 },
  cheetah: { L: 50, H: 18, leg: 38, neck: [16, -10], head: 9, sn: 8, col: '#e6bb6c', spots: 1, tail: 1.1, thin: .75, tear: 1 },
  buffalo: { L: 58, H: 33, leg: 31, neck: [18, -5], head: 13, sn: 14, col: '#5a4b42', horn: 'b', tail: .8, thin: 1.15 },
  gazelle: { L: 40, H: 17, leg: 40, neck: [12, -24], head: 8, sn: 9, col: '#c98a45', white: 1, thin: .6, horn: 'g', tail: .3, band: 1, z: .78 },
  zebra: { L: 52, H: 25, leg: 40, neck: [19, -22], head: 10, sn: 15, col: '#ece7da', stripe: 1, crest: 1, tail: .8, thin: .8, z: .95 },
  gnu: { L: 50, H: 27, leg: 38, neck: [18, -10], head: 11, sn: 17, col: '#6f6257', horn: 'c', crest: 1, tail: .9, beard: 1, thin: .75, z: .98 },
  elephant: { L: 64, H: 40, leg: 36, neck: [18, -10], head: 22, sn: 4, col: '#8d857c', trunk: 1, big: 1, tail: .6, thin: 1.9, z: 1.75 },
  giraffe: { L: 42, H: 24, leg: 50, neck: [22, -44], head: 9, sn: 13, col: '#e0b36a', patch: 1, horn: 'o', tail: .7, thin: .8, slope: 8, z: 1.9 },
  warthog: { L: 44, H: 24, leg: 22, neck: [16, -2], head: 14, sn: 17, col: '#7d6655', tusk: 1, crest: 1, tail: .7, thin: .8, z: .8 }
};
// who: 'lion:キャラ名' か KIND の名前。fr: 0〜5 走る, 'i' 立つ, 'a' とびかかる
function sprite(who, fr) {
  if (ODD[who]) { const k = who + fr; return SPR[k] || (SPR[k] = ODD[who](fr)) }
  const ch = who.startsWith('lion:') ? CH[who.slice(5)] : null, key = who + fr + (ch ? ch.fur + ch.mane + (ch.mn ?? '') + (ch.acc || '') : ''); if (SPR[key]) return SPR[key]; // 代替わりで見た目が変わる
  const o = ch ? { ...KIND.lion, col: ch.fur } : KIND[who];
  const cv = document.createElement('canvas'); cv.width = SW * SZ; cv.height = SH * SZ; const g = cv.getContext('2d', { willReadFrequently: true }); g.scale(SZ, SZ); g.lineCap = g.lineJoin = 'round';
  let sd = 99; for (const c of who) sd = (sd * 31 + c.charCodeAt()) >>> 0; const rn = () => (sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296, rr = (a, b) => a + rn() * (b - a);
  const base = hex(o.col), far = mix(base, DARK, .42), deep = mix(base, DARK, .5), pale = mix(base, [255, 248, 232], .65), air = fr == 'a', run = typeof fr == 'number', p = run ? fr / 6 * Math.PI * 2 : 0;
  const gy = 118, bob = run ? Math.sin(p * 2) * 2 : 0, by = gy - o.leg - o.H * .42 + bob - (air ? 8 : 0), bx = o.trunk ? 66 : 74, sl = o.slope || 0, L = o.L / 2, th = (o.thin || 1) * 1, tilt = air ? -.1 : run ? Math.sin(p) * .05 : 0;
  g.translate(bx, by); g.rotate(tilt); g.translate(-bx, -by);
  // 脚：付け根→ひざ→足先
  const leg = (x, y, ph, col, hind) => {
    const sw = air ? (hind ? -24 : 28) : run ? Math.sin(p + ph) * (o.big ? 9 : 21) : 0, up = run ? Math.max(0, Math.cos(p + ph)) * (o.big ? 4 : 10) : air ? (hind ? 8 : 18) : 0, fy = gy - 3 - up - tilt * (x - bx), fx = x + sw, kx = (x + fx) / 2 + (hind ? -5 : 4), ky = y + (fy - y) * .52;
    g.strokeStyle = rgb(col); g.lineWidth = 11 * th; g.beginPath(); g.moveTo(x, y); g.lineTo(kx, ky); g.stroke(); g.lineWidth = 7.4 * th; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx - (hind ? 2 : 0), fy); g.stroke(); g.lineWidth = 6.6 * th; g.strokeStyle = rgb(o.horn || o.stripe ? mix(col, DARK, .7) : mix(col, pale, .1)); g.beginPath(); g.moveTo(fx - 1, fy); g.lineTo(fx + 4, fy + .6); g.stroke();
  };
  const hx = bx - L + 4, sx = bx + L - 5; leg(hx + 5, by + 6 + sl, 2.2, far, 1); leg(sx - 4, by + 7, .9, far);
  // しっぽ
  const tw = run ? Math.sin(p) * 8 : 2, tx = hx - 8, ty = by - 4 + sl; g.strokeStyle = rgb(deep); g.lineWidth = ch ? 3.6 : 3; g.beginPath(); g.moveTo(tx + 4, ty); g.quadraticCurveTo(tx - 20 * o.tail, ty - 2 + tw, tx - 27 * o.tail, ty + 22 * o.tail + tw); g.stroke(); if (o.tail > .5 && !o.big) { g.fillStyle = rgb(mix(base, DARK, .78)); g.beginPath(); g.ellipse(tx - 28 * o.tail, ty + 25 * o.tail + tw, 4.5, 7, .3, 0, 7); g.fill() }
  // 胴：肩が厚く、腹がしまる
  g.fillStyle = rgb(base); g.beginPath(); g.moveTo(hx - 10, by + 2 + sl); g.bezierCurveTo(hx - 10, by - o.H * .62 + sl, bx - 8, by - o.H * .42 + sl * .5, bx + 6, by - o.H * .5); g.bezierCurveTo(sx - 2, by - o.H * .68, sx + 15, by - o.H * .42, sx + 13, by + 3); g.bezierCurveTo(sx + 10, by + o.H * .62, bx + 12, by + o.H * .52, bx - 6, by + o.H * .36 + sl * .4); g.bezierCurveTo(hx + 10, by + o.H * .52 + sl, hx - 8, by + o.H * .6 + sl, hx - 10, by + 2 + sl); g.fill();
  leg(hx + 2, by + 5 + sl, 1.4, base, 1); leg(sx + 2, by + 6, 0, base);
  // 首と頭
  const nx = sx + o.neck[0] + (air ? 5 : 0), nyy = by + o.neck[1] + (run ? Math.sin(p + 1) * 1.6 : 0); g.strokeStyle = rgb(base); g.lineWidth = Math.max(o.head * 1.35, 13); g.beginPath(); g.moveTo(sx + 2, by - 2); g.lineTo(nx - 1, nyy); g.stroke(); if (o.patch) { g.lineWidth = 17; g.beginPath(); g.moveTo(sx, by); g.lineTo(sx + 8, by - 18); g.stroke() }
  if (ch && !ch.mane) { g.lineWidth = 19; g.beginPath(); g.moveTo(sx + 2, by - 1); g.lineTo(nx - 3, nyy + 1); g.stroke() }
  const head = () => {
    const r = o.head, fx = nx + r * .7, fy = nyy + (o.big ? 2 : r * .2); g.fillStyle = rgb(base); g.beginPath(); g.ellipse(nx, nyy, r, r * .92, .15, 0, 7); g.fill(); g.strokeStyle = rgb(base); g.lineWidth = r * 1.05; g.beginPath(); g.moveTo(nx + 2, nyy + r * .25); g.lineTo(nx + r * .35 + o.sn * .75, nyy + r * .45 + (o.horn || o.stripe || o.tusk ? o.sn * .55 : 0)); g.stroke();
    if (ch || o.spots) { g.fillStyle = rgb(pale); g.beginPath(); g.ellipse(nx + r * .6 + o.sn * .5, nyy + r * .62, o.sn * .62, r * .36, .1, 0, 7); g.fill() }
  };
  if (!ch || !ch.mane) head();
  // 下の影と上の光、もよう
  g.globalCompositeOperation = 'source-atop';
  const sh = g.createLinearGradient(0, by - o.H * .8, 0, by + o.H * .75); sh.addColorStop(0, rgb(LIGHT, .42)); sh.addColorStop(.35, rgb(LIGHT, 0)); sh.addColorStop(.62, rgb(DARK, 0)); sh.addColorStop(1, rgb(DARK, .42)); g.fillStyle = sh; g.fillRect(0, by - o.H * 1.2, SW, o.H * 2.2);
  if (o.white) { g.fillStyle = 'rgba(255,250,238,.95)'; g.beginPath(); g.ellipse(bx + 2, by + o.H * .55, o.L * .5, o.H * .33, 0, 0, 7); g.fill() } if (o.band) { g.strokeStyle = 'rgba(48,26,14,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(hx, by + 4); g.quadraticCurveTo(bx, by + 7, sx + 5, by + 2); g.stroke() }
  if (o.rose) for (let i = 0; i < 64; i++) { const x = rr(hx - 10, nx - 2), y = rr(by - 13, by + 15), q = rr(1.8, 2.9); g.strokeStyle = 'rgba(38,22,14,.85)'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, q, rr(0, 3), rr(4, 6.6)); g.stroke(); g.fillStyle = 'rgba(150,88,34,.55)'; g.beginPath(); g.arc(x, y, q * .7, 0, 7); g.fill() }
  if (o.spots) for (let i = 0; i < 46; i++) { g.fillStyle = 'rgba(52,34,22,.7)'; g.beginPath(); g.ellipse(rr(hx - 8, sx + 8), rr(by - 12 + sl * .5, by + 14), rr(1.2, 2.7), rr(1, 2), rr(0, 3), 0, 7); g.fill() }
  if (o.stripe) { g.strokeStyle = '#1d1a19'; for (let i = 0; i < 13; i++) { const x = hx - 8 + i * 5.2; g.lineWidth = rr(2, 3); g.beginPath(); g.moveTo(x + 2, by - 18); g.quadraticCurveTo(x - 3, by, x + 3, by + 18); g.stroke() } for (let i = 0; i < 6; i++) { const q = i / 6, x = sx + 4 + (nx - sx - 4) * q, y = by - 4 + (nyy - by + 4) * q; g.lineWidth = 2.3; g.beginPath(); g.moveTo(x - 10, y - 3); g.lineTo(x + 9, y + 5); g.stroke() } for (let i = 0; i < 4; i++) for (const x of [hx + 2, sx + 2]) { g.lineWidth = 1.9; g.beginPath(); g.moveTo(x - 10, by + 17 + i * 6); g.lineTo(x + 10, by + 18 + i * 6); g.stroke() } }
  if (o.patch) { g.fillStyle = 'rgba(128,66,26,.88)'; const pt = (x, y, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * 1.047 + rr(-.2, .2); g.lineTo(x + Math.cos(a) * r * rr(.8, 1.15), y + Math.sin(a) * r * rr(.8, 1.15)) } g.fill() }; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) pt(hx - 6 + i * 10 + j % 2 * 5, by - 12 + j * 9, 4.4); for (let i = 0; i < 8; i++) for (const s of [-4, 4]) pt(sx + 3 + (nx - sx - 3) * i / 8 + s, by - 8 + (nyy - by + 8) * i / 8, 3.2) }
  if (o.dark) { g.fillStyle = 'rgba(40,26,18,.5)'; g.fillRect(0, gy - 16, SW, 20) }
  g.globalCompositeOperation = 'source-over';
  const mn = ch && ch.mn != null ? .5 + .5 * ch.mn : 1;
  const maneHair = (n, m1, m2) => { for (let i = 0; i < n; i++) { const a = rr(-Math.PI, Math.PI), q = Math.sqrt(rn()), x = nx - 6 + Math.cos(a) * 13 * q, y = nyy + 3 + Math.sin(a) * 15 * q, dir = Math.atan2(y - nyy + 7, x - nx - 12) + rr(-.3, .3); blade(g, x, y, dir, rr(8, 18) * mn, rr(1.3, 2.8), mix(mix(m2, m1, rr(.1, 1)), Math.sin(a) > .2 ? DARK : LIGHT, rr(0, .33)), .95) } };
  if (ch && ch.mane) { const m1 = hex(ch.mane), m2 = hex(ch.mane2); g.fillStyle = rgb(mix(m2, DARK, .35)); g.beginPath(); g.ellipse(nx - 6, nyy + 4, 18 * mn, 21 * mn, 0, 0, 7); g.fill(); maneHair(430, m1, m2); head(); for (let i = 0; i < 90; i++) blade(g, nx - rr(4, 13), nyy + rr(-14, 12), Math.PI + rr(-.9, .9), rr(7, 14) * mn, rr(1.2, 2.3), mix(m2, m1, rr(.3, 1)), .95) }
  if (o.crest) for (let i = 0; i < 60; i++) { const q = rn(); blade(g, sx - 2 + (nx - sx - 2) * q - 4, by - o.H * .5 + (nyy - o.head * .7 - by + o.H * .5) * q, -Math.PI / 2 - .7 + rr(-.3, .3), rr(5, 10), 1.6, mix(DARK, base, o.stripe ? rr(0, .7) : rr(0, .3)), .95) }
  // 毛並み
  const im = g.getImageData(0, 0, cv.width, cv.height).data; g.setTransform(SZ, 0, 0, SZ, 0, 0);
  for (let i = 0; i < (o.big ? 1500 : 2600); i++) { const x = rr(4, SW - 4), y = rr(4, SH - 2), k = ((y * SZ | 0) * cv.width + (x * SZ | 0)) * 4; if (im[k + 3] < 250) continue; const v = rn(); blade(g, x, y, Math.PI + rr(-.35, .35) + (y > by + o.H * .5 ? -1.2 : 0), o.big ? rr(1, 2.5) : rr(2.2, 4.6), .9, mix([im[k], im[k + 1], im[k + 2]], v < .5 ? DARK : LIGHT, rr(.06, .3)), .7) }
  g.translate(bx, by); g.rotate(tilt); g.translate(-bx, -by);
  // 耳・目・鼻・角
  const r = o.head; if (o.big) { g.fillStyle = rgb(mix(base, DARK, .2)); g.beginPath(); g.ellipse(nx - 10, nyy + 2, 15, 22, .2, 0, 7); g.fill(); g.strokeStyle = rgb(deep); g.lineWidth = 1.4; g.stroke(); g.strokeStyle = rgb(base); g.lineWidth = 10; g.beginPath(); g.moveTo(nx + 16, nyy + 4); g.quadraticCurveTo(nx + 32, nyy + 26, nx + 24, nyy + 56); g.stroke(); g.strokeStyle = rgb(deep, .5); g.lineWidth = 1; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(nx + 19 + i * .9, nyy + 14 + i * 4.6); g.lineTo(nx + 30 - i * .2, nyy + 12 + i * 4.6); g.stroke() } g.strokeStyle = '#f5ecd6'; g.lineWidth = 4; g.beginPath(); g.moveTo(nx + 13, nyy + 15); g.quadraticCurveTo(nx + 24, nyy + 28, nx + 36, nyy + 22); g.stroke() }
  else { const e = o.ear || (o.horn || o.stripe ? 1.2 : 1), flat = air ? -.7 : 0; g.save(); g.translate(nx - r * .35, nyy - r * .85); g.rotate(-.35 + flat); g.fillStyle = rgb(mix(base, DARK, .3)); g.beginPath(); g.ellipse(0, 0, 4.4 * e, (o.horn || o.stripe ? 7 : 5.4) * e, 0, 0, 7); g.fill(); g.fillStyle = rgb(mix(base, DARK, .75)); g.beginPath(); g.ellipse(.8, .6, 2.2 * e, 3.4 * e, 0, 0, 7); g.fill(); g.restore() }
  const dn = o.horn || o.stripe || o.tusk ? o.sn * .55 : 0; if (o.horn == 'g') { g.strokeStyle = '#2b1e18'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(nx, nyy - r * .8); g.quadraticCurveTo(nx - 8, nyy - 22, nx + 1, nyy - 31); g.stroke() } if (o.horn == 'c') { g.strokeStyle = '#2b1e18'; g.lineWidth = 4; g.beginPath(); g.moveTo(nx - 2, nyy - 9); g.quadraticCurveTo(nx + 15, nyy - 4, nx + 11, nyy - 20); g.stroke() } if (o.horn == 'b') { g.strokeStyle = '#2e2622'; g.lineWidth = 8; g.beginPath(); g.moveTo(nx - 8, nyy - 10); g.quadraticCurveTo(nx + 2, nyy - 14, nx + 9, nyy - 8); g.stroke(); g.strokeStyle = '#4d423b'; g.lineWidth = 5; g.beginPath(); g.moveTo(nx + 7, nyy - 8); g.quadraticCurveTo(nx + 22, nyy - 2, nx + 20, nyy - 20); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(nx - 8, nyy - 10); g.quadraticCurveTo(nx - 20, nyy - 6, nx - 16, nyy - 23); g.stroke() } if (o.horn == 'o') { g.strokeStyle = '#5a3317'; g.lineWidth = 3; g.beginPath(); g.moveTo(nx + 1, nyy - 8); g.lineTo(nx, nyy - 15); g.stroke() }
  if (o.beard) for (let i = 0; i < 30; i++) blade(g, sx + rr(6, 18), nyy + rr(6, 12), Math.PI / 2 + rr(-.3, .3), rr(6, 12), 1.5, mix(DARK, base, rr(0, .5)), .9);
  if (!o.big) { g.fillStyle = '#1a0d0a'; g.beginPath(); g.ellipse(nx + r * .5 + o.sn * .98, nyy + r * .3 + dn * .95, 2.9, 2.3, .3, 0, 7); g.fill(); g.strokeStyle = 'rgba(30,14,8,.8)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(nx + r * .5 + o.sn * .9, nyy + r * .72 + dn); g.lineTo(nx + r * .5 + 1, nyy + r * .72 + dn * .6); g.stroke() }
  if (o.tear) { g.strokeStyle = 'rgba(30,16,10,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(nx + r * .5, nyy); g.quadraticCurveTo(nx + r * .7, nyy + 4, nx + r * .8, nyy + 7); g.stroke() }
  if (o.tusk) { g.strokeStyle = '#f5ecd6'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(nx + 17, nyy + 15); g.quadraticCurveTo(nx + 25, nyy + 12, nx + 20, nyy + 5); g.stroke() }
  if (air && ch) { g.fillStyle = '#4a0f10'; g.beginPath(); g.moveTo(nx + r * .5, nyy + r * .55); g.lineTo(nx + r * .5 + o.sn, nyy + r * .55); g.lineTo(nx + r * .4 + o.sn * .7, nyy + r * 1.25); g.fill(); g.fillStyle = '#fff8e4'; g.beginPath(); g.moveTo(nx + r * .4 + o.sn * .75, nyy + r * .55); g.lineTo(nx + r * .4 + o.sn, nyy + r * .55); g.lineTo(nx + r * .4 + o.sn * .86, nyy + r * .95); g.fill() }
  const ex = nx + r * .42, ey = nyy - r * .18; g.fillStyle = '#1a0d08'; g.beginPath(); g.ellipse(ex, ey, 2.7, 2.2, .3, 0, 7); g.fill(); if (ch) { g.fillStyle = '#e9ab34'; g.beginPath(); g.arc(ex, ey, 1.6, 0, 7); g.fill(); g.fillStyle = '#120905'; g.beginPath(); g.arc(ex + .3, ey, .8, 0, 7); g.fill() } g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - .6, ey - .7, .6, 0, 7); g.fill();
  if (ch && ch.acc == 'flower') { for (let i = 0; i < 5; i++) { g.fillStyle = '#e8425a'; g.beginPath(); g.arc(nx - 5 + Math.cos(i * 1.257) * 3.4, nyy - 13 + Math.sin(i * 1.257) * 3.4, 2.6, 0, 7); g.fill() } g.fillStyle = '#ffe27a'; g.beginPath(); g.arc(nx - 5, nyy - 13, 2, 0, 7); g.fill() }
  if (who == 'lion:me' || ch && ch === CH.me) {
    const band = (col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(nx - 13, nyy + 3); g.quadraticCurveTo(nx - 5, nyy + 17, nx + 6, nyy + 10); g.stroke() };
    if (ch.acc == 'scarf') band('#3a6fb5', 6); if (ch.acc == 'chain') { g.setLineDash([4, 2]); band('#ffd21f', 4); g.setLineDash([]) } if (ch.acc == 'pearl') { g.setLineDash([.1, 5]); band('#fff', 4.6); g.setLineDash([]) }
    if (ch.acc == 'leaf') { g.fillStyle = '#6cb545'; for (const a of [-.9, .2]) { g.beginPath(); g.ellipse(nx - 4 + a * 5, nyy - 15, 3.4, 8, a, 0, 7); g.fill() } }
  }
  if (ch && ch.acc == 'crown') { g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(nx - 9, nyy - 10); g.lineTo(nx - 11, nyy - 20); g.lineTo(nx - 5, nyy - 15); g.lineTo(nx - 1, nyy - 23); g.lineTo(nx + 3, nyy - 15); g.lineTo(nx + 8, nyy - 20); g.lineTo(nx + 6, nyy - 10); g.fill() }
  // 読み取り用の紙は描くたびに転送されて遅いので、ふつうの紙に写して使う
  const out = document.createElement('canvas'); out.width = cv.width; out.height = cv.height; out.getContext('2d').drawImage(cv, 0, 0); return SPR[key] = out;
}
function blade(g, x, y, a, len, w, col, al) { const c = Math.cos(a), s = Math.sin(a); g.fillStyle = rgb(col, al); g.beginPath(); g.moveTo(x - s * w / 2, y + c * w / 2); g.lineTo(x + c * len, y + s * len); g.lineTo(x + s * w / 2, y - c * w / 2); g.fill() }

// ---- 地面の模様と、木・岩・しげみ
const GND = { sv: ['#c99a45', '#a97a30', '#e0bb68'], wt: ['#7f9a4a', '#5d7a35', '#a8bd63'], fo: ['#4f7034', '#38562a', '#769449'], mt: ['#9a8a63', '#776947', '#bcae80'], ds: ['#dcae66', '#c08f48', '#f0cc8c'], co: ['#d9c08a', '#b89e64', '#eed9a9'] };
function ground(b) {
  const key = 'gnd' + b; if (SPR[key]) return SPR[key]; const N = 640, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), [a, d, l] = GND[b].map(hex); g.fillStyle = rgb(a); g.fillRect(0, 0, N, N);
  const wrap = (x, y, r, f) => { for (const ox of [0, -N, N]) for (const oy of [0, -N, N]) if (x + ox > -r && x + ox < N + r && y + oy > -r && y + oy < N + r) f(x + ox, y + oy) };
  for (let i = 0; i < 46; i++) { const r = rnd(50, 140), c = Math.random() < .5 ? d : l; wrap(rnd(0, N), rnd(0, N), r, (x, y) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, rgb(c, .34)); q.addColorStop(1, rgb(c, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) }) }
  for (let i = 0; i < 5200; i++) { g.fillStyle = rgb(mix(Math.random() < .5 ? d : l, DARK, rnd(0, .3)), rnd(.2, .6)); g.fillRect(rnd(0, N), rnd(0, N), rnd(.8, 2.6), rnd(.7, 1.6)) }
  const tufts = { sv: 330, wt: 420, fo: 460, mt: 160, ds: 45, co: 70 }[b]; for (let i = 0; i < tufts; i++) { const x = rnd(8, N - 8), y = rnd(18, N - 4); for (let k = 0; k < 8; k++) blade(g, x + rnd(-5, 5), y, -Math.PI / 2 + rnd(-.6, .6), rnd(6, 15), 1.7, mix(Math.random() < .6 ? d : l, Math.random() < .3 ? DARK : LIGHT, rnd(0, .3)), .9) }
  if (b == 'mt' || b == 'ds' || b == 'co') for (let i = 0; i < 70; i++) { const x = rnd(6, N - 6), y = rnd(6, N - 6), r = rnd(2, 5); g.fillStyle = rgb(mix(d, DARK, .4), .6); g.beginPath(); g.ellipse(x + 1, y + 1.5, r, r * .6, 0, 0, 7); g.fill(); g.fillStyle = rgb(mix(l, DARK, rnd(.05, .25))); g.beginPath(); g.ellipse(x, y, r, r * .65, 0, 0, 7); g.fill() }
  return SPR[key] = cv;
}
// 200×220、根もとは (100,205)
function prop(k, b, v) {
  const key = k + b + v; if (SPR[key]) return SPR[key]; const cv = document.createElement('canvas'); cv.width = 200 * SZ; cv.height = 220 * SZ; const g = cv.getContext('2d'); g.scale(SZ, SZ); g.lineCap = 'round';
  const leafs = (cx, cy, rx, ry, n, c1, c2, sz = 5) => { for (let i = 0; i < n; i++) { const a = rnd(0, 6.3), q = Math.sqrt(Math.random()), x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q, t = (y - cy + ry) / ry / 2; g.fillStyle = rgb(mix(mix(c1, c2, t + rnd(-.2, .2)), t < .4 ? LIGHT : DARK, rnd(0, .28)), .95); g.beginPath(); g.ellipse(x, y, rnd(sz * .5, sz), rnd(sz * .3, sz * .6), rnd(0, 3), 0, 7); g.fill() } };
  const bark = (pts, w0, w1) => { for (let s = -1; s <= 1; s += .12) { g.strokeStyle = rgb(mix([122, 88, 58], s < 0 ? LIGHT : DARK, Math.abs(s) * .5 + rnd(0, .12))); g.lineWidth = 2; g.beginPath(); pts.forEach(([x, y], i) => { const w = w0 + (w1 - w0) * i / (pts.length - 1); g.lineTo(x + s * w / 2, y) }); g.stroke() } };
  if (k == 'tree') {
    if (b == 'ds' && v) { for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * .22; for (let j = 0; j < 16; j++) blade(g, 100 + Math.cos(a) * j * 2.4, 203 + Math.sin(a) * j * 2.8, a + (j % 2 ? .5 : -.5), 11, 2, mix([96, 120, 62], j > 8 ? LIGHT : DARK, .3), 1) } }
    else if (b == 'co' || b == 'ds') { bark([[100, 205], [103, 160], [109, 115], [118, 72]], 12, 7); for (let i = 0; i < 9; i++) { const a = -2.9 + i * .33; let x = 118, y = 70; for (let j = 0; j < 20; j++) { const q = a + j * .045 * (Math.cos(a) < 0 ? -1 : 1); x += Math.cos(q) * 3.4; y += Math.sin(q) * 3.4 + j * .12; for (const s of [-1, 1]) blade(g, x, y, q + s * .9, 15 - j * .4, 2, mix([70, 112, 48], s < 0 ? LIGHT : DARK, .28), 1) } } }
    else if (b == 'fo') { bark([[100, 205], [99, 130], [101, 90]], 20, 13); leafs(100, 78, 70, 58, 1500, [104, 146, 62], [26, 58, 30], 7) }
    else { bark([[100, 205], [98, 160], [86, 120], [64, 88]], 13, 6); bark([[100, 180], [108, 135], [128, 92]], 9, 5); bark([[97, 160], [102, 120], [100, 84]], 7, 4); leafs(58, 82, 44, 13, 480, [150, 158, 74], [66, 84, 36]); leafs(136, 84, 48, 13, 500, [150, 158, 74], [66, 84, 36]); leafs(98, 68, 62, 16, 800, [166, 172, 84], [72, 92, 40]) }
  } else if (k == 'rock') {
    const q = g.createLinearGradient(60, 150, 140, 208); q.addColorStop(0, '#d3bfa2'); q.addColorStop(.5, '#94806a'); q.addColorStop(1, '#45382e'); g.fillStyle = q; g.beginPath(); g.moveTo(62, 204); g.lineTo(68, 172); g.lineTo(88, 156 - v * 5); g.lineTo(114, 160); g.lineTo(134, 178); g.lineTo(140, 204); g.quadraticCurveTo(100, 213, 62, 204); g.fill(); g.save(); g.clip(); for (let i = 0; i < 700; i++) { g.fillStyle = rgb(Math.random() < .5 ? DARK : LIGHT, rnd(.05, .24)); g.beginPath(); g.ellipse(rnd(60, 142), rnd(148, 210), rnd(.7, 3.2), rnd(.5, 1.7), rnd(0, 3), 0, 7); g.fill() } g.strokeStyle = 'rgba(40,26,18,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(90, 157); g.lineTo(98, 180); g.lineTo(92, 206); g.moveTo(98, 180); g.lineTo(120, 190); g.stroke(); g.restore();
  } else { const c = b == 'ds' ? [[176, 150, 86], [96, 78, 42]] : [[134, 156, 70], [46, 68, 30]]; leafs(100, 182, 34, 22, 520, ...c, 6) }
  return SPR[key] = cv;
}

// ---- 4本足の型にはまらない相手。どれも右向き、地面は y=118
const paper = f => { const c = document.createElement('canvas'); c.width = SW * SZ; c.height = SH * SZ; const g = c.getContext('2d'); g.scale(SZ, SZ); g.lineCap = g.lineJoin = 'round'; f(g); return c };
const grad = (g, y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q };
const ODD = {
  croc: fr => paper(g => {
    const run = typeof fr == 'number', p = run ? fr / 6 * 6.28 : 0, o = fr == 'a' ? 1 : 0, w = Math.sin(p) * 4; g.strokeStyle = '#3f4a2c'; g.lineWidth = 8; for (const [x, k] of [[58, 0], [100, 3]]) { const s = Math.sin(p + k) * 7; g.beginPath(); g.moveTo(x, 104); g.lineTo(x - 7 + s, 115); g.lineTo(x + s, 116); g.stroke() }
    g.fillStyle = grad(g, 84, 116, '#8c9658', '#5d6a3a', '#c9c08c'); g.beginPath(); g.moveTo(4, 108 + w); g.quadraticCurveTo(34, 92, 62, 89); g.quadraticCurveTo(92, 84, 112, 93); g.lineTo(118, 108); g.quadraticCurveTo(80, 119, 50, 112); g.quadraticCurveTo(26, 108, 4, 108 + w); g.fill();
    const jaw = (a, up) => { g.save(); g.translate(112, 101); g.rotate(a); g.fillStyle = up ? grad(g, -12, 4, '#8c9658', '#59663a') : '#b9b07c'; g.beginPath(); if (up) { g.moveTo(-6, 2); g.lineTo(-6, -10); g.quadraticCurveTo(4, -15, 13, -8); g.lineTo(44, -5); g.quadraticCurveTo(51, -2, 48, 2) } else { g.moveTo(-6, 0); g.lineTo(46, 0); g.quadraticCurveTo(48, 5, 40, 6); g.lineTo(-4, 9) } g.fill(); g.fillStyle = '#fffbe8'; for (let i = 0; i < 9; i++) { const x = 8 + i * 4.4; g.beginPath(); g.moveTo(x, up ? 1 : 1); g.lineTo(x + 2, up ? 6 : -4); g.lineTo(x + 4, 1); g.fill() } g.restore() };
    if (o) { g.fillStyle = '#7a2220'; g.beginPath(); g.moveTo(108, 101); g.lineTo(146, 82); g.lineTo(148, 110); g.fill() } jaw(o ? .12 : .03, 0); jaw(o ? -.5 : 0, 1);
    g.fillStyle = '#4b5730'; for (let i = 0; i < 13; i++) { const x = 18 + i * 7.4, y = 101 - Math.sin(i / 12 * 2.2) * 14 + (i < 3 ? w * .5 : 0); g.beginPath(); g.moveTo(x - 4, y + 2); g.lineTo(x, y - 5); g.lineTo(x + 4, y + 2); g.fill() } g.save(); g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 420; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(30,38,16,.28)' : 'rgba(220,225,170,.22)'; g.fillRect(rnd(4, 120), rnd(86, 112), rnd(1, 3.4), rnd(1, 2)) } g.restore();
    const ey = o ? 85 : 90; g.fillStyle = '#e8c84a'; g.beginPath(); g.arc(o ? 113 : 117, ey, 3.6, 0, 7); g.fill(); g.fillStyle = '#120a04'; g.fillRect((o ? 113 : 117) - .8, ey - 3, 1.8, 6);
    g.strokeStyle = '#55623a'; g.lineWidth = 9; for (const [x, k] of [[46, 2], [92, 5]]) { const s = Math.sin(p + k) * 7; g.beginPath(); g.moveTo(x, 106); g.lineTo(x - 8 + s, 116); g.lineTo(x + 2 + s, 117); g.stroke() }
  }),
  // 密猟者：帽子とサングラスと布で、顔は見えない
  hunter: fr => paper(g => {
    const run = typeof fr == 'number', p = run ? fr / 6 * 6.28 : 0, b = run ? Math.abs(Math.sin(p)) * -2 : 0; g.translate(0, b);
    for (const k of [3.14, 0]) { const s = run ? Math.sin(p + k) * 13 : k ? 7 : -5; g.strokeStyle = k ? '#4d4a33' : '#66623f'; g.lineWidth = 11; g.beginPath(); g.moveTo(80, 80); g.lineTo(80 + s * .6, 97); g.lineTo(80 + s, 112 - b); g.stroke(); g.strokeStyle = '#2b1e14'; g.lineWidth = 9; g.beginPath(); g.moveTo(79 + s, 114 - b); g.lineTo(86 + s, 115 - b); g.stroke() }
    g.fillStyle = grad(g, 40, 86, '#a39a66', '#6f6a45'); g.beginPath(); g.roundRect ? g.roundRect(67, 42, 27, 42, 9) : g.rect(67, 42, 27, 42); g.fill(); g.fillStyle = '#3f3a26'; g.fillRect(67, 74, 27, 6); g.fillStyle = '#5a5536'; g.fillRect(82, 54, 9, 10); g.strokeStyle = '#3a2a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(69, 46); g.lineTo(92, 72); g.stroke();
    g.fillStyle = '#54683f'; g.beginPath(); g.arc(83, 31, 10.5, 0, 7); g.fill(); g.fillStyle = '#7d2f25'; g.beginPath(); g.moveTo(72, 32); g.lineTo(95, 32); g.lineTo(91, 45); g.lineTo(76, 45); g.fill(); g.fillStyle = '#15110e'; g.fillRect(80, 25, 15, 6); g.fillStyle = '#fff9'; g.fillRect(88, 26, 4, 2);
    g.fillStyle = grad(g, 8, 24, '#b9a66c', '#7d6d40'); g.beginPath(); g.ellipse(83, 23, 20, 4.6, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(72, 22); g.quadraticCurveTo(73, 9, 83, 10); g.quadraticCurveTo(94, 9, 94, 22); g.fill(); g.fillStyle = '#4a2c1a'; g.fillRect(72, 18, 22, 4);
    const ay = fr == 'a' || !run ? 0 : 6; g.save(); g.translate(88, 56 + ay); g.rotate(run ? .25 : 0); g.fillStyle = '#5b3720'; g.beginPath(); g.moveTo(-16, -1); g.lineTo(8, -4); g.lineTo(8, 2); g.lineTo(-14, 8); g.fill(); g.fillStyle = '#2a2a2e'; g.fillRect(4, -4, 48, 4); g.fillRect(14, -8, 14, 3); g.restore(); g.strokeStyle = '#8d8556'; g.lineWidth = 8; g.beginPath(); g.moveTo(76, 50); g.lineTo(85, 63 + ay); g.lineTo(99, 56 + ay); g.stroke(); g.fillStyle = '#3b3028'; g.beginPath(); g.arc(100, 56 + ay, 4.6, 0, 7); g.fill();
  }),
  jeep: fr => paper(g => {
    const j = typeof fr == 'number' ? Math.sin(fr / 6 * 6.28) * 1.5 : 0, r = typeof fr == 'number' ? fr : 0; g.save(); g.translate(0, j); g.strokeStyle = '#2d3022'; g.lineWidth = 4; g.beginPath(); g.moveTo(46, 72); g.lineTo(50, 42); g.lineTo(88, 42); g.lineTo(100, 70); g.stroke();
    g.save(); g.translate(6, 6); g.scale(.8, .8); g.drawImage(ODD.hunter('i'), 0, -14, SW, SH); g.restore(); g.fillStyle = 'rgba(190,225,230,.45)'; g.beginPath(); g.moveTo(90, 70); g.lineTo(84, 46); g.lineTo(89, 45); g.lineTo(100, 70); g.fill();
    g.fillStyle = grad(g, 66, 104, '#8e9560', '#646b3e', '#3c4127'); g.beginPath(); g.moveTo(14, 70); g.lineTo(98, 69); g.lineTo(142, 74); g.quadraticCurveTo(150, 78, 149, 102); g.lineTo(14, 103); g.quadraticCurveTo(9, 86, 14, 70); g.fill(); g.strokeStyle = '#2f3320'; g.lineWidth = 1.6; g.stroke(); g.beginPath(); g.moveTo(62, 70); g.lineTo(60, 100); g.moveTo(98, 70); g.lineTo(98, 100); g.stroke(); g.fillStyle = '#2b2e1f'; g.fillRect(142, 96, 14, 7); g.fillRect(6, 94, 10, 7); g.fillStyle = '#fff3b0'; g.beginPath(); g.ellipse(147, 83, 3.6, 5.4, 0, 0, 7); g.fill();
    g.save(); g.beginPath(); g.rect(12, 70, 136, 33); g.clip(); for (let i = 0; i < 160; i++) { g.fillStyle = Math.random() < .6 ? 'rgba(150,110,60,.35)' : 'rgba(30,30,14,.25)'; g.beginPath(); g.arc(rnd(12, 150), rnd(86, 104), rnd(.6, 2.6), 0, 7); g.fill() } g.restore(); g.restore();
    for (const x of [40, 120]) { g.fillStyle = '#1c1a18'; g.beginPath(); g.arc(x, 103, 15, 0, 7); g.fill(); g.fillStyle = '#8b8a7c'; g.beginPath(); g.arc(x, 103, 7, 0, 7); g.fill(); g.strokeStyle = '#3a3a34'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = i * 1.257 + r * .4; g.beginPath(); g.moveTo(x, 103); g.lineTo(x + Math.cos(a) * 7, 103 + Math.sin(a) * 7); g.stroke() } }
  })
};
