// 動画広告の入口（Google の H5 ゲーム広告）。AdSense と H5 ゲーム広告の承認がおりたら、ADS_CLIENT に ca-pub-… を入れる。
// 空のあいだは、広告もボタンも出ない。手元で流れを見るときは http://localhost:8775/?ad=mock
const ADS_CLIENT = '';
const AD = {
  mock: ['localhost', '127.0.0.1'].includes(location.hostname) && /[?&]ad=mock\b/.test(location.search), real: /^ca-pub-\d{16}$/.test(ADS_CLIENT) && location.protocol == 'https:',
  go: null, n: 0, end: null,
  get on() { return this.mock || this.real },
  push(o) { (window.adsbygoogle = window.adsbygoogle || []).push(o) },
  init() {
    if (!this.real) return; const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADS_CLIENT; s.dataset.adClient = ADS_CLIENT;
    document.head.append(s); this.push({ preloadAdBreaks: 'on', sound: Snd.on ? 'on' : 'off' });
  },
  // 広告を1本さがす。見つかったら cb(true)、なければ cb(false)
  find(cb) {
    const id = ++this.n; this.go = null; let seen = false;
    if (this.mock) { setTimeout(() => { if (id == this.n) { this.go = () => this.fake(); cb(true) } }, 300); return }
    const hush = v => { if (Snd.out) Snd.out.gain.value = v || !Snd.on ? 0 : .6 };
    this.push({
      type: 'reward', name: 'river', beforeAd: () => hush(1), afterAd: () => hush(0),
      beforeReward: f => { if (id == this.n) { this.go = f; cb(true) } }, adViewed: () => { seen = true }, adDismissed: () => { seen = false },
      adBreakDone: () => { if (id != this.n) return; this.go = null; if (this.end) { const e = this.end; this.end = null; e(seen) } else cb(false) }
    });
  },
  // 見る。最後まで見たら true
  show() { const f = this.go; if (!f) return Promise.resolve(false); this.go = null; return new Promise(ok => { this.end = ok; f() }) },
  fake() {
    const d = document.createElement('div'); d.className = 'fake'; d.innerHTML = '<p>［見本］ここに動画広告が流れます</p><button>途中でとじる</button>'; document.body.append(d);
    const fin = v => { clearTimeout(t); d.remove(); const e = this.end; this.end = null; if (e) e(v) }, t = setTimeout(() => fin(true), 2500); d.querySelector('button').onclick = () => fin(false);
  }
};
AD.init();
