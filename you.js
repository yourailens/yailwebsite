// The rest of the homepage, all about the visitor.
// 1. A lever: what do you need people to do? The red-hoodie girl changes pose for each answer.
// 2. The five pillars from the handbook as five wheels that write a brief; hold the button to send it.
// 3. How a film gets made, on a timeline you scrub with a playhead.
// 4. The finale: hold to start your film.
(() => {
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- sound (same little synth as the films dial) ---------- */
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
  tick() { hiss(5200, .14, .014, { q: 2 }); tone(2900 + Math.random() * 250, .03, .02); },
  detent() { hiss(2600, .6, .03, { q: 1.4 }); tone(1850, .14, .05, { type: 'triangle' }); tone(170, .45, .07, { to: 80 }); navigator.vibrate?.(9); },
  chip() { tone(1320, .08, .06, { type: 'triangle' }); hiss(4200, .2, .02, { q: 2 }); },
  done() { [523, 659, 784, 1047].forEach((f, k) => tone(f, .12, .35, { type: 'triangle', at: k * .07 })); hiss(1800, .4, .05, { q: .7 }); },
};
let hum;
function humSet(c) {
  if (!ac) return;
  if (!hum) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 80; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 700; o.connect(f).connect(g).connect(out); o.start(); hum = { o, g }; }
  hum.g.gain.setTargetAtTime(c * .12, ac.currentTime, .04); hum.o.frequency.setTargetAtTime(80 + c * 240, ac.currentTime, .05);
}
addEventListener('pointerdown', wake, { capture: true });

/* ---------- the words (from the YAIL handbook's five pillars) ---------- */
const GOALS = [
  { pose: 'torch', say: 'Spotlight’s on you.', pain: '“Nobody knows we exist yet.”', make: 'So we make story films and launch teasers that people still remember after the scroll.', tags: ['Story films', 'Brand films', 'Launch teasers'], first: 'a 20-second story film for Reels', why: 'get you noticed', fmt: 0 },
  { pose: 'count', say: 'Three reasons. Counting.', pain: '“They like us. Then they pick someone else.”', make: 'So we make product showcases, demos and side-by-side comparisons that give people a reason to choose you.', tags: ['Product showcases', 'Demos', 'Explainers', 'Comparisons'], first: 'a 30-second product showcase', why: 'get you chosen', fmt: 1 },
  { pose: 'cheer', say: 'Sold!', pain: '“They’re interested. They just don’t buy.”', make: 'So we make offer films, testimonials and creator-style ads with one clear thing to do next.', tags: ['Offer films', 'Testimonials', 'Creator ads'], first: 'a 15-second offer film with one clear next step', why: 'get the sale', fmt: 6 },
  { pose: 'hi', say: 'Welcome back!', pain: '“They bought once. We never saw them again.”', make: 'So we make how-to films, new-drop teasers and thank-you films that bring people back.', tags: ['How-to films', 'New drops', 'Thank-you films'], first: 'a short series of how-to films', why: 'bring them back', fmt: 7 },
];
const WHO = [
  ['Food & cafes', 'a cafe'], ['Fashion', 'a fashion label'], ['Beauty', 'a beauty brand'], ['Gadgets', 'a gadget brand'],
  ['Apps & software', 'an app'], ['Homes & interiors', 'an interiors studio'], ['Home services', 'a home services company'],
  ['Cars & bikes', 'a car dealer'], ['Sports & fitness', 'a gym'], ['Hotels & travel', 'a hotel'], ['Schools & courses', 'a school'],
  ['Events', 'an event'], ['Factories & B2B', 'a manufacturer'],
];
const DRUMS = [
  { k: 'Objective', q: 'Why are we making it?', items: ['Get noticed', 'Get chosen', 'Get the sale', 'Bring them back'] },
  { k: 'Format', q: 'What are we making?', items: ['Story film', 'Product showcase', 'Demo', 'Explainer', 'Creator ad', 'Testimonial', 'Offer film', 'How-to film'] },
  { k: 'Style', q: 'How does it look and feel?', items: ['Photoreal', 'Photoreal, funny', '2D animation', '3D', 'Motion graphics', 'Collage', 'Mixed media'] },
  { k: 'Language', q: 'How does it speak?', items: ['English', 'Kannada', 'Hindi', 'Telugu', 'Tamil', 'Malayalam', 'Kannada + English'] },
  { k: 'Industry', q: 'Who is it for?', items: WHO.map(w => w[0]) },
];
const LOOK = ['in photoreal', 'in photoreal, with a little humour', 'in 2D animation', 'in 3D', 'in bold motion graphics', 'as a handmade collage', 'in mixed media'];
const an = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;

let goal = 0, who = 0, stp = -1, tx, tdrag;
const pick = [0, 0, 1, 1, 0]; // drum positions

/* ---------- 1. the lever ---------- */
const lever = $('lever'), knob = $('lever-knob'), fill = $('lever-fill'), stops = [...lever.querySelectorAll('.lever-stop')];
const girl = $('you-girl'), bubble = $('you-bubble'), ans = document.querySelector('.you-ans');
GOALS.forEach(g => { const i = new Image(); i.src = `home/you-${g.pose}.webp`; });
let lx = 0; // lever position 0..3 (float)
function paintLever(x) {
  lx = x;
  const w = lever.clientWidth - 16, step = w / 4;
  knob.style.transform = `translateX(${x * step}px)`;
  fill.style.width = `${x * step + step}px`;
}
function setGoal(i, from) {
  i = Math.max(0, Math.min(3, i));
  const changed = i !== goal; goal = i;
  stops.forEach((s, k) => s.classList.toggle('on', k === i));
  knob.dataset.l = stops[i].textContent;
  lever.setAttribute('aria-valuenow', i); lever.setAttribute('aria-valuetext', stops[i].textContent);
  if (!changed && from !== 'init') return;
  const g = GOALS[i];
  $('you-pain').textContent = g.pain; $('you-make').textContent = g.make;
  $('you-tags').innerHTML = g.tags.map(t => `<li>${t}</li>`).join('');
  girl.src = `home/you-${g.pose}.webp`; bubble.textContent = g.say;
  if (from !== 'init' && !still) { for (const el of [girl, bubble, ans]) { el.classList.remove('pop', 'swap'); void el.offsetWidth; } girl.classList.add('pop'); bubble.classList.add('pop'); ans.classList.add('swap'); }
  idea();
  if (from !== 'drum') spinTo(0, i);
  if (from !== 'init') spinTo(1, g.fmt);
}
let drag = false, lastDet = 0;
const xAt = e => { const r = lever.getBoundingClientRect(), step = (r.width - 16) / 4; return Math.max(0, Math.min(3, (e.clientX - r.left - 8) / step - .5)); };
lever.addEventListener('pointerdown', e => {
  if (innerWidth <= 760) { const s = e.target.closest('.lever-stop'); if (s) { fx.detent(); setGoal(+s.dataset.i); } return; }
  drag = true; lever.setPointerCapture(e.pointerId); lever.classList.add('grab'); lastDet = Math.round(lx);
  paintLever(xAt(e)); fx.tick();
});
lever.addEventListener('pointermove', e => {
  if (!drag) return; const x = xAt(e); paintLever(x);
  const d = Math.round(x); if (d !== lastDet) { lastDet = d; fx.detent(); setGoal(d); }
});
const letGo = () => {
  if (!drag) return; drag = false; lever.classList.remove('grab');
  const d = Math.round(lx), from = lx, t0 = performance.now();
  const ease = t => { const k = Math.min(1, (t - t0) / 220); paintLever(from + (d - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(ease); };
  requestAnimationFrame(ease); setGoal(d);
};
lever.addEventListener('pointerup', letGo); lever.addEventListener('pointercancel', letGo);
lever.addEventListener('keydown', e => {
  const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return;
  e.preventDefault(); wake(); const n = Math.max(0, Math.min(3, goal + d)); if (n === goal) return; fx.detent(); paintLever(n); setGoal(n);
});
addEventListener('resize', () => paintLever(goal));

/* who you are */
const chips = $('chips');
chips.innerHTML = WHO.map((w, k) => `<button type="button" role="radio" aria-checked="${k === 0}" data-k="${k}">${w[0]}</button>`).join('');
chips.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; fx.chip(); setWho(+b.dataset.k); });
function setWho(k, from) {
  who = k; chips.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-checked', j === k));
  idea(); if (from !== 'drum') spinTo(4, k);
}
const C = window.YAIL_COPY, cap = t => t[0].toUpperCase() + t.slice(1), low = t => t[0].toLowerCase() + t.slice(1);
const WANT = ['notice it', 'choose it', 'buy from it', 'come back'];
function idea() {
  const [a, set] = C.ideas[who], [ins, make] = set[goal];
  $('you-idea').innerHTML = `<span class="you-for">${cap(a)} that needs people to ${WANT[goal]}</span>${ins} So we’d make <b>${low(make)}</b>`;
}

/* ---------- 2. the five wheels ---------- */
const drumsEl = $('drums'), ROW = () => 52;
drumsEl.innerHTML = DRUMS.map((d, i) => `
  <div class="drum">
    <span class="drum-k">${i + 1}. ${d.k}</span>
    <span class="drum-q">${d.q}</span>
    <div class="drum-win" tabindex="0" role="slider" aria-label="${d.k}: ${d.q}" aria-valuemin="0" aria-valuemax="${d.items.length - 1}" data-i="${i}"><div class="drum-reel">${d.items.map(t => `<span>${t}</span>`).join('')}</div></div>
    <div class="drum-btns"><button type="button" data-i="${i}" data-d="-1" aria-label="Previous ${d.k.toLowerCase()}">↑</button><button type="button" data-i="${i}" data-d="1" aria-label="Next ${d.k.toLowerCase()}">↓</button></div>
  </div>`).join('');
const wins = [...drumsEl.querySelectorAll('.drum-win')], reels = wins.map(w => w.firstElementChild);
const pos = pick.slice(); // float positions while spinning
function paintDrum(i) {
  const r = ROW(), n = DRUMS[i].items.length;
  reels[i].style.transform = `translateY(${-pos[i] * r}px)`;
  [...reels[i].children].forEach((s, k) => { s.style.height = r + 'px'; s.classList.toggle('on', k === pick[i]); });
  wins[i].setAttribute('aria-valuenow', pick[i]); wins[i].setAttribute('aria-valuetext', DRUMS[i].items[pick[i]]);
}
const anims = [];
function spinTo(i, k, sound) {
  const n = DRUMS[i].items.length; k = (k + n) % n;
  const old = pick[i]; pick[i] = k;
  cancelAnimationFrame(anims[i]);
  const from = pos[i], t0 = performance.now(), dur = still ? 1 : 260;
  let lastTick = Math.round(from);
  const step = t => {
    const e = Math.min(1, (t - t0) / dur); pos[i] = from + (k - from) * (1 - (1 - e) ** 3);
    if (sound && Math.round(pos[i]) !== lastTick) { lastTick = Math.round(pos[i]); fx.tick(); }
    paintDrum(i); if (e < 1) anims[i] = requestAnimationFrame(step);
  };
  anims[i] = requestAnimationFrame(step);
  if (old !== k) { line(i); if (i === 0) setGoal(k, 'drum'), paintLever(k); if (i === 4) setWho(k, 'drum'); }
}
drumsEl.addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; const i = +b.dataset.i; fx.detent(); spinTo(i, pick[i] + +b.dataset.d, true); });
wins.forEach((w, i) => {
  let y0 = 0, p0 = 0, on = false, last = 0;
  w.addEventListener('pointerdown', e => { if (e.button) return; on = true; w.classList.add('grab'); w.setPointerCapture(e.pointerId); y0 = e.clientY; p0 = pos[i]; last = Math.round(p0); cancelAnimationFrame(anims[i]); });
  w.addEventListener('pointermove', e => {
    if (!on) return; const n = DRUMS[i].items.length;
    pos[i] = Math.max(-.4, Math.min(n - .6, p0 - (e.clientY - y0) / ROW()));
    const r = Math.max(0, Math.min(n - 1, Math.round(pos[i]))); if (r !== last) { last = r; fx.tick(); }
    reels[i].style.transform = `translateY(${-pos[i] * ROW()}px)`;
  });
  const up = e => {
    if (!on) return; on = false; w.classList.remove('grab'); const n = DRUMS[i].items.length;
    let k = Math.max(0, Math.min(n - 1, Math.round(pos[i])));
    if (Math.abs(e.clientY - y0) < 6) { const r = w.getBoundingClientRect(); k = Math.max(0, Math.min(n - 1, pick[i] + Math.round((e.clientY - r.top - r.height / 2) / ROW()))); }
    fx.detent(); spinTo(i, k);
  };
  w.addEventListener('pointerup', up); w.addEventListener('pointercancel', up);
  w.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); wake(); fx.detent(); spinTo(i, pick[i] + d, true); });
});
function line(changed) {
  const fmt = DRUMS[1].items[pick[1]].toLowerCase(), lang = DRUMS[3].items[pick[3]];
  const parts = [`A 20-second <b data-p="1">${fmt}</b>`, ` for <b data-p="4">${C.ideas[pick[4]][0]}</b>`, `, made to <b data-p="0">${GOALS[pick[0]].why}</b>`, `, <b data-p="2">${LOOK[pick[2]]}</b>`, `, spoken in <b data-p="3">${lang}</b>.`];
  const el = $('pil-line'); el.innerHTML = parts.join('');
  if (changed != null && !still) el.querySelector(`b[data-p="${changed}"]`)?.classList.add('flash');
  $('pil-why').textContent = `${C.formatWhy[pick[1]]} ${C.styleWhy[pick[2]]} ${C.langWhy[pick[3]]}`;
  if (typeof stp === 'number' && stp >= 0) setStep(stp, true);
}
const briefText = () => $('pil-line').textContent;
DRUMS.forEach((_, i) => paintDrum(i)); line();
addEventListener('resize', () => DRUMS.forEach((_, i) => { pos[i] = pick[i]; paintDrum(i); }));

/* ---------- hold buttons ---------- */
function holdButton(btn, onDone) {
  const ring = btn.querySelector('.hold-ring'); let c = 0, down = false, raf = 0, t = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - (t || now)) / 1000); t = now;
    c = Math.max(0, Math.min(1, c + (down ? dt / 1.1 : -dt * 2.4)));
    ring.style.setProperty('--c', c); humSet(down ? .25 + c : 0);
    if (c >= 1 && down) { down = false; btn.classList.remove('down'); humSet(0); fx.done(); btn.classList.add('done'); setTimeout(() => { c = 0; ring.style.setProperty('--c', 0); btn.classList.remove('done'); }, 900); raf = 0; t = 0; onDone(); return; }
    if (c > 0 || down) raf = requestAnimationFrame(loop); else { raf = 0; t = 0; humSet(0); }
  };
  const start = e => { if (e.button > 0) return; e.preventDefault(); wake(); down = true; btn.classList.add('down'); fx.detent(); if (!raf) raf = requestAnimationFrame(loop); };
  const stop = () => { down = false; btn.classList.remove('down'); };
  btn.addEventListener('pointerdown', start); btn.addEventListener('pointerup', stop); btn.addEventListener('pointerleave', stop); btn.addEventListener('pointercancel', stop);
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(e); } });
  btn.addEventListener('keyup', e => { if (e.key === 'Enter' || e.key === ' ') stop(); });
}
const openBrief = text => { if (text) $('idea').value = text; $('brief').showModal(); };
holdButton($('pil-send'), () => openBrief(briefText()));
holdButton($('end-go'), () => openBrief());

/* ---------- 3. how it gets made ---------- */
// Each step's paragraph follows the brief on the wheels above, so it reads as the plan for their film.
const STEPS = [
  ['Brief', 'Find the problem. Shape the idea.', () => `You say “we need an ad”. We ask what it should achieve, and agree one sentence before anything is made: “${briefText()}”`],
  ['Story', 'Four story beats. One clear plan.', () => `For your ${DRUMS[1].items[pick[1]].toLowerCase()}: ${C.beats[pick[1]].join(', then ')}. Scripted and storyboarded, so you see the whole film before a single shot is made.`],
  ['Shots', 'Build the scene. Test the movement.', () => `For ${C.ideas[pick[4]][0]}, built ${LOOK[pick[2]]}: ${C.build[pick[2]]}.`],
  ['Edit', 'Assemble the story. Finish the experience.', () => `Cut to twenty seconds with ${C.voice[pick[3]]}. Then music, sound design and colour, until it feels like a film and not a demo.`],
  ['Delivery', 'Check the export. Hand over the film.', () => `Because it’s made to ${GOALS[pick[0]].why}: ${C.deliver[pick[0]]}. Every file checked frame by frame.`],
];
const track = $('track'), head = $('track-head'), clips = $('track-clips'), read = document.querySelector('.flow-read');
clips.innerHTML = STEPS.map(s => `<span>${s[0]}</span>`).join('');
const cl = [...clips.children];
tx = 0; tdrag = false;
function paintHead(x) { // x: 0..1 across the track
  tx = Math.max(0, Math.min(1, x));
  const r = clips.getBoundingClientRect(), tr = track.getBoundingClientRect();
  head.style.left = `${r.left - tr.left + tx * r.width}px`;
  const s = Math.min(4, Math.floor(tx * 5 + 1e-6));
  cl.forEach((c, k) => { c.classList.toggle('on', k < s || (k === s)); c.classList.toggle('now', k === s); });
  if (s !== stp) setStep(s);
}
function setStep(s, quiet) {
  const first = stp < 0 || quiet; stp = s;
  $('flow-n').textContent = `${s + 1}/5`; $('flow-h').textContent = STEPS[s][1]; $('flow-p').textContent = STEPS[s][2]();
  track.setAttribute('aria-valuenow', s + 1); track.setAttribute('aria-valuetext', `${STEPS[s][0]}: ${STEPS[s][1]}`);
  if (!first) { fx.detent(); if (!still) { read.classList.remove('swap'); void read.offsetWidth; read.classList.add('swap'); } }
}
const fracAt = e => { const r = clips.getBoundingClientRect(); return (e.clientX - r.left) / r.width; };
track.addEventListener('pointerdown', e => { tdrag = true; track.setPointerCapture(e.pointerId); track.classList.add('grab'); paintHead(fracAt(e)); });
track.addEventListener('pointermove', e => { if (tdrag) paintHead(fracAt(e)); });
const tup = () => { tdrag = false; track.classList.remove('grab'); };
track.addEventListener('pointerup', tup); track.addEventListener('pointercancel', tup);
track.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (!d) return; e.preventDefault(); wake(); const s = Math.max(0, Math.min(4, stp + d)); paintHead((s + .5) / 5); });
addEventListener('resize', () => paintHead(tx));

/* ---------- start ---------- */
paintLever(0); setGoal(0, 'init'); setWho(0, 'init'); paintHead(.1);
})();
