// Gallery (front door, Films, Stills): sliding lane switch, film hover previews, stills lightbox.
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ac;
  const tap = (f = 520) => {
    try {
      ac ||= new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + .07);
      g.gain.setValueAtTime(.05, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .1);
    } catch {}
  };

  /* ---------- lane switch ---------- */
  const lanes = $$('.lanes button'), thumb = $('.lane-thumb');
  if (lanes.length) {
    const place = b => { thumb.style.width = b.offsetWidth + 'px'; thumb.style.transform = `translateX(${b.offsetLeft}px)`; };
    const pick = b => {
      const lane = b.dataset.lane;
      lanes.forEach(x => x.setAttribute('aria-selected', x === b)); place(b); tap(lane === 'All' ? 440 : 560);
      for (const it of $$('.gal [data-lane]:not([role])')) {
        const show = lane === 'All' || it.dataset.lane === lane;
        it.classList.toggle('off', !show);
        if (show && !still) { it.classList.remove('pop'); void it.offsetWidth; it.classList.add('pop'); }
      }
    };
    lanes.forEach(b => b.addEventListener('click', () => pick(b)));
    addEventListener('resize', () => place(lanes.find(b => b.getAttribute('aria-selected') === 'true')));
    const first = () => { thumb.style.transition = 'none'; place(lanes.find(b => b.getAttribute('aria-selected') === 'true')); void thumb.offsetWidth; thumb.style.transition = ''; };
    first(); document.fonts?.ready.then(first);
  }

  /* ---------- sticky toolbar shadow ---------- */
  const bar = $('.gal-bar');
  if (bar) {
    const stuck = () => bar.classList.toggle('stuck', scrollY > 50 && bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 1);
    addEventListener('scroll', stuck, { passive: true }); stuck();
  }

  /* ---------- film hover previews ---------- */
  if (matchMedia('(hover: hover)').matches) for (const a of $$('.gf')) {
    const v = a.querySelector('video'); let timer;
    a.addEventListener('mouseenter', () => { timer = setTimeout(() => { if (!v.src) v.src = a.dataset.p; v.currentTime = 0; v.play().then(() => a.classList.add('on')).catch(() => {}); }, 180); });
    a.addEventListener('mouseleave', () => { clearTimeout(timer); a.classList.remove('on'); v.pause(); });
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('.gf, .door, .gal-swap'); if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); tap(620); location.href = a.getAttribute('href');
  });

  /* ---------- stills lightbox ---------- */
  const lb = $('#lb');
  if (!lb) return;
  const img = $('#lb-img');
  let list = [], at = 0;
  function show(i) {
    at = (i + list.length) % list.length;
    const b = list[at];
    img.classList.add('swap');
    const next = new Image(); next.src = b.dataset.full;
    const put = () => {
      img.src = next.src; img.width = +b.dataset.w; img.height = +b.dataset.h; img.alt = b.dataset.title;
      $('#lb-title').textContent = b.dataset.title;
      $('#lb-who').textContent = b.dataset.who || b.dataset.kind;
      $('#lb-n').textContent = `${at + 1} / ${list.length}`;
      requestAnimationFrame(() => img.classList.remove('swap'));
    };
    next.decode ? next.decode().then(put, put) : (next.onload = put);
    [1, -1].forEach(d => { const n = list[(at + d + list.length) % list.length]; if (n) new Image().src = n.dataset.full; });
  }
  $$('.gs').forEach(b => b.addEventListener('click', () => { list = $$('.gs:not(.off)'); tap(480); lb.showModal(); show(list.indexOf(b)); }));
  $('#lb-x').onclick = () => lb.close();
  $('#lb-prev').onclick = () => { tap(400); show(at - 1); };
  $('#lb-next').onclick = () => { tap(600); show(at + 1); };
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); tap(400); show(at - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); tap(600); show(at + 1); }
  });
  let sx = null;
  img.addEventListener('pointerdown', e => { sx = e.clientX; });
  img.addEventListener('pointerup', e => { if (sx === null) return; const d = e.clientX - sx; sx = null; if (Math.abs(d) > 50) { tap(d < 0 ? 600 : 400); show(at + (d < 0 ? 1 : -1)); } });
  img.addEventListener('contextmenu', e => e.preventDefault());
})();
