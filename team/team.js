// Team page: every pass hangs on an elastic lanyard.
// Swing it sideways, or pull it down and let go: the lanyard snaps it up, it flies past the rail, spins, and drops back.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = 2600, K = 60, AIR = 1.1, ROPE_DAMP = 5, MAX_PULL = 320;

  /* ---------- sound ---------- */
  let ac;
  const audio = () => (ac ||= new (window.AudioContext || window.webkitAudioContext)());
  function thwip(power) { // rubber snap on release
    try {
      const a = audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(700 + power * 900, t + .14);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.05 + power * .07, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .2);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + .22);
    } catch {}
  }
  function tock(power) { // lanyard catching the pass
    try {
      const a = audio(), t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(260 + power * 120, t); o.frequency.exponentialRampToValueAtTime(120, t + .08);
      g.gain.setValueAtTime(Math.min(.08, .02 + power * .05), t); g.gain.exponentialRampToValueAtTime(.0001, t + .1);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + .12);
    } catch {}
  }

  /* ---------- one body per pass ---------- */
  const S = [...document.querySelectorAll('.hang')].map((li, i) => {
    const badge = li.querySelector('.badge'), lan = li.querySelector('.lanyard'), pass = li.querySelector('.pass');
    const L = parseFloat(getComputedStyle(li).getPropertyValue('--l')) || 80;
    const tilt = calm ? 0 : li.closest('.join') ? 18 : (i % 2 ? 1 : -1) * (24 + i * 4); // a little swing as the page opens
    return { li, badge, lan, pass, L, L0: Math.max(8, L - G / K), x: tilt, y: L, vx: 0, vy: 0, spin: 0, sv: 0, held: false, taut: true, flying: false };
  });

  let running = false, last = 0;
  function step(s, dt) {
    if (s.held) return true;
    const d = Math.hypot(s.x, s.y) || 1, ux = s.x / d, uy = s.y / d;
    let ax = -AIR * s.vx, ay = G - AIR * s.vy;
    const taut = d > s.L0;
    if (taut) { // the lanyard only pulls, never pushes
      const vr = s.vx * ux + s.vy * uy; // speed along the lanyard
      const f = K * (d - s.L0) + ROPE_DAMP * vr;
      ax -= f * ux; ay -= f * uy;
    }
    if (taut && !s.taut) { const hit = Math.abs(s.vx * ux + s.vy * uy); if (hit > 500) tock(Math.min(1, hit / 2000)); }
    s.taut = taut;
    s.vx += ax * dt; s.vy += ay * dt; s.x += s.vx * dt; s.y += s.vy * dt;
    // spin settles to the nearest full turn once it is back on the lanyard
    const off = s.spin - Math.round(s.spin / 360) * 360;
    s.sv += ((taut ? -40 : -2) * off - (taut ? 7 : .6) * s.sv) * dt; s.spin += s.sv * dt;
    const fly = s.y < s.L * .7 || Math.hypot(s.vx, s.vy) > 700;
    if (fly !== s.flying) { s.flying = fly; s.li.classList.toggle('flying', fly); }
    const rest = Math.abs(s.x) < .3 && Math.abs(s.y - s.L) < .6 && Math.hypot(s.vx, s.vy) < 2 && Math.abs(off) < .3 && Math.abs(s.sv) < 2;
    if (rest) { s.x = 0; s.y = s.L; s.vx = s.vy = s.sv = 0; s.spin = Math.round(s.spin / 360) * 360; }
    return !rest;
  }
  function draw(s) {
    const d = Math.hypot(s.x, s.y), ang = -Math.atan2(s.x, s.y) * 180 / Math.PI;
    s.badge.style.transform = `rotate(${ang.toFixed(2)}deg)`;
    s.lan.style.transform = `scaleY(${(d / s.L).toFixed(3)})`;
    s.pass.style.transform = `translateY(${(d - s.L).toFixed(1)}px) rotate(${s.spin.toFixed(1)}deg)`;
  }
  function frame(now) {
    // small fixed steps keep the stiff lanyard stable
    let dt = Math.min(.05, (now - last) / 1000); last = now;
    let moving = false;
    while (dt > 0) { const h = Math.min(dt, 1 / 240); for (const s of S) moving = step(s, h) || moving; dt -= h; }
    S.forEach(draw);
    running = moving || S.some(s => s.held);
    if (running) requestAnimationFrame(frame);
  }
  const go = () => { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  S.forEach(draw);
  if (!calm) setTimeout(go, 250);

  /* ---------- grab, pull, let go ---------- */
  for (const s of S) {
    let gx = 0, gy = 0, trail = [];
    const anchor = () => { const r = s.li.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 6]; };
    s.badge.addEventListener('pointerdown', e => {
      if (e.target.closest('a') || e.button > 0) return;
      const [ax, ay] = anchor();
      gx = e.clientX - ax - s.x; gy = e.clientY - ay - s.y;
      s.held = true; s.vx = s.vy = 0; trail = [[e.clientX, e.clientY, performance.now()]];
      s.badge.classList.add("held"); try { s.badge.setPointerCapture(e.pointerId); } catch {} audio(); go();
    });
    s.badge.addEventListener('pointermove', e => {
      if (!s.held) return;
      const [ax, ay] = anchor();
      let x = e.clientX - ax - gx, y = e.clientY - ay - gy;
      const d = Math.hypot(x, y), max = s.L + MAX_PULL;
      if (d > max) { x *= max / d; y *= max / d; }
      if (y < 10) y = 10; // can't push it up through the rail by hand
      s.x = x; s.y = y;
      trail.push([e.clientX, e.clientY, performance.now()]); if (trail.length > 6) trail.shift();
    });
    const drop = () => {
      if (!s.held) return;
      s.held = false; s.badge.classList.remove('held');
      const a = trail[0], b = trail[trail.length - 1], t = Math.max(.016, (b[2] - a[2]) / 1000);
      s.vx = Math.max(-2500, Math.min(2500, (b[0] - a[0]) / t)); s.vy = Math.max(-2500, Math.min(2500, (b[1] - a[1]) / t));
      const stretch = Math.hypot(s.x, s.y) - s.L;
      if (stretch > 60) {
        const p = Math.min(1, stretch / MAX_PULL);
        thwip(p);
        s.sv = (s.x >= 0 ? -1 : 1) * (420 + p * 900); // spins the way it was pulled
      }
      go();
    };
    s.badge.addEventListener('pointerup', drop); s.badge.addEventListener('pointercancel', drop);
    // a light nudge when the mouse brushes past
    s.badge.addEventListener('pointerenter', e => { if (calm || e.pointerType !== 'mouse' || s.held) return; s.vx += (e.movementX || 1) > 0 ? 160 : -160; go(); });
  }

  /* ---------- the blank pass: put your name on it ---------- */
  const join = document.getElementById('join'); if (!join) return;
  const $ = id => document.getElementById(id), pass = $('join-pass'), name = $('join-name'), link = $('join-go'), body = S.find(s => s.pass === pass);
  const nudge = v => { if (calm || body.held) return; body.vx += v; go(); };
  name.addEventListener('input', e => {
    const t = name.value.trim(), w = t.split(/\s+/).filter(Boolean), first = x => [...x][0] || '';
    pass.classList.toggle('named', !!t); $('join-h').textContent = t || 'Your name';
    pass.querySelector('.ph').dataset.i = (first(w[0] || '') + (w.length > 1 ? first(w[w.length - 1]) : '')).toUpperCase();
    nudge(name.value.length % 2 ? 70 : -70); // every letter taps the pass
  });
  name.addEventListener('keydown', e => { if (e.key === 'Enter') name.blur(); });
  join.addEventListener('change', e => {
    if (e.target.name !== 'join-role') return;
    const role = e.target.nextElementSibling.textContent;
    pass.classList.add('rolled'); $('join-r').textContent = role;
    link.textContent = `See the ${role} role`; link.href = `../careers/#${e.target.value}`;
    if (!calm && !body.held) { body.vy += 900; body.sv += 260; go(); }
  });
  // coming back with the browser's back button: the form is still filled in, so fill the pass too
  addEventListener('pageshow', () => { if (name.value) name.dispatchEvent(new Event('input')); join.querySelector('input:checked')?.dispatchEvent(new Event('change', { bubbles: true })); });
})();
