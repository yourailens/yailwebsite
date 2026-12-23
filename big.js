// Also runs the two teasers in #new: they play once, stop on a cliffhanger and show the way to the Vault (class "over").
// Three films: two side by side, one below with the reel girl. Fast start: the poster is each film's own first frame, films are small AV1 files
// (H.264 where AV1 can't play smoothly), and each one is fetched before it scrolls into view.
(() => {
const boxes = [...document.querySelectorAll('.bigs, .tz')]; if (!boxes.length) return;
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com/website/big/v1';
const net = navigator.connection || {}, calm = matchMedia('(prefers-reduced-motion:reduce)').matches || net.saveData;
const films = boxes.flatMap(b => [...b.querySelectorAll('.big-film')]).map(el => ({ el, v: el.querySelector('video'), b: el.querySelector('.big-snd'), see: 0, stop: calm }));
let sound = false, chosen = null; // chosen: the film whose sound button was tapped; it keeps the sound while it is on screen

const small = Math.min(innerWidth, 1280) * devicePixelRatio < 1300 || net.downlink < 3;
const pick = (async () => {
  if (small) return '720';
  try {
    const r = await navigator.mediaCapabilities.decodingInfo({ type: 'file', video: { contentType: 'video/mp4; codecs="av01.0.08M.10"', width: 1920, height: 1080, bitrate: 3e6, framerate: 30 } });
    return r.supported && r.smooth ? '1080-av1' : '1080';
  } catch { return '1080'; }
})();

const load = async f => {
  if (!f || f.asked) return; f.asked = true;
  const q = await pick, src = x => `${S3}/${f.el.dataset.big}-${x}.mp4`;
  f.v.addEventListener('error', () => { if (!f.again) { f.again = true; f.v.src = src('720'); sync(); } });
  f.v.addEventListener('playing', () => f.el.classList.add('live'), { once: true });
  f.v.addEventListener('canplaythrough', () => { const n = films[films.indexOf(f) + 1]; if (!calm && n && n.el.closest('section') === f.el.closest('section')) load(n); }, { once: true });
  f.v.preload = 'auto'; f.v.src = src(q); sync();
};
const again = f => { f.over = false; f.el.classList.remove('over'); f.v.currentTime = 0; };
const go = (f, run) => { if (run && f.v.src) f.v.play().catch(() => {}); else f.v.pause(); };
const sync = () => {
  if (chosen && chosen.see < .15) { chosen = null; sound = false; } // scrolled away: sound goes off, it never jumps to another film
  const off = document.hidden || document.querySelector('dialog[open]');
  films.forEach(f => {
    if (f.over && !f.see) again(f); // scrolled away after the end: ready to start over
    const run = !off && !f.stop && !f.over && f.see > 0;
    f.v.muted = !(sound && f === chosen);
    const loud = !f.v.muted;
    if (!f.b) return go(f, run);
    f.b.setAttribute('aria-pressed', loud); f.b.setAttribute('aria-label', loud ? 'Turn sound off' : 'Turn sound on');
    go(f, run);
  });
};
const near = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { const f = films.find(x => x.el === e.target); if (!f.stop) load(f); near.unobserve(e.target); } }), { rootMargin: '250% 0px' });
const eye = new IntersectionObserver(es => { es.forEach(e => films.find(f => f.el === e.target).see = e.intersectionRatio); sync(); }, { threshold: [0, .02, .15, .25, .5, .75, 1] });
films.forEach(f => {
  const back = f.el.querySelector('.tz-again');
  if (back) {
    f.v.addEventListener('ended', () => { f.over = true; f.el.classList.add('over'); });
    back.onclick = () => { again(f); sync(); f.el.querySelector('.big-snd').focus({ preventScroll: true }); };
  }
  near.observe(f.el); eye.observe(f.el);
  if (f.b) f.b.onclick = () => { sound = f.v.muted; chosen = f; f.stop = false; load(f); sync(); };
});
boxes.forEach(b => b.addEventListener('click', e => e.stopPropagation())); // no site-wide click shortcut (open film, open page) reacts here
document.addEventListener('visibilitychange', sync);
document.querySelectorAll('dialog').forEach(d => new MutationObserver(sync).observe(d, { attributes: true, attributeFilter: ['open'] }));
})();
