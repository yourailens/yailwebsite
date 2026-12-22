// The cookie question. Accept: the cookie gets eaten. No thanks: it rolls away. The site sets no cookies itself;
// the choice controls the few films that play through YouTube (watch/watch.js asks here before loading them).
// Loaded by the footer on every page. The answer is one note in the visitor's browser, asked again after six months.
(() => {
  const KEY = 'yail-cookies', DAYS = 180, base = new URL('.', document.currentScript.src).href;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mem = null; // used when the browser blocks storage
  const read = () => {
    try { const s = JSON.parse(localStorage.getItem(KEY)); return s && Date.now() - s.at < DAYS * 864e5 ? s.say : mem; } catch { return mem; }
  };
  const save = say => { mem = say; try { localStorage.setItem(KEY, JSON.stringify({ say, at: Date.now() })); } catch {} };

  const CSS = `
.ck{position:fixed;z-index:40;left:22px;bottom:22px;width:min(430px,calc(100vw - 24px));animation:ck-up .6s cubic-bezier(.3,1.4,.5,1) both}
@keyframes ck-up{from{transform:translateY(calc(100% + 140px))}}
.ck-card{position:relative;padding:26px 26px 28px;border-radius:24px;background:#fff;color:#04060d;box-shadow:0 0 0 1.5px #c3cffb,0 30px 60px -20px #0b1a6a80;transition:opacity .35s,transform .35s}
.ck.bye .ck-card{opacity:0;transform:translateY(24px)}
.ck h2{max-width:calc(100% - 160px);font:400 clamp(34px,3vw,42px)/.95 "Special Expanded",sans-serif;letter-spacing:-.06em}
.ck p{margin:16px 0 0;max-width:none;font:400 19px/1.36 Tinos,serif;text-wrap:pretty}
.ck p a{border-bottom:2px solid #1f33ff}
.ck-do{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px}
.ck-do button{height:54px;border-radius:13px;color:#fff;font:400 17px/1 "Special Expanded",sans-serif;letter-spacing:-.04em;transition:transform .15s,box-shadow .15s}
.ck-yes{background:#1f33ff;box-shadow:0 5px 0 #0c18a8}.ck-no{background:#04060d;box-shadow:0 5px 0 #4a5168}
.ck-do button:hover{transform:translateY(-2px)}.ck-do button:active{transform:translateY(4px);box-shadow:0 1px 0 #04060d}
.ck.done .ck-do{visibility:hidden}
.ck-bite{position:absolute;z-index:1;right:-52px;top:-164px;width:300px;height:420px;pointer-events:none;transform-origin:150px 150px}
.ck-poke{position:absolute;z-index:2;right:18px;top:-94px;width:160px;height:160px;border-radius:50%;cursor:grab}
.ck.done .ck-poke{display:none}
@media (max-width:600px){.ck{left:12px;bottom:12px}.ck-card{padding:22px 20px 24px}.ck-bite{right:-68px;top:-168px;scale:.84}.ck-poke{right:14px;top:-85px;width:134px;height:134px}
  html.ck-open .sv-list{bottom:calc(var(--ck,0px) + 92px)}}
@media (prefers-reduced-motion:reduce){.ck{animation:none}}
@media print{.ck{display:none}}`;

  /* crunch: a few short bursts of filtered noise, only ever after a tap */
  let ac;
  function crunch(v = .5) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac ||= new AC(); ac.resume?.();
    const buf = ac.createBuffer(1, ac.sampleRate * .16, ac.sampleRate), a = buf.getChannelData(0);
    for (let i = 0; i < a.length; i++) { const t = i / a.length; a[i] = (Math.random() * 2 - 1) * (1 - t) ** 2 * (Math.random() > .55 ? 1 : .15); }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1300 + Math.random() * 900; f.Q.value = .7; g.gain.value = v;
    s.connect(f).connect(g).connect(ac.destination); s.start();
  }

  let box, wants, img, css;
  function open(o = {}) {
    if (box) { if (o.then) { wants = o.then; box.querySelector('#ck-say').firstChild.textContent = o.say; } box.querySelector('.ck-yes').focus(); return; }
    wants = o.then;
    if (!css) { css = document.createElement('style'); css.textContent = CSS; document.head.append(css); }
    box = document.createElement('section'); box.className = 'ck'; box.setAttribute('aria-labelledby', 'ck-h');
    box.innerHTML = `<div class="ck-card"><h2 id="ck-h">Cookie?</h2><p id="ck-say"><span></span> <a href="${base}privacy/">Privacy</a></p>
      <div class="ck-do"><button class="ck-yes" type="button">Accept</button><button class="ck-no" type="button">No thanks</button></div></div>
      <canvas class="ck-bite" aria-hidden="true"></canvas><div class="ck-poke" aria-hidden="true"></div>`;
    box.querySelector('#ck-say span').textContent = o.say || 'We don’t set any. But a few of our films play through YouTube, and it might. Is that okay?';
    document.body.append(box);
    const root = document.documentElement; root.classList.add('ck-open'); root.style.setProperty('--ck', box.offsetHeight + 'px');
    cookie(box);
    if (o.focus) box.querySelector('.ck-yes').focus({ preventScroll: true });
  }

  function cookie(el) {
    const c = el.querySelector('canvas'), x = c.getContext('2d'), k = Math.min(3, Math.max(2, devicePixelRatio)), R = 82, C = 150;
    c.width = 300 * k; c.height = 420 * k;
    const art = document.createElement('canvas'); art.width = art.height = 180 * k; const ax = art.getContext('2d');
    const bits = []; let size = 1, turn = -.16, spin = 0, raf = 0, last = 0, gone = false;
    const draw = () => {
      x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, 300, 420);
      if (size > .01) { x.save(); x.translate(C, C); x.rotate(turn); x.scale(size, size); x.shadowColor = '#0b1a6a55'; x.shadowBlur = 18 * k; x.shadowOffsetY = 9 * k; x.drawImage(art, -90, -90, 180, 180); x.restore(); }
      for (const b of bits) { x.save(); x.globalAlpha = Math.min(1, b.life * 2.5); x.translate(b.x, b.y); x.rotate(b.a); x.fillStyle = b.c; x.beginPath(); b.p.forEach(([u, v]) => x.lineTo(u, v)); x.fill(); x.restore(); }
    };
    const loop = t => {
      const dt = Math.min(.033, (t - last) / 1000 || .016); last = t;
      for (const b of bits) { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt; b.life -= dt; }
      for (let i = bits.length; i--;) if (bits[i].life <= 0) bits.splice(i, 1);
      if (spin) { turn += spin * dt; spin *= .94; if (Math.abs(spin) < .05) spin = 0; }
      if (gone) size = Math.max(0, size - dt * 6);
      draw(); raf = bits.length || spin || (gone && size > 0) ? requestAnimationFrame(loop) : 0;
    };
    const run = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };
    const crumbs = (cx, cy, n) => {
      for (let i = 0; i < n; i++) {
        const r = 1.5 + Math.random() * 4.5, p = Array.from({ length: 6 }, (_, j) => { const q = j / 6 * 6.28, s = r * (.6 + Math.random() * .5); return [Math.cos(q) * s, Math.sin(q) * s]; });
        bits.push({ x: cx + (Math.random() - .5) * 34, y: cy + (Math.random() - .5) * 34, vx: (Math.random() - .5) * 230, vy: -60 - Math.random() * 190, a: 0, w: (Math.random() - .5) * 14, life: .55 + Math.random() * .4, p, c: ['#c98f4e', '#dca966', '#b0763a', '#4a2418'][Math.random() * 4 | 0] });
      }
      run();
    };
    // a bite is one round mouthful edged with tooth marks, taken from the direction a (0 = right)
    const bite = (a, depth, r) => {
      const q = a - turn, d = 90 - depth; ax.setTransform(k, 0, 0, k, 0, 0); ax.translate(90, 90); ax.rotate(q); ax.globalCompositeOperation = 'destination-out'; ax.fillStyle = '#000';
      ax.beginPath(); ax.arc(d + r, 0, r, 0, 7); ax.fill();
      for (let i = -4; i <= 4; i++) { const g = Math.PI + i * .3; ax.beginPath(); ax.arc(d + r + Math.cos(g) * r, Math.sin(g) * r, r * .17, 0, 7); ax.fill(); }
      crumbs(C + Math.cos(a) * (d + 8), C + Math.sin(a) * (d + 8), 16); crunch(); navigator.vibrate?.(14);
    };
    const paint = () => { ax.drawImage(img, 0, 0, art.width, art.height); draw(); };
    if (!img) { img = new Image(); img.src = base + 'pages/cookie.webp'; }
    img.decode().then(paint).catch(() => {});

    const finish = (say, msg) => {
      save(say); el.classList.add('done');
      el.querySelector('#ck-say').textContent = msg; el.querySelector('#ck-say').setAttribute('role', 'status');
      const next = wants; wants = null; dispatchEvent(new CustomEvent('yail-cookies', { detail: say }));
      if (say === 'yes') next?.();
      return next;
    };
    const close = () => {
      el.classList.add('bye'); document.documentElement.classList.remove('ck-open');
      setTimeout(() => { el.remove(); if (box === el) box = null; }, 420);
    };
    el.querySelector('.ck-poke').addEventListener('pointerdown', () => { if (still) return; spin = 9; crumbs(C + 40, C + 60, 5); });
    el.querySelector('.ck-yes').addEventListener('click', () => {
      el.querySelector('h2').textContent = 'Yum.'; finish('yes', 'Thanks. Every film will play now.');
      if (still) { c.hidden = true; setTimeout(close, 1500); return; }
      [[-.5, 52, 44], [2.5, 60, 46], [1.15, 74, 48], [-1.9, 84, 52]].forEach((b, i) => setTimeout(() => bite(...b), i * 330));
      setTimeout(() => { gone = true; crumbs(C, C, 22); crunch(.35); }, 1330); setTimeout(close, 2300);
    });
    el.querySelector('.ck-no').addEventListener('click', () => {
      const film = finish('no', 'No problem. Everything else on the site works the same.');
      if (film) el.querySelector('#ck-say').textContent = 'No problem. Press play again if you change your mind.';
      el.querySelector('h2').textContent = 'Okay.';
      if (still) { c.hidden = true; setTimeout(close, 1500); return; }
      // roll off the card, drop to the floor of the window, bounce once and roll out of the picture
      const z = c.offsetWidth ? c.getBoundingClientRect().width / 300 : 1, r = c.getBoundingClientRect(), cx = r.left + 150 * z, cy = r.top + 150 * z;
      const fall = innerHeight - R * z - cy, edge = el.getBoundingClientRect().right + R * z * .4 - cx, out = innerWidth - cx + R * z * 2, deg = d => d / R / z * 57.3;
      const at = (px, py, offset, easing) => ({ transform: `translate(${px / z}px,${py / z}px) rotate(${deg(px)}deg)`, offset, easing });
      const mid = Math.max(edge + 60, edge + (out - edge) * .25), late = edge + (out - edge) * .5;
      c.animate([at(0, 0, 0, 'ease-in'), at(edge, 0, .3, 'cubic-bezier(.5,0,.9,.5)'), at(mid, fall, .48, 'ease-out'), at((mid + late) / 2, fall - 46, .58, 'ease-in'), at(late, fall, .68, 'linear'), at(out, fall, 1)], { duration: 1900, fill: 'forwards' });
      setTimeout(close, 2200);
    });
  }

  window.yailCookies = { ok: () => read() === 'yes', ask: then => open({ then, focus: true, say: 'This film plays through YouTube, which may set cookies. Accept and it starts right away.' }) };
  addEventListener('click', e => { if (e.target.closest?.('[data-cookies]')) { e.preventDefault(); open({ focus: true }); } });
  // the sales deck is shown to clients full screen, so it never asks by itself; neither does the PDF maker
  if (!read() && !document.body.classList.contains('sales') && !navigator.webdriver && !/Headless/.test(navigator.userAgent))
    setTimeout(() => { if (!read() && !box) open(); }, 2200);
})();
