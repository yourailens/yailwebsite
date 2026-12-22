// Careers: pick a role on a clapperboard slate (it claps shut), read its call sheet, hold to apply.
(() => {
  const slates = [...document.querySelectorAll('.slate')];
  if (!slates.length) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ac;
  const audio = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());

  // a short wooden clap: filtered noise burst plus a low knock
  function clap() {
    try {
      const a = audio(), t = a.currentTime;
      const len = Math.floor(a.sampleRate * .09), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
      const n = a.createBufferSource(); n.buffer = buf;
      const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = .8;
      const g = a.createGain(); g.gain.setValueAtTime(.5, t);
      n.connect(bp).connect(g).connect(a.destination); n.start(t);
      const o = a.createOscillator(), og = a.createGain();
      o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(70, t + .08);
      og.gain.setValueAtTime(.18, t); og.gain.exponentialRampToValueAtTime(.0001, t + .1);
      o.connect(og).connect(a.destination); o.start(t); o.stop(t + .12);
    } catch {}
  }
  const tone = (f, len = .06, vol = .04, type = 'triangle') => {
    try {
      const a = audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + len + .02);
      return o;
    } catch {}
  };

  const sheets = Object.fromEntries([...document.querySelectorAll('.sheet')].map(s => [s.id, s]));
  let cur = slates[0].dataset.pick;
  function pick(slug, { sound = true, scroll = false, instant = false } = {}) {
    if (!sheets[slug]) return;
    const s = slates.find(x => x.dataset.pick === slug);
    if (slug !== cur || scroll) {
      slates.forEach(x => x.setAttribute('aria-selected', x === s));
      Object.values(sheets).forEach(sh => sh.hidden = sh.id !== slug);
      cur = slug;
      if (!still) { s.classList.remove('clap'); void s.offsetWidth; s.classList.add('clap'); }
      if (sound) { clap(); navigator.vibrate?.(12); }
      s.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: instant || still ? 'instant' : 'smooth' });
      history.replaceState(null, '', '#' + slug);
    }
    if (scroll) {
      const sh = sheets[slug];
      setTimeout(() => sh.scrollIntoView({ block: 'start', behavior: instant || still ? 'instant' : 'smooth' }), 40);
    }
  }
  slates.forEach((s, k) => {
    s.addEventListener('click', () => pick(s.dataset.pick));
    s.addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = slates[(k + d + slates.length) % slates.length];
      n.focus(); pick(n.dataset.pick);
    });
  });
  slates.forEach(s => s.tabIndex = s.getAttribute('aria-selected') === 'true' ? 0 : -1);
  new MutationObserver(() => slates.forEach(s => s.tabIndex = s.getAttribute('aria-selected') === 'true' ? 0 : -1))
    .observe(document.querySelector('.slates'), { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });

  // credits in the hero pick a role and bring its sheet up
  document.querySelectorAll('.credits [data-pick]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); pick(a.dataset.pick, { scroll: true });
  }));
  const fromHash = () => { const h = location.hash.slice(1); if (sheets[h]) pick(h, { sound: false, scroll: true, instant: true }); };
  fromHash();
  addEventListener('hashchange', fromHash);

  // first 90 days: drag the day along the ruler, or tap a month to glide to it
  document.querySelectorAll('.sh-days').forEach(box => {
    const r = box.querySelector('.ruler'), inp = r.querySelector('input'), num = r.querySelector('.day b'), months = [...box.querySelectorAll('.months li')];
    let day = +inp.value, raf;
    const show = (v, sound) => {
      const d = Math.round(v), m = Math.min(2, Math.floor((d - 1) / 30));
      r.style.setProperty('--p', ((v - 1) / 89).toFixed(4));
      if (d === day) return;
      const was = Math.min(2, Math.floor((day - 1) / 30)); day = d;
      num.textContent = d; inp.setAttribute('aria-valuetext', `Day ${d}, ${months[m].querySelector('b').textContent}`);
      months.forEach((x, k) => x.classList.toggle('now', k === m));
      if (sound) { if (m !== was) { tone(420 + m * 140, .16, .06); navigator.vibrate?.(10); } else tone(900 + d * 6, .025, .012); }
    };
    inp.addEventListener('input', () => { cancelAnimationFrame(raf); show(+inp.value, true); });
    months.forEach((li, k) => li.addEventListener('click', () => {
      const from = +inp.value, to = k * 30 + 15, t0 = performance.now(); inp.value = to; cancelAnimationFrame(raf);
      if (still) return show(to, true);
      const run = t => { const q = Math.min(1, Math.max(0, (t - t0) / 600)); show(from + (to - from) * (1 - (1 - q) ** 3), true); if (q < 1) raf = requestAnimationFrame(run); };
      raf = requestAnimationFrame(run);
    }));
    show(day);
  });

  // hold to apply: press and hold for 0.9s, the bar fills with a rising tone, then the email opens.
  // Keyboard (Enter) and assistive tech still follow the link straight away.
  const HOLD = 900;
  document.querySelectorAll('[data-hold]').forEach(btn => {
    const txt = btn.querySelector('.hold-txt'), label = txt.textContent;
    let t0 = 0, raf = 0, osc = null, done = false, pointer = false;
    const set = p => btn.style.setProperty('--p', p);
    const stop = () => { cancelAnimationFrame(raf); try { osc?.stop(); } catch {} osc = null; btn.classList.remove('pressing'); };
    const reset = () => { stop(); if (!done) { btn.style.transition = 'none'; set(0); txt.textContent = label; } };
    const frame = now => {
      const p = Math.min(1, (now - t0) / HOLD);
      set(p);
      try { osc?.frequency.setValueAtTime(320 + p * 520, audio().currentTime); } catch {}
      if (p < 1) { raf = requestAnimationFrame(frame); return; }
      stop(); done = true; btn.classList.add('done'); txt.textContent = 'Opening your email';
      tone(880, .12, .05); setTimeout(() => tone(1320, .16, .05), 90); navigator.vibrate?.([10, 40, 10]);
      location.href = btn.href;
      setTimeout(() => { done = false; btn.classList.remove('done'); set(0); txt.textContent = label; }, 2600);
    };
    btn.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      pointer = true; done = false; t0 = performance.now();
      btn.classList.add('pressing'); txt.textContent = 'Keep holding';
      try { const a = audio(), o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 320; g.gain.value = .025; o.connect(g).connect(a.destination); o.start(); osc = o; } catch {}
      raf = requestAnimationFrame(frame);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, reset));
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('click', e => {
      // a pointer click goes through only by holding; keyboard clicks (detail 0) go straight through
      if (pointer || e.detail > 0) { e.preventDefault(); pointer = false; if (!done) { txt.textContent = 'Press and hold'; setTimeout(() => txt.textContent = label, 1200); } }
    });
  });
})();
