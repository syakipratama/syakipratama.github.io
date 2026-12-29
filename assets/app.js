const akar = document.documentElement, tombol = document.getElementById('tema');
function label() { tombol.textContent = akar.dataset.tema === 'gelap' ? 'Mode terang' : 'Mode gelap'; }
tombol.hidden = false; label();
tombol.addEventListener('click', () => {
  akar.dataset.tema = akar.dataset.tema === 'gelap' ? 'terang' : 'gelap';
  try { localStorage.setItem('tema', akar.dataset.tema); } catch (e) {}
  label();
});
const foto = document.querySelector('.cetakan');
if (foto) foto.addEventListener('click', () => foto.setAttribute('aria-pressed', foto.getAttribute('aria-pressed') !== 'true'));
const deret = [...document.querySelectorAll('.deret')];
if (deret.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let jalan = false;
  const geser = () => {
    jalan = false;
    for (const d of deret) {
      const r = d.getBoundingClientRect();
      const posisi = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
      d.style.setProperty('--geser', Math.max(-1, Math.min(1, posisi)) * 24 + 'px');
    }
  };
  addEventListener('scroll', () => { if (!jalan) { jalan = true; requestAnimationFrame(geser); } }, { passive: true });
  geser();
}
document.addEventListener('play', e => {
  document.querySelectorAll('video').forEach(v => { if (v !== e.target) v.pause(); });
}, true);
