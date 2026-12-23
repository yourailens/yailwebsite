// The Vault: a streaming-app style library of everything YAIL made for itself.
// Sidebar (bottom tab bar on phones): All is this page, the rest open their own page; a billboard plays our own shows;
// rows of films preview on hover and open in the shared player.
(() => {
const $ = id => document.getElementById(id);
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com';
const FILMS = `${S3}/website/films`, OLD = `${S3}/yail-vault`;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(hover: none)').matches;
const big = () => innerWidth * devicePixelRatio > 1500;
const esc = s => s.replace(/&/g, '&amp;');

/* ---------- sound ---------- */
let ac, out, noise;
function wake() {
  if (ac) { ac.state === 'suspended' && ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); out = ac.createGain(); out.gain.value = .7; out.connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = noise.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
}
function env(g, t, p, a, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
function tone(f, p, d, { type = 'sine', to, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); env(g, t, p, .002, d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); }
function hiss(f, p, d, { q = 1, at = 0 } = {}) { if (!ac) return; const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.value = f; env(g, t, p, .002, d); s.connect(b).connect(g).connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .05); }
const fx = {
  tap() { hiss(2600, .4, .025, { q: 1.4 }); tone(1500, .1, .045, { type: 'triangle' }); tone(160, .35, .06, { to: 80 }); navigator.vibrate?.(8); },
  slide() { hiss(1800, .18, .12, { q: .8 }); tone(520, .06, .14, { type: 'triangle', to: 780 }); },
};

/* ---------- the library ---------- */
// ours: slug, title, line, length
const ADS = [
  ['wild-wild-west', 'Wild Wild West', 'A standoff at the petrol pump. Both of them draw their phones.', '0:27'],
  ['headphones', 'Headphones', 'Close on the product, until the whole room goes quiet.', '0:53'],
  ['areal-fried-chicken', 'Areal Fried Chicken', 'Crunch, steam and glaze. Food lit like a film set.', '0:22'],
  ['india-at-the-olympics', 'India at the Olympics', 'One country, one stage and one held breath.', '1:03'],
  ['extra-fries', 'Extra Fries', 'He locks himself in the bathroom to finish his fries in peace.', '0:52'],
  ['earbuds', 'Earbuds', 'One small red case against a whole city street.', '0:36'],
  ['the-mattress-ad', 'The Mattress Ad', 'The curtains, the blender, the shouting. She sleeps through all of it.', '0:30'],
  ['power-changes-everything', 'Power Changes Everything', 'One power bank at a festival makes a lot of new friends.', '0:49'],
  ['kairas-sweet-cravings', 'Kaira’s Sweet Cravings', 'Just one bite. Then Akriti walks in with a better idea.', '2:16', 'youtube'],
  ['done-and-dusted', 'Done & Dusted', 'Something is living in the dust. She has a vacuum cleaner.', '0:34'],
  ['fine-sugar', 'Fine Sugar', 'It looks like a deal going wrong. It’s just sugar.', '0:52'],
  ['pickleball', 'Pickleball', 'A paddle launch, played like a superpower.', '0:23'],
];
// featured: watch page, poster, hover clip, title, line, kind, length
const FEATURED = [
  ['art-through-the-lens-of-ai', 'art', '', 'Art Through the Lens of AI', 'A montage about what a frame can make you feel.', '4K film', '2:07'],
  ['studio-film', 'studio', 'prev/studio-film.mp4', 'The YourAILens studio film', 'Who we are and how we make films with AI, in five minutes.', 'Studio film', '5:12'],
  ['yail-anthem', 'anthem', '', 'YAIL Anthem', 'Our own theme song, and the music video that goes with it.', 'Music video', '2:27'],
];
// house films: YAIL is the client
const HOUSE = [
  ['what-now', 'massage', 'What, now?', 'One red button. Four people drop everything to press it. No delay, any day.', '1:44'],
  ['we-are-hiring', 'portal', 'We Are Hiring', 'Five jackets, each with a job on the back. One of them could be yours.', '3:36'],
];
const EIGHT = [
  ['love-at-first-bite', 'Love at First Bite', 'Vampires brush too.'],
  ['ice-age-good-taste', 'Ice Age, Good Taste', 'A diamond, as found.'],
  ['let-it-dry', 'Let it Dry', 'Lipstick between rounds.'],
  ['sweet-interrogation', 'Sweet Interrogation', 'He’ll talk for chocolate.'],
  ['dinner-settled', 'Dinner Settled', 'She wanted broccoli.'],
  ['space-colony', 'Action on a Space Colony', 'A bad day off-world.'],
];
// experiments: old-vault video id, poster file, title, what we tested, model, (our slug)
const FL = [
  ['', '', 'Fluidity of Colors', 'Paint as choreography: one dancer, one huge brush, every colour moving with her.', 'Short film', 'fluidity-of-colors'],
  ['', '', 'AI Studio', 'Three AI characters in one conversation: dialogue, glances and drinks in hand.', '', 'ai-studio'],
  ['', '', 'VFX', 'One presenter who stays the same person from set to set, all the way through a long speech.', '', 'vfx'],
  ['', '', 'Studio Floor', 'A crowded office that stays alive behind one steady face.', '', 'studio-floor'],
  ['1791659876780', 'backfill-da573d72-2b78-4635-b36f-df4781880faa-1791753550119.jpg', 'It’s a fight, not a wedding!', 'Two people arguing in one scene. Timing, interruptions and lips that match the words.', 'Seedance'],
  ['1791667924252', 'backfill-c107b31c-ff54-4b7a-87d2-b826d5c269e1-1791753549082.jpg', 'A futuristic action scene', 'A whole action beat in one continuous shot, with no cut to hide behind.', 'Seedance'],
  ['1791645604696', 'backfill-a8da64a2-8c28-4dc6-ad73-755509ec565f-1791753552218.jpg', 'Paparazzi shot', 'Flashbulbs, crowd chaos and one celebrity who stays the same person.', 'Seedance'],
  ['1791639009414', 'backfill-10b78a96-0b44-4e55-b22c-43a3cfd7e0c4-1791753543822.jpg', 'Akriti and Akanksha on AI', 'Interviewing two AI characters in one frame, each with her own voice and manner.', 'Seedance'],
  ['1791637481348', 'backfill-502acb61-cecd-4eb9-ac7f-3f518fe1be75-1791753553461.jpg', 'Niharika and Kaira on AI', 'Two characters who talk over each other and still look like themselves.', 'Seedance'],
  ['1791636910067', 'backfill-ac062abc-dc6b-4acb-b669-940a53abcbb4-1791753538479.jpg', 'Imagining the future', 'Can AI be funny on purpose? A test of comic timing.', 'Seedance'],
  ['1791635695498', 'backfill-981eaa77-f164-48bf-9ea2-a54a29f46299-1791753540486.jpg', 'Realistic interview shot', 'Body language and small expressions, the things that make a talking head feel real.', 'Seedance'],
  ['1791577157208', '1791577159610.jpg', 'Testing Genjutsu', 'Swapping characters, locations and props with a single prompt.', 'Higgsfield'],
  ['1791553831789', '1791553841622.jpg', 'Enter the Jurassic', 'One woman against a T-Rex. Scale, weight, and a creature that moves like it is heavy.', 'Seedance'],
];
const AL = [
  ['1791657842901', 'backfill-9be60deb-6137-426f-8e54-72f146105280-1791753542688.jpg', 'Perfume as a secret weapon', 'Styling a perfume so the bottle carries the whole mood.', 'Seedance'],
  ['1791657174712', 'backfill-d610e901-7ea0-4232-aa40-3eb9e7fb82a4-1791753541686.jpg', 'Can she finish?', 'Food that looks hot and real. Steam, noodles, slurping.', 'Seedance'],
  ['1791661193099', 'backfill-dc164485-e976-4e2c-8be3-038a2ff97fb6-1791753551107.jpg', 'Fashion intro', 'An entrance with confidence: fabric, stride and light in one walk.', 'Seedance'],
];

const PLAY = '<span class="c-play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z"/></svg></span>';
const card = ({ v, p, img, name, sub, badge = '', label }) => `
  <li><button class="card" type="button" data-v="${v}" data-p="${p}" aria-label="Watch ${esc(label || name)}">
    <span class="c-frame"><img src="${img}" alt="" width="960" height="540" loading="lazy" decoding="sync"><video muted playsinline loop preload="none"></video>${badge}${PLAY}</span>
    <span class="c-copy"><b>${esc(name)}</b><span>${sub}</span></span>
  </button></li>`;
const ours = s => ({ v: `${FILMS}/${s}/v1-%.mp4`, p: `prev/${s}.mp4`, img: `../work/img/${s}.webp` });
const fill = (id, html) => { const el = $(id); if (el) el.innerHTML = html(); }; // section pages carry their own cards
fill('r-house', () => HOUSE.map(([s, pic, name, sub, len]) => card({ v: `${FILMS}/${s}/v1-%.mp4`, p: `prev/${s}.mp4`, img: `img/house-${s}-${pic}.webp`, name, sub, badge: `<span class="c-len">${len}</span>` })).join(''));
fill('r-feat', () => FEATURED.map(([v, img, p, name, sub, tag, len]) => card({ v, p, img: `img/feat-${img}.webp`, name, sub, badge: `<span class="c-tag">${tag}</span><span class="c-len">${len}</span>` })).join(''));
fill('r-ads', () => ADS.map(([s, n, l, len, yt]) => card({ ...ours(s), ...(yt && { p: '' }), name: n, sub: l, badge: `<span class="c-len">${len}</span>` })).join(''));
fill('r-eight', () => EIGHT.map(([s, n, l]) => card({ ...ours(s), name: n, sub: l, badge: `<span class="c-len">0:08</span><span class="c-eight" aria-hidden="true">${'<i></i>'.repeat(8)}</span>` })).join(''));
const lab = ([id, poster, n, tested, model, slug]) => card({
  ...(slug ? ours(slug) : { v: `${OLD}/${id}-mp4`, p: `${OLD}/${id}-mp4`, img: `${OLD}/posters/${poster}` }),
  name: n, sub: `<em>Tested:</em> ${tested}`, badge: model && `<span class="c-tag">${model}</span>` });
fill('r-fl', () => FL.map(lab).join(''));
fill('r-al', () => AL.map(lab).join(''));

/* ---------- watching ---------- */
function watch(src) {
  stopAll(); bill.pause();
  goWatch(src);
}
document.addEventListener('click', e => { const b = e.target.closest('.card,.b-play'); if (b) { wake(); fx.tap(); b.dataset.v && watch(b.dataset.v); } });
$('player').addEventListener('close', () => bill.resume());

/* silent previews on hover (mouse only; on touch a tap plays the film) */
let live;
function stopAll() { if (!live) return; live.pause(); const f = live.parentElement; f.classList.remove('on'); f.querySelectorAll('.c-eight i').forEach(i => i.classList.remove('on')); live = null; }
const cards = [...document.querySelectorAll('.card')];
if (!touch && !still) cards.forEach(c => {
  const v = c.querySelector('video'), meter = c.querySelector('.c-eight');
  let t;
  if (!c.dataset.p) return; // films hosted on YouTube have no hover clip
  c.addEventListener('pointerenter', () => { t = setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    stopAll(); if (!v.src) v.src = c.dataset.p; v.currentTime = 0; live = v;
    v.play().then(() => v === live && v.parentElement.classList.add('on')).catch(() => {});
  }, 220); });
  c.addEventListener('pointerleave', () => { clearTimeout(t); if (live === v) stopAll(); });
  if (meter) v.addEventListener('timeupdate', () => { const n = v.duration ? Math.ceil(v.currentTime / v.duration * 8) : 0; [...meter.children].forEach((i, k) => i.classList.toggle('on', k < n)); });
});

/* ---------- rails: arrows scroll a screenful, and grey out at the ends ---------- */
document.querySelectorAll('.vrow').forEach(row => {
  const rail = row.querySelector('.rail'), arrows = row.querySelector('.row-arrows');
  if (!arrows) return;
  const [prev, next] = arrows.querySelectorAll('.ra');
  const sync = () => {
    const max = rail.scrollWidth - rail.clientWidth - 2;
    arrows.classList.toggle('none', max <= 0);
    prev.disabled = rail.scrollLeft <= 2; next.disabled = rail.scrollLeft >= max;
  };
  const go = d => { wake(); fx.slide(); rail.scrollBy({ left: d * rail.clientWidth * .82, behavior: still ? 'auto' : 'smooth' }); };
  prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  rail.addEventListener('scroll', sync, { passive: true }); addEventListener('resize', sync); sync();
});

/* ---------- our two shows: each card plays its own film, silently, while on screen ---------- */
const feats = [...document.querySelectorAll('.feat')];
const bill = (() => {
  let held = false; const seen = new Set();
  const run = f => { if (still || held) return; const v = f.querySelector('video');
    if (!v.src) { v.src = f.dataset.video; v.addEventListener('playing', () => f.classList.add('playing'), { once: true }); }
    v.play().catch(() => {}); };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.add(e.target); run(e.target); } else { seen.delete(e.target); e.target.querySelector('video').pause(); } }), { threshold: .3 });
  feats.forEach(f => io.observe(f));
  return { pause() { held = true; feats.forEach(f => f.querySelector('video').pause()); }, resume() { held = false; seen.forEach(run); } };
})();

/* ---------- section pages: the big film plays itself, silently, while on screen ---------- */
const lead = document.querySelector('.sec-lead[data-video]');
if (lead && !still) {
  const v = lead.querySelector('video');
  new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return v.pause();
    if (!v.src) { v.src = innerWidth < 760 ? lead.dataset.video.replace('v1-1080', 'v1-720') : lead.dataset.video; v.addEventListener('playing', () => lead.classList.add('playing'), { once: true }); }
    v.play().catch(() => {});
  }, { threshold: .3 }).observe(lead);
}

/* ---------- arriving at vault/#house and the like: the rows above are filled in late, so go there once they are, unless the visitor already scrolled ---------- */
const spot = /^#[\w-]+$/.test(location.hash) && document.querySelector('main ' + location.hash);
if (spot && performance.getEntriesByType('navigation')[0]?.type === 'navigate') {
  spot.querySelectorAll('img').forEach(i => { i.loading = 'eager'; });
  let moved = false;
  ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(n => addEventListener(n, () => { moved = true; }, { once: true, passive: true }));
  const land = () => { if (!moved) spot.scrollIntoView({ behavior: 'instant', block: 'start' }); };
  land(); addEventListener('load', () => { land(); setTimeout(land, 300); });
}
})();
