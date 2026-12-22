// Works page.
// Featured: the Government of Karnataka film plays silently and widens to the full screen as you scroll to it;
// hold the button to watch it with sound; the view count runs up when it comes into view.
(() => {
const $ = id => document.getElementById(id);
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com/website/films';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const big = () => innerWidth * devicePixelRatio > 1500;

/* ---------- sound ---------- */
let ac, out, noise;
function wake() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}
function env(g, t, p, a, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, p, .002, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function hiss(f, p, d, { q = 1, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.value = f; env(g, t, p, .002, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .05); }
const fx = {
  tick() { hiss(5200, .12, .014, { q: 2 }); tone(2900 + Math.random() * 250, .025, .02); },
  detent() { hiss(2600, .6, .03, { q: 1.4 }); tone(1850, .14, .05, { type: 'triangle' }); tone(170, .45, .07, { to: 80 }); navigator.vibrate?.(9); },
  done() { [523, 659, 784, 1047].forEach((f, k) => tone(f, .12, .35, { type: 'triangle', at: k * .07 })); },
};
let hum;
function humSet(c) {
  if (!ac) return;
  if (!hum) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 80; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 700; o.connect(f).connect(g).connect(out); o.start(); hum = { o, g }; }
  hum.g.gain.setTargetAtTime(c * .12, ac.currentTime, .04); hum.o.frequency.setTargetAtTime(80 + c * 240, ac.currentTime, .05);
}
addEventListener('pointerdown', wake, { capture: true });

const watch = slug => goWatch(slug);

/* ---------- the films ---------- */
// slug, title, line, category, length, only-size
const FILMS = [
  ['bengaluru-tech-summit', 'Bengaluru Tech Summit', 'For the Government of Karnataka. A robot does the summit like everyone else.', 'films', '1:30'],
  ['yailians', 'YAILIANS', 'The trailer for our first 45-minute film. Aliens attack Bangalore.', 'films', '1:42'],
  ['the-cast-of-yail', 'The Cast of YAIL', 'A sitcom about six people and one floor above a cafe.', 'films', '0:41'],
  ['fluidity-of-colors', 'Fluidity of Colors', 'One dancer, one very large brush, every colour in the tin.', 'films', '0:22'],
  ['wild-wild-west', 'Wild Wild West', 'A standoff at the petrol pump. Both of them draw their phones.', 'ads', '0:27'],
  ['extra-fries', 'Extra Fries', 'He locks himself in the bathroom to finish his fries in peace.', 'ads', '0:52'],
  ['the-mattress-ad', 'The Mattress Ad', 'The curtains, the blender, the shouting. She sleeps through all of it.', 'ads', '0:30'],
  ['power-changes-everything', 'Power Changes Everything', 'One power bank at a festival makes a lot of new friends.', 'ads', '0:49'],
  ['done-and-dusted', 'Done & Dusted', 'Something is living in the dust. She has a vacuum cleaner.', 'ads', '0:34'],
  ['fine-sugar', 'Fine Sugar', 'It looks like a deal going wrong. It’s just sugar.', 'ads', '0:52'],
  ['pickleball', 'Pickleball', 'A paddle launch, played like a superpower.', 'ads', '0:23'],
  ['love-at-first-bite', 'Love at First Bite', 'Vampires brush too.', 'eight', '0:08', 720],
  ['ice-age-good-taste', 'Ice Age, Good Taste', 'A diamond, as found.', 'eight', '0:08', 720],
  ['let-it-dry', 'Let it Dry', 'Lipstick between rounds.', 'eight', '0:08', 720],
  ['sweet-interrogation', 'Sweet Interrogation', 'He’ll talk for chocolate.', 'eight', '0:08', 720],
  ['dinner-settled', 'Dinner Settled', 'She wanted broccoli.', 'eight', '0:08', 720],
  ['space-colony', 'Action on a Space Colony', 'A bad day off-world.', 'eight', '0:08', 720],
];
const CATS = [
  ['all', 'All', 'Seventeen films, every frame made with AI. Hover to preview, click to watch.'],
  ['ads', 'Ads', 'Thirty seconds to a minute: one product, one story, usually one bad decision.'],
  ['eight', '8-second ads', 'Eight seconds, one idea, no wasted frame. Built to be watched before the skip button appears.'],
  ['films', 'Films & stories', 'Longer work: a government pavilion film, a feature trailer, a sitcom and a dance.'],
];
const TAG = { ads: 'Ad', eight: '8-second ad', films: 'Film' };

/* ---------- featured ---------- */
const fv = $('feat-video'), film = $('feat-film'), title = document.querySelector('.feat-title');
requestAnimationFrame(() => title.classList.add('in'));
let fvOn = false;
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) { if (!fv.src) fv.src = `${S3}/bengaluru-tech-summit/v1-${big() ? 1080 : 720}.mp4`; if (!document.querySelector('dialog[open]')) fv.play().catch(() => {}); fvOn = true; }
  else { fv.pause(); fvOn = false; }
}, { rootMargin: '0px 0px 30% 0px' }).observe(film);
/* view counter: a rolling odometer. Every digit has a fixed width, so nothing around it moves while it counts. */
const views = $('views'), digits = (+views.dataset.to).toLocaleString('en-IN');
views.setAttribute('aria-label', `${digits} views`);
views.innerHTML = [...digits].map(ch => /\d/.test(ch)
  ? `<span class="odo" aria-hidden="true"><i>${Array.from({ length: 30 }, (_, k) => `<b>${k % 10}</b>`).join('')}</i></span>`
  : `<span class="odo-sep" aria-hidden="true">${ch}</span>`).join('');
const wheels = [...views.querySelectorAll('.odo i')];
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return; o.disconnect();
  const ds = [...digits].filter(ch => /\d/.test(ch)).map(Number);
  wheels.forEach((w, k) => {
    const turns = still ? 0 : (k === 0 ? 1 : 2), dur = still ? 0 : 1.1 + k * .14;
    w.style.setProperty('--t', dur + 's');
    w.style.transform = `translateY(${-(turns * 10 + ds[k])}em)`;
    if (!still) setTimeout(fx.tick, dur * 1000 - 60);
  });
}, { threshold: .6 }).observe(views);

/* hold to watch */
function holdButton(btn, onDone) {
  const ring = btn.querySelector('.hold-ring'); let c = 0, down = false, raf = 0, t = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - (t || now)) / 1000); t = now;
    c = Math.max(0, Math.min(1, c + (down ? dt / 1 : -dt * 2.4)));
    ring.style.setProperty('--c', c); humSet(down ? .25 + c : 0);
    if (c >= 1 && down) { down = false; btn.classList.remove('down'); humSet(0); fx.done(); c = 0; ring.style.setProperty('--c', 0); raf = 0; t = 0; onDone(); return; }
    if (c > 0 || down) raf = requestAnimationFrame(loop); else { raf = 0; t = 0; humSet(0); }
  };
  const start = e => { if (e.button > 0) return; e.preventDefault(); wake(); down = true; btn.classList.add('down'); fx.detent(); if (!raf) raf = requestAnimationFrame(loop); };
  const stop = () => { down = false; btn.classList.remove('down'); };
  btn.addEventListener('pointerdown', start); btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(e); } });
  btn.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') stop(); });
}
holdButton($('feat-watch'), () => { fv.pause(); watch('bengaluru-tech-summit'); });
$('player').addEventListener('close', () => { if (fvOn) fv.play().catch(() => {}); });


/* ---------- DutyFix: four films play at once. Dutto walks along the top of the row to whichever one you point at, and talks about it. ---------- */
// slug, title, length, Dutto's pose, what Dutto says
const DF = [
  ['dutyfix-everyone-carries', 'Everyone Carries Panels', '0:49', 'explain', 'A chef, a palace guard and a groom, all carrying panels. Not their job. It’s mine.'],
  ['dutyfix-floor-horror', 'Floor Horror', '1:05', 'hi', 'That scream is a brand-new floor meeting a hammer. Cover it first.'],
  ['dutyfix-the-inspection', 'The Inspection', '1:14', 'explain', 'He films every speck of dust before he takes the keys. We got there first.'],
  ['dutyfix-lift-not-in-service', 'Lift Not in Service', '0:40', 'me', 'Lift not in service. Fifth floor anyway.'],
];
const shelf = $('df-shelf'), list = $('df-films'), wrap = $('dutto-wrap'), dutto = $('dutto'), say = $('dutto-say');
list.innerHTML = DF.map(([slug, t, len], k) => `<li><button class="df-card${k ? '' : ' on'}" type="button" data-k="${k}" aria-label="Watch ${t} with sound, ${len}">
  <span class="df-screen"><video muted loop playsinline preload="none" poster="${S3}/${slug}/poster.webp" data-src="${S3}/${slug}/preview.mp4?v=2"></video><span class="df-play">Watch with sound</span></span>
  <span class="df-cap">${t}<small>${len}</small></span></button></li>`).join('');
const cards = [...list.querySelectorAll('.df-card')], vids = cards.map(c => c.querySelector('video'));
['hi', 'explain', 'me'].forEach(k => { const i = new Image(); i.src = `img/dutto-${k}.webp`; });

let active = 0, x = 0, tx = 0, vx = 0, raf = 0, walked = 0, pointing = false;
const centre = k => { const r = cards[k].getBoundingClientRect(), s = shelf.getBoundingClientRect(); return r.left + r.width / 2 - s.left; };
const maxX = () => shelf.clientWidth - wrap.offsetWidth;
const aim = px => { tx = Math.max(0, Math.min(maxX(), px - wrap.offsetWidth / 2)); if (!raf) raf = requestAnimationFrame(step); };
function setActive(k) {
  if (k === active) return; active = k;
  cards.forEach((c, i) => c.classList.toggle('on', i === k));
  const [, , , pose, line] = DF[k];
  dutto.src = `img/dutto-${pose}.webp`; dutto.classList.remove('pop'); void dutto.offsetWidth; dutto.classList.add('pop');
  say.classList.add('fade'); setTimeout(() => { say.textContent = line; say.classList.remove('fade'); }, 160);
  tone(660 + k * 120, .07, .12, { type: 'triangle' });
}
let last = 0;
function step(now) {
  const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
  if (still) { x = tx; vx = 0; } else { vx += ((tx - x) * 60 - vx * 14) * dt; x += vx * dt; }
  walked += Math.abs(vx * dt); if (walked > 46) { walked = 0; hiss(900, .05, .03, { q: 3 }); }
  wrap.style.transform = `translateX(${x}px)`;
  dutto.style.transform = `rotate(${Math.max(-9, Math.min(9, vx * .02))}deg)`;
  wrap.classList.toggle('flip', x > shelf.clientWidth - wrap.offsetWidth - 300);
  // whichever film Dutto is standing over is the one he talks about
  const mid = x + wrap.offsetWidth / 2; let best = 0, bd = 1e9;
  cards.forEach((c, i) => { const d = Math.abs(centre(i) - mid); if (d < bd) { bd = d; best = i; } });
  if (bd < cards[0].offsetWidth * .6) setActive(best);
  if (Math.abs(tx - x) < .3 && Math.abs(vx) < .3) { raf = 0; last = 0; dutto.style.transform = ''; return; }
  raf = requestAnimationFrame(step);
}
const touch = matchMedia('(hover: none)').matches;
if (!touch) {
  shelf.addEventListener('pointermove', e => { pointing = true; aim(e.clientX - shelf.getBoundingClientRect().left); });
  shelf.addEventListener('pointerleave', () => { pointing = false; aim(centre(active)); });
}
cards.forEach((c, k) => {
  c.addEventListener('focus', () => aim(centre(k)));
  c.addEventListener('click', () => { wake(); fx.done(); goWatch(DF[k][0]); });
});
// phones: the row scrolls sideways and Dutto follows the film in the middle
let st = 0;
list.addEventListener('scroll', () => { cancelAnimationFrame(st); st = requestAnimationFrame(() => {
  const mid = innerWidth / 2; let best = 0, bd = 1e9;
  cards.forEach((c, i) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = i; } });
  aim(centre(best));
}); }, { passive: true });
addEventListener('resize', () => aim(pointing ? tx + wrap.offsetWidth / 2 : centre(active)));
requestAnimationFrame(() => { x = tx = Math.max(0, Math.min(maxX(), centre(0) - wrap.offsetWidth / 2)); wrap.style.transform = `translateX(${x}px)`; });

let dfOn = false;
const playAll = () => vids.forEach(v => { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); });
new IntersectionObserver(([e]) => {
  dfOn = e.isIntersecting;
  if (dfOn && !document.querySelector('dialog[open]')) playAll(); else vids.forEach(v => v.pause());
}, { rootMargin: '0px 0px 20% 0px' }).observe(list);
$('player').addEventListener('close', () => { if (dfOn) playAll(); });


/* ---------- Superwiser: both films play; the chase board turns nagging messages into tasks ---------- */
const SW = [
  ['superwiser-stop-chasing', 'Stop Chasing. Start Finishing.', '1:06'],
  ['superwiser-one-request', 'One Request, One Owner', '1:06'],
];
const swList = $('sw-films');
swList.innerHTML = SW.map(([slug, t, len]) => `<li><button class="sw-card" type="button" data-slug="${slug}" aria-label="Watch ${t} with sound, ${len}">
  <span class="sw-screen"><video muted loop playsinline preload="none" poster="${S3}/${slug}/poster.webp" data-src="${S3}/${slug}/preview.mp4"></video><span class="df-play">Watch with sound</span></span>
  <span class="df-cap">${t}<small>${len}</small></span></button></li>`).join('');
const swVids = [...swList.querySelectorAll('video')];
swList.querySelectorAll('.sw-card').forEach(c => c.addEventListener('click', () => { wake(); fx.done(); goWatch(c.dataset.slug); }));
let swOn = false;
const swPlay = () => swVids.forEach(v => { if (!v.getAttribute('src')) v.src = v.dataset.src; v.play().catch(() => {}); });
new IntersectionObserver(([e]) => { swOn = e.isIntersecting; if (swOn && !document.querySelector('dialog[open]')) swPlay(); else swVids.forEach(v => v.pause()); }, { rootMargin: '0px 0px 20% 0px' }).observe(swList);
$('player').addEventListener('close', () => { if (swOn) swPlay(); });

// "everything we made" blocks: the mascot turns when dragged, his faces talk back. Shared by Superwiser and DutyFix.
function madeBlock(root, { pre, who, views, faces }) {
  const say = root.querySelector('.made-say'), host = root.querySelector('.made-host img') || root.querySelector('.mk-spin img');
  const spin = root.querySelector('.mk-spin'), turn = spin.querySelector('img');
  let t;
  const talk = line => { if (!say) { host.classList.remove('pop'); void host.offsetWidth; host.classList.add('pop'); return; } say.classList.add('swap'); clearTimeout(t); t = setTimeout(() => { say.textContent = line; say.classList.remove('swap'); }, 140); host.classList.remove('pop'); void host.offsetWidth; host.classList.add('pop'); };
  [0, 1, 2, 3].forEach(n => { const i = new Image(); i.src = `img/${pre}-${n}.webp?v=2`; });
  let view = 0, acc = 0, sx = 0, spinning = false;
  const setView = (n, quiet) => {
    view = (n % 4 + 4) % 4; turn.src = `img/${pre}-${view}.webp?v=2`;
    turn.alt = `${who}, seen from the ${views[view][0].toLowerCase()}`;
    spin.setAttribute('aria-valuenow', view); spin.setAttribute('aria-valuetext', views[view][0]);
    if (!quiet) { fx.tick(); talk(views[view][1]); }
  };
  spin.addEventListener('pointerdown', e => { wake(); spinning = true; sx = e.clientX; acc = 0; spin.setPointerCapture(e.pointerId); spin.classList.add('grab'); });
  spin.addEventListener('pointermove', e => {
    if (!spinning) return;
    acc += e.clientX - sx; sx = e.clientX;
    const step = Math.max(40, spin.clientWidth / 7);
    while (acc > step) { acc -= step; setView(view + 1); }
    while (acc < -step) { acc += step; setView(view - 1); }
  });
  ['pointerup', 'pointercancel'].forEach(ev => spin.addEventListener(ev, () => { spinning = false; spin.classList.remove('grab'); }));
  spin.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); wake(); setView(view + d); } });
  // one slow turn the first time he comes into view, so people know he moves
  let turned = false;
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || turned || still) return; turned = true;
    [1, 2, 3, 0].forEach((n, j) => setTimeout(() => { if (!spinning) setView(n, true); }, 500 + j * 420));
  }, { threshold: .6 }).observe(spin);
  const fb = root.querySelectorAll('.mk-faces button');
  fb.forEach(b => b.addEventListener('click', () => {
    wake(); fb.forEach(x => x.classList.toggle('on', x === b));
    const k = +b.dataset.face; [523, 659, 784].slice(0, k + 1).forEach((f, j) => tone(f, .09, .35, { type: 'triangle', at: j * .06 })); talk(faces[k]);
  }));
}
// DutyFix: Dutto turns and six reels to watch
const SIX = [
  ['dutyfix-everyone-carries', 'Everyone Carries Panels', '0:49'], ['dutyfix-floor-horror', 'Floor Horror', '1:05'],
  ['dutyfix-the-inspection', 'The Inspection', '1:14'], ['dutyfix-lift-not-in-service', 'Lift Not in Service', '0:40'],
  ['dutyfix-done-this-before', 'He’s Done This Before', '0:50'], ['dutyfix-happy-diwali', 'Happy Diwali from Dutto', '0:15'],
];
const watchDF = slug => { wake(); fx.done(); goWatch(slug); };
$('df-six').innerHTML = SIX.map(([slug, t, len]) => `<li><button type="button" data-slug="${slug}" aria-label="Watch ${t} with sound, ${len}"><img src="${S3}/${slug}/poster.webp" alt="" width="540" height="960" loading="lazy" decoding="async"></button></li>`).join('');
$('df-six').querySelectorAll('button').forEach(b => b.addEventListener('click', () => watchDF(b.dataset.slug)));
madeBlock($('df-made'), {
  pre: 'dutto-turn', who: 'Dutto, the DutyFix mascot',
  views: [['Front', ''], ['Side', ''], ['Back', ''], ['Other side', '']], faces: [],
});
madeBlock($('made'), {
  pre: 'sw-turn', who: 'The Superwiser mascot',
  views: [['Front', 'From the front. Vest buttoned, badge on.'], ['Side', 'Side on. Check the ears.'], ['Back', 'And the back of the vest.'], ['Other side', 'Other side. Same good looks.']],
  faces: ['That’s my “wait, it’s done already?” face.', 'That’s me when a task gets ticked off.', 'And that’s me when nobody has to chase anyone.'],
});
$('made').querySelectorAll('.mk-watch button').forEach(b => b.addEventListener('click', () => {
  wake(); fx.done(); swVids.forEach(x => x.pause()); goWatch(SW[+b.dataset.sw][0]);
}));



// KAI Kitchen: the recipe format we designed, card by card
{
  const scr = $('kai-screen'), ks = [...scr.querySelectorAll('.ks')];
  let k = 0, timer = 0, seen = false;
  const show = i => { ks[k].classList.remove('on'); k = (i + ks.length) % ks.length; ks[k].classList.add('on'); scr.classList.toggle('steps', ks[k].classList.contains('ks-step')); };
  const run = () => { clearInterval(timer); if (!still) timer = setInterval(() => show(k + 1), 2600); };
  scr.tabIndex = 0;
  const skip = () => { wake(); fx.tick(); show(k + 1); if (seen) run(); };
  scr.addEventListener('click', skip);
  scr.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); skip(); } });
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; seen ? run() : clearInterval(timer); }, { threshold: .4 }).observe(scr);
}


// KAI Kitchen pilot: muted loop in view, tap for sound
{
  const b = $('kai-film'), v = b.querySelector('video');
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!still) v.play().catch(() => {}); } else v.pause();
  }, { threshold: .35 }).observe(b);
  b.addEventListener('click', () => { wake(); fx.done(); v.pause(); goWatch('kai-paneer-butter-masala'); });
}


// client quick-nav: lights the client you're in, playhead fills toward it
{
  const nav = $('cnav'), links = [...nav.querySelectorAll('a')], fill = $('cnav-fill');
  const secs = links.map(a => document.querySelector(a.hash));
  let cur = -1;
  const update = () => {
    const mark = innerHeight * .35;
    let i = 0; secs.forEach((s, j) => { if (s.getBoundingClientRect().top < mark) i = j; });
    const r = secs[i].getBoundingClientRect(), f = Math.min(1, Math.max(0, (mark - r.top) / r.height));
    fill.style.width = ((i + f) / secs.length * 100) + '%';
    if (i !== cur) {
      cur = i; links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
      const c = links[i].style.getPropertyValue('--c'); nav.style.setProperty('--c', c);
      if (nav.scrollWidth > nav.clientWidth || links[i].parentNode.parentNode.scrollWidth > links[i].parentNode.parentNode.clientWidth) { const l = links[i].parentNode.parentNode; l.scrollTo({ left: links[i].parentNode.offsetLeft - l.offsetLeft, behavior: still ? 'auto' : 'smooth' }); }   // only the bar moves, never the page
    }
  };
  let raf = 0; addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }, { passive: true });
  addEventListener('resize', update); update();
  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); wake(); fx.tick();
    document.querySelector(a.hash).scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    history.replaceState(null, '', a.hash);
  }));
}


// Other work: muted loops in view, tap for sound, jump chips open the film at the moment
{
  document.querySelectorAll('.ow-card').forEach(card => {
    const slug = card.dataset.slug, b = card.querySelector('.ow-film'), v = b.querySelector('video');
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; if (!still) v.play().catch(() => {}); } else v.pause();
    }, { threshold: .35 }).observe(b);
    const open = t => {
      wake(); fx.done(); v.pause(); location.href = watchHref(slug) + (t ? `#t=${t}` : '');
    };
    b.addEventListener('click', () => open(0));
    card.querySelectorAll('.ow-jump').forEach(j => j.addEventListener('click', () => open(+j.dataset.t)));
  });
}

})();
