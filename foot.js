// The footer on every page. The giant YAIL letters are soft keys: they squash under the cursor (or a finger) and spring back.
(() => {
const foot = document.getElementById('site-foot'); if (!foot) return;
const $ = s => foot.querySelector(s), mark = $('.ft-mark'), keys = [...foot.querySelectorAll('.ft-key')];

/* the time in Bangalore, and what the studio is up to */
const clock = $('.ft-time');
const tell = () => {
  const now = new Date(), h = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', hourCycle: 'h23' }).format(now);
  const t = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' }).format(now).toLowerCase();
  clock.textContent = `${t} in Bangalore. ` + (h < 6 ? 'Probably still rendering.' : h < 11 ? 'First coffee, first frame.' : h < 18 ? 'Cameras rolling.' : 'Deep in the edit.');
};
tell(); setInterval(tell, 20000);

const copy = $('.ft-copy'), mail = $('.ft-mail a');
copy.addEventListener('click', async () => {
  let ok = false;
  try { await navigator.clipboard.writeText(mail.textContent); ok = true; } catch {
    const r = document.createRange(); r.selectNodeContents(mail); const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    try { ok = document.execCommand('copy'); } catch {} if (ok) s.removeAllRanges(); // if copying is blocked, the address is left selected
  }
  copy.textContent = ok ? 'Copied' : 'Selected'; copy.classList.add('ok');
  setTimeout(() => { copy.textContent = 'Copy'; copy.classList.remove('ok'); }, 1800);
});
$('.ft-up').addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0 }); });

/* the top bar steps aside here: the footer has every link */
new IntersectionObserver(([e]) => document.documentElement.classList.toggle('at-foot', e.isIntersecting), { rootMargin: '0px 0px -62% 0px' }).observe(foot);

if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;

/* each letter drawn with its top pushed down by d (0 = the real logo); only the stems get shorter, so the strokes keep their weight */
const DRAW = [
  d => `M0 ${d}H20L46 ${38 + d}L72 ${d}H92L55 ${56 + d}V98H37V${56 + d}Z`,
  d => `M106 ${d - 14}H253V112H106ZM122 98L156 ${d}H172L206 98H188L164 ${24 + d * .8}L140 98ZM220 ${d}H237V98H220Z`,
  d => `M267 ${d}H284V82H337V98H267Z`,
];
const MID = [46, 179.5, 302], HALF = [46, 73.5, 35], DEEP = 39;
const s = keys.map(() => ({ d: 0, v: 0, to: 0 })); let raf = 0, last = 0;
const frame = t => {
  raf = 0; let dt = Math.min(.032, (t - last) / 1000 || .016), busy = false; last = t;
  s.forEach((k, i) => {
    for (let n = 0; n < 2; n++) { k.v += ((k.to - k.d) * 210 - k.v * 11) * dt / 2; k.d += k.v * dt / 2; }
    if (Math.abs(k.v) + Math.abs(k.to - k.d) < .05) { k.d = k.to; k.v = 0; } else busy = true;
    keys[i].setAttribute('d', DRAW[i](+Math.min(DEEP + 2, k.d).toFixed(2)));
  });
  if (busy) raf = requestAnimationFrame(frame);
};
const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
const press = e => {
  const m = mark.getBoundingClientRect(), x = (e.clientX - m.left) / m.width * 337, inside = e.clientY > m.top && e.clientY < m.bottom;
  s.forEach((k, i) => { const far = Math.max(0, Math.abs(x - MID[i]) - HALF[i]); k.to = inside ? DEEP * Math.max(0, 1 - far / 60) ** 1.5 : 0; }); go();
};
const free = () => { s.forEach(k => k.to = 0); go(); };
mark.addEventListener('pointermove', press); mark.addEventListener('pointerdown', press);
mark.addEventListener('pointerleave', free); mark.addEventListener('pointercancel', free);
mark.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') free(); });

/* arriving: the letters land one after another, squash and settle */
foot.classList.add('wait');
new IntersectionObserver(([e], o) => {
  if (!e.isIntersecting) return; o.disconnect(); foot.classList.remove('wait');
  s.forEach((k, i) => setTimeout(() => { k.v = 420; go(); }, 330 + i * 110));
}, { threshold: .35 }).observe(mark);
})();
