// Services list, contact form and copy buttons.
(() => {
  const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  async function copy(text) { // clipboard first, the old way if the browser blocks it
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const t = Object.assign(document.createElement('textarea'), { value: text }); t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} t.remove(); return ok;
  }
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
    const ok = await copy(b.dataset.copy); b.textContent = ok ? 'Copied' : 'Select it'; b.classList.toggle('ok', ok);
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('ok'); }, 1800);
  }));

  // services: tap Add, the list follows you down the page and opens the contact form filled in
  const list = $('sv-list');
  if (list) {
    const adds = [...document.querySelectorAll('.sv-add')];
    const show = () => {
      const on = adds.filter(b => b.getAttribute('aria-pressed') === 'true');
      list.hidden = !on.length; $('sv-names').textContent = on.map(b => b.dataset.name).join(', ');
      $('sv-send').href = '../contact/' + (on.length ? '#' + on.map(b => b.dataset.add).join('+') : '');
    };
    adds.forEach(b => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', on); b.textContent = on ? 'Added' : 'Add'; navigator.vibrate?.(8); show();
    }));
    addEventListener('pageshow', e => { if (e.persisted) show(); });
  }

  // contact
  const form = $('ct-form');
  if (form) {
    const needs = [...form.querySelectorAll('[name=need]')], man = document.querySelector('.ct-man');
    const picked = location.hash.slice(1).split('+'); needs.forEach(n => { if (picked.includes(n.value)) n.checked = true; });
    const ring = () => { if (still) return; man.classList.remove('ring'); void man.offsetWidth; man.classList.add('ring'); };
    needs.forEach(n => n.addEventListener('change', ring)); man.addEventListener('click', ring);
    const message = () => {
      const v = id => $(id).value.trim(), want = needs.filter(n => n.checked).map(n => n.nextElementSibling.textContent);
      const gap = !v('ct-name') ? 'ct-name' : !v('ct-idea') && !want.length ? 'ct-idea' : '';
      $('ct-err').textContent = gap === 'ct-name' ? 'Add your name so we know who to reply to.' : gap ? 'Pick what you need, or tell us the idea in a line or two.' : '';
      if (gap) { $(gap).focus(); return null; }
      const lines = [`Hi YAIL Studios,`, '', `I'm ${v('ct-name')}${v('ct-co') ? ' from ' + v('ct-co') : ''}.`];
      if (want.length) lines.push(`We need: ${want.join(', ')}`);
      if (v('ct-when')) lines.push(`When: ${v('ct-when')}`);
      if (v('ct-idea')) lines.push('', v('ct-idea'));
      return { subject: `New project: ${v('ct-co') || v('ct-name')}`, body: lines.join('\n') };
    };
    const to = 'imagine@yailstudios.com', q = encodeURIComponent, note = $('ct-note');
    form.addEventListener('submit', e => {
      e.preventDefault(); const m = message(); if (!m) return;
      note.textContent = 'Your email app should open now. If nothing happens, use one of the other two buttons.';
      location.href = `mailto:${to}?subject=${q(m.subject)}&body=${q(m.body)}`;
    });
    $('ct-gmail').addEventListener('click', () => {
      const m = message(); if (!m) return;
      open(`https://mail.google.com/mail/?view=cm&fs=1&to=${q(to)}&su=${q(m.subject)}&body=${q(m.body)}`, '_blank', 'noopener');
      note.textContent = 'Gmail opens in a new tab with everything filled in. Press send there.';
    });
    $('ct-copy').addEventListener('click', async () => {
      const m = message(); if (!m) return;
      note.textContent = await copy(m.body) ? `Copied. Paste it into an email to ${to}.` : `Your browser blocked copying. Write to ${to} instead.`;
    });
    const clock = () => $('ct-time').textContent = `It’s ${new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date())} here.`;
    clock(); setInterval(clock, 20000);
  }

  // page not found: hold the still picture for people who prefer less motion
  if (still) document.querySelector('.nf-film')?.pause();
})();
