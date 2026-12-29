const akar = document.documentElement;
const gerak = akar.classList.contains('gerak');
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const jepit = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

/* Pembuka: cahaya studio mengikuti kursor, potret bergeser tipis */
const buka = $('.buka'), potret = $('.potret'), judul = $('.judul');
if (buka && gerak && matchMedia('(hover: hover)').matches) {
  let tx = .72, ty = .24, x = tx, y = ty, jalan = false;
  const langkah = () => {
    x += (tx - x) * .08; y += (ty - y) * .08;
    buka.style.setProperty('--cx', x * 100 + '%'); buka.style.setProperty('--cy', y * 100 + '%');
    $('img', potret).style.translate = `${(.5 - x) * 26}px ${(.5 - y) * 14}px`;
    jalan = Math.abs(tx - x) + Math.abs(ty - y) > .001;
    if (jalan) requestAnimationFrame(langkah);
  };
  buka.addEventListener('pointermove', ev => {
    tx = ev.clientX / innerWidth; ty = ev.clientY / innerHeight;
    if (!jalan) { jalan = true; requestAnimationFrame(langkah); }
  });
}

/* SosMon: rumus Performance Score */
const panel = $('.panel');
if (panel) {
  const skor = $('.skor'), nilai = $('#nilai');
  let tampil = 0, sasaran = 0, bingkai;
  const angka = n => { skor.textContent = n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; };
  const lari = () => {
    tampil += (sasaran - tampil) * .16;
    if (Math.abs(sasaran - tampil) < .02) tampil = sasaran;
    angka(tampil); if (tampil !== sasaran) bingkai = requestAnimationFrame(lari);
  };
  const baru = () => {
    const m = {};
    $$('input', panel).forEach(i => {
      m[i.name] = +i.value; $('output', i.parentNode).textContent = (+i.value).toLocaleString('id-ID');
      i.style.setProperty('--v', (i.value - i.min) / (i.max - i.min) * 100 + '%');
    });
    sasaran = Math.round((m.likes + m.komentar + m.share + m.save) / m.views * 10000) / 100;
    nilai.textContent = sasaran >= 5 ? 'Sangat Baik' : sasaran >= 2 ? 'Baik' : sasaran >= 1 ? 'Cukup' : 'Kurang';
    cancelAnimationFrame(bingkai); gerak ? lari() : angka(sasaran);
  };
  panel.addEventListener('input', baru); baru();
}

/* Cuplikan tanpa suara; diklik membuka video penuh */
if (gerak) {
  const lihat = new IntersectionObserver(d => d.forEach(m => m.isIntersecting ? m.target.play().catch(() => {}) : m.target.pause()), { threshold: .2 });
  $$('.putar video').forEach(v => lihat.observe(v));
}
const kotak = $('dialog');
if (kotak) {
  $$('.putar').forEach(b => b.addEventListener('click', () => {
    const v = $('video', kotak); v.src = b.dataset.video; kotak.showModal(); v.play().catch(() => {});
  }));
  kotak.addEventListener('close', () => { const v = $('video', kotak); v.pause(); v.removeAttribute('src'); v.load(); });
  kotak.addEventListener('click', ev => { if (ev.target === kotak) kotak.close(); });
  $('button', kotak).addEventListener('click', () => kotak.close());
}

/* Gulir: menu, tumpukan lembar, teks Tentang */
const atas = $('.atas'), lembar = $$('.lembar'), paragraf = $('.tentang p');
if (paragraf && gerak) paragraf.innerHTML = paragraf.textContent.trim().split(/\s+/).map(k => `<i>${k}</i>`).join(' ');
const kata = $$('.tentang i');
let lalu = scrollY, antre = false;
const gulir = () => {
  antre = false;
  const H = innerHeight, y = scrollY;
  atas.classList.toggle('padat', y > (buka ? H * .9 : 40) || !buka);
  if (Math.abs(y - lalu) > 6) { atas.classList.toggle('sembunyi', y > lalu && y > 80); lalu = y; }
  if (!gerak) return;
  if (buka && y < H * 1.1) {
    const p = jepit(y / H);
    potret.style.transform = `scale(${1 + p * .08})`;
    judul.style.transform = `translateY(${-p * 90}px)`; judul.style.opacity = 1 - jepit((p - .35) / .4);
  }
  if (lembar[0] && getComputedStyle(lembar[0]).position === 'sticky') lembar.forEach((l, i) => {
    const n = lembar[i + 1]; if (!n) return;
    const p = jepit(1 - n.getBoundingClientRect().top / H);
    l.style.transform = p ? `scale(${1 - p * .05})` : '';
    l.style.filter = p ? `brightness(${1 - p * .3})` : '';
  });
  if (kata.length) { const r = paragraf.getBoundingClientRect(), n = jepit((H * .85 - r.top) / (r.height + H * .1)) * kata.length; kata.forEach((k, i) => k.classList.toggle('on', i < n)); }
};
addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(gulir); } }, { passive: true });
addEventListener('resize', gulir); gulir();
