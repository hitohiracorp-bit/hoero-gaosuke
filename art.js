// 絵。ライオンの顔の部品と、背景。
// st: idle / roar ほえる / hold ねばる / pounce とびかかる / breath 息を吸う / nya 声がうらがえる / lose 負け
const INK = '#2a1710';
const ACC = {
  scar: `<path d="M128 70l12 42M122 86l20-4M126 100l20-4" stroke="#8c2f20" stroke-width="4" stroke-linecap="round"/>`,
  flower: `<g transform="translate(142 48)">${[0, 72, 144, 216, 288].map(a => `<ellipse rx="8" ry="13" cy="-12" transform="rotate(${a})" fill="#e8425a"/>`).join('')}<circle r="7" fill="#ffe27a"/></g>`,
  pearl: `<g fill="#fff" stroke="#b9b5a8" stroke-width="1.5">${[-3, -2, -1, 0, 1, 2, 3].map(i => `<circle cx="${100 + i * 15}" cy="${184 - i * i * 2.4}" r="7.5"/>`).join('')}</g>`,
  scarf: `<path d="M30 78Q100 22 170 78L164 52Q100 4 36 52Z" fill="#3a6fb5"/><path d="M160 66l30 34-22-6z" fill="#2b5590"/>`,
  chain: `<path d="M52 168Q100 204 148 168" stroke="#ffd21f" stroke-width="9" fill="none" stroke-dasharray="12 4"/><circle cx="100" cy="188" r="11" fill="#ffd21f"/>`,
  leaf: `<path d="M70 34Q60 4 92 8Q96 30 70 34Z" fill="#7cc455"/><path d="M128 36Q126 10 152 14Q156 36 128 36Z" fill="#57a53f"/>`,
  crown: `<path d="M66 46l-6-34 20 16 20-24 20 24 20-16-6 34z" fill="#ffd21f" stroke="${INK}" stroke-width="3"/><circle cx="100" cy="32" r="5" fill="#c4398f"/>`,
  brow: `<path d="M60 78Q76 62 92 80M108 80Q124 62 140 78" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M86 152Q100 200 114 152Z" fill="#fff"/>`
};
// 顔は fur.js が描いた絵。持ち物だけ上に重ねる
function lion(c, st = 'idle') {
  return `<svg class="lion" viewBox="-12 -12 224 224" aria-hidden="true"><image href="${furFace(c, st)}" x="-12" y="${c.small ? 24 : -12}" width="224" height="${c.small ? 188 : 224}" preserveAspectRatio="none"/>${c.acc == 'brow' ? '' : ACC[c.acc] || ''}</svg>`;
}

// 背景。空・遠景・地面・手前の4色
const SKY = {
  sv: ['#f7b23b', '#ef7a2a', '#c9502a', '#6b2c22'], wt: ['#8fd6cf', '#4ba9ad', '#2f7f72', '#17483f'],
  fo: ['#cfe08a', '#8dbb57', '#4b8a42', '#173d25'], mt: ['#f3c7b5', '#c9899b', '#7d5f8f', '#33294f'],
  ds: ['#ffe1a0', '#f6b25c', '#dd8540', '#7c3f26'], co: ['#bfe9f2', '#62b9d8', '#e8cf8f', '#8a6a3a']
};
const acacia = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M-3 0Q0-40-14-62L-9-64Q0-48 3-34Q8-52 22-66L26-62Q10-40 7 0Z"/><ellipse cx="-22" cy="-68" rx="34" ry="9"/><ellipse cx="24" cy="-72" rx="42" ry="11"/><ellipse cx="0" cy="-80" rx="30" ry="9"/></g>`;
function scene(b) {
  const [a, m, g, d] = SKY[b] || SKY.sv;
  const far = {
    fo: () => [0, 90, 190, 300, 400, 500, 590].map((x, i) => `<path d="M${x} 430V250" stroke="${d}" stroke-width="16"/><circle cx="${x}" cy="${235 + i % 3 * 22}" r="66" fill="${d}"/>`).join(''),
    ds: () => `<path d="M0 420Q140 300 300 392T600 350V600H0Z" fill="${g}" opacity=".7"/>`,
    mt: () => `<path d="M0 420L130 240L210 330L330 190L470 350L540 290L600 360V600H0Z" fill="${d}" opacity=".55"/><path d="M290 237L330 190L372 238L345 230L330 246L312 230Z" fill="#fff"/>`,
    co: () => `<rect y="372" width="600" height="60" fill="#2b87b5"/>` + acacia(90, 420, 1.3, d),
    wt: () => `<rect y="384" width="600" height="46" fill="#bfece4"/>` + acacia(90, 420, 1.3, d) + acacia(520, 418, .8, d),
    sv: () => acacia(95, 425, 1.7, d) + acacia(500, 418, 1.1, d) + acacia(400, 412, .6, d)
  }[b] || (() => '');
  const grass = Array.from({ length: 26 }, (_, i) => `<path d="M${i * 24 + 5} ${430 + i * 37 % 180}l-5-20 7 13 3-19 3 19 8-12-6 19z" opacity=".6"/>`).join('');
  return `<svg class="scene" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="600" height="800" fill="${a}"/><circle cx="330" cy="260" r="150" fill="#fff" opacity=".35"/><circle cx="330" cy="260" r="108" fill="#fff6cf"/><path d="M0 330Q160 300 320 330T600 318V440H0Z" fill="${m}"/>${far()}<path d="M0 416Q220 396 600 420V800H0Z" fill="${g}"/><path d="M0 640Q300 590 600 660V800H0Z" fill="${d}"/><g fill="${d}">${grass}</g></svg>`;
}
