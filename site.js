// Panels shared by every page: menu, start a project, film player.
(() => {
const S3 = 'https://yourailens.s3.ap-south-1.amazonaws.com/website', $ = id => document.getElementById(id);
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'), f = e.target.closest('[data-film]'), d = e.target.closest('dialog');
  if (o) { $('menu').close(); $(o.dataset.open).showModal(); }
  else if (f) goWatch(f.dataset.film);
  else if (d && e.target.closest('.close')) d.close();
});
$('player')?.addEventListener('close', () => { const v = $('pv'); v.pause(); v.removeAttribute('src'); v.load(); });
$('form').addEventListener('submit', e => {
  e.preventDefault();
  location.href = `mailto:imagine@yailstudios.com?subject=${encodeURIComponent('Make this real: ' + $('who').value)}&body=${encodeURIComponent($('idea').value + '\n\n' + $('who').value)}`;
});
})();
