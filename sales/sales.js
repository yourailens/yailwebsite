// Sales deck: films play in place, one at a time. Without this script each poster links to the film's watch page.
(() => {
  const stop = a => { a.querySelector('video')?.remove(); a.classList.remove('playing'); };
  const play = a => {
    if (a.classList.contains('playing')) return;
    document.querySelectorAll('.vid.playing').forEach(stop);
    const v = document.createElement('video');
    v.src = a.dataset.src; v.controls = true; v.autoplay = true; v.playsInline = true;
    v.setAttribute('controlslist', 'nodownload noremoteplayback'); v.disablePictureInPicture = true;
    v.addEventListener('ended', () => stop(a));
    a.appendChild(v); a.classList.add('playing');
    v.play().catch(() => {});
  };
  document.querySelectorAll('.vid').forEach(a => {
    a.removeAttribute('href'); a.setAttribute('role', 'button'); a.tabIndex = 0;
    a.addEventListener('click', () => play(a));
    a.addEventListener('keydown', ev => { if ((ev.key === 'Enter' || ev.key === ' ') && !a.classList.contains('playing')) { ev.preventDefault(); play(a); } });
  });
})();
