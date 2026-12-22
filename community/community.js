// Community: the hero reel, clapping (the crowd gets up), the prompt switch and the join email.
(() => {
  const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the reel only plays while the stage is in view
  const reel = $('cm-reel');
  if (reel && !still) new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!reel.src) reel.src = reel.dataset.src; reel.play().catch(() => {}); } else reel.pause();
  }, { threshold: .15 }).observe(reel);

  /* sound, made on the spot: one clap is a short burst of noise; a crowd is a few of them, slightly apart */
  let ac, buf;
  function clap(n = 1) {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!ac) { ac = new AC(); buf = ac.createBuffer(1, ac.sampleRate * .09, ac.sampleRate); const a = buf.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.exp(-i / a.length * 7); }
    ac.resume?.();
    for (let i = 0; i < n; i++) {
      const t = ac.currentTime + (i ? Math.random() * .38 : 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; s.playbackRate.value = .85 + Math.random() * .4; f.type = 'bandpass'; f.frequency.value = 1100 + Math.random() * 900; f.Q.value = .9; g.gain.value = i ? .22 : .6;
      s.connect(f).connect(g).connect(ac.destination); s.start(t);
    }
  }
  function confetti(b, n) {
    if (still) return;
    const r = b.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'); p.className = 'cm-bit'; p.style.background = ['#1f33ff', '#8fa0ff', '#04060d', '#ffc83d'][i % 4]; document.body.append(p);
      const x = r.left + r.width / 2, y = r.top, dx = (Math.random() - .5) * 260, up = -70 - Math.random() * 150, spin = (Math.random() - .5) * 900;
      p.animate([{ transform: `translate(${x}px,${y}px)`, easing: 'cubic-bezier(.1,.7,.4,1)' }, { transform: `translate(${x + dx * .6}px,${y + up}px) rotate(${spin * .5}deg)`, easing: 'cubic-bezier(.5,0,.9,.6)', offset: .4 }, { transform: `translate(${x + dx}px,${y + 190}px) rotate(${spin}deg)`, opacity: 0 }], { duration: 1000 + Math.random() * 400 }).onfinish = () => p.remove();
    }
  }
  document.querySelectorAll('[data-shown]').forEach(film => {
    const b = film.querySelector('.cm-clap'), word = b.firstElementChild, crowd = [...film.querySelectorAll('.cm-crowd img')];
    const order = crowd.map((_, i) => i).sort((p, q) => Math.abs(p - (crowd.length - 1) / 2) - Math.abs(q - (crowd.length - 1) / 2)); // middle ones first
    let n = 0, sit;
    b.addEventListener('click', () => {
      n++; const up = Math.min(crowd.length, n); clap(1 + up * 2); navigator.vibrate?.(10);
      order.slice(0, up).forEach((i, k) => setTimeout(() => { crowd[i].classList.add('up', 'hop'); setTimeout(() => crowd[i].classList.remove('hop'), 130); }, k * 35));
      const all = n >= crowd.length; b.classList.toggle('hot', all); word.textContent = all ? 'Bravo!' : n > 1 ? 'Louder' : 'Again';
      confetti(b, all ? 16 : 5);
      clearTimeout(sit); sit = setTimeout(() => { crowd.forEach(c => c.classList.remove('up')); b.classList.remove('hot'); word.textContent = 'Clap'; n = 0; }, 2600);
    });
  });

  const sw = $('cm-switch'), tips = $('cm-tips');
  const flip = on => {
    sw.setAttribute('aria-checked', on); tips.classList.toggle('after', on);
    tips.querySelectorAll('.cm-b').forEach(p => p.setAttribute('aria-hidden', on)); tips.querySelectorAll('.cm-a').forEach(p => p.setAttribute('aria-hidden', !on));
  };
  flip(false);
  sw.addEventListener('click', () => { flip(sw.getAttribute('aria-checked') !== 'true'); navigator.vibrate?.(8); });

  /* join: writes the email, the visitor sends it */
  const form = $('jn-form'), note = $('jn-note'), to = 'contact@yailstudios.com', q = encodeURIComponent, v = id => $(id).value.trim();
  const mail = () => {
    $('jn-err').textContent = v('jn-name') ? '' : 'Add your name so we know who’s joining.';
    if (!v('jn-name')) { $('jn-name').focus(); return null; }
    const so = form.querySelector('[name=sofar]:checked')?.value;
    return { subject: `Community: ${v('jn-name')} wants to join`, body: ['Hi YAIL Studios,', '', `I'm ${v('jn-name')} and I'd like to join the community.`, v('jn-make') && `I want to make ${v('jn-make')}.`, so && `So far: ${so}.`].filter(l => l === '' || l).join('\n') };
  };
  form.addEventListener('submit', e => { e.preventDefault(); const m = mail(); if (m) { location.href = `mailto:${to}?subject=${q(m.subject)}&body=${q(m.body)}`; note.textContent = 'Your email app should be open. Press send there. If nothing opened, use Gmail or copy the message.'; } });
  $('jn-gmail').addEventListener('click', () => { const m = mail(); if (m) { window.open(`https://mail.google.com/mail/?view=cm&to=${to}&su=${q(m.subject)}&body=${q(m.body)}`, '_blank', 'noopener'); note.textContent = 'Gmail is open in a new tab. Press send there.'; } });
  $('jn-copy').addEventListener('click', async () => {
    const m = mail(); if (!m) return;
    try { await navigator.clipboard.writeText(m.body); note.textContent = `Copied. Paste it into an email to ${to}.`; } catch { note.textContent = `Your browser blocked copying. Write to ${to} instead.`; }
  });
})();
