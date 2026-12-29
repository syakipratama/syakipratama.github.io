const akar = document.documentElement;
const gerak = akar.classList.contains('gerak');
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const jepit = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const halus = t => t * t * (3 - 2 * t);

/* Cincin karya di pembuka: berputar mengitari nama, membesar saat digulir, bisa ditarik */
const buka = $('.buka');
if (buka) {
  const cincin = $('.cincin'), kartu = $$('img', cincin), nama = $('.panggung h1'), sapa = $('.sapa'), panggung = $('.panggung');
  let putar = 0, laju = 0, tarik = null, mulai = performance.now(), lalu = mulai, W, R, jalan = false, geserTotal = 0;
  const ukur = () => {
    W = jepit(innerWidth * .15, 118, 240);
    cincin.style.setProperty('--w', W + 'px');
    R = kartu.length * W * 1.1 / (Math.PI * 2);
    panggung.style.setProperty('--sudut', R * 2.4 + 'px');
  };
  const gambar = t => {
    const dt = Math.min(50, t - lalu); lalu = t;
    const r = buka.getBoundingClientRect();
    const p = gerak ? jepit(-r.top / Math.max(1, r.height - innerHeight)) : 0, e = halus(p);
    if (gerak) {
      if (!tarik) { putar += dt * .0085 + laju * dt; laju *= Math.pow(.94, dt / 16); }
    }
    const masuk = gerak ? 1 - Math.pow(1 - jepit((t - mulai - 150) / 1500), 4) : 1;
    const sudut = putar + p * 150 - (1 - masuk) * 120;
    cincin.style.transform = `translate3d(0,${(1 - e) * innerHeight * (innerWidth < 800 ? .055 : .09)}px,${-R * .5 + e * R * (innerWidth < 800 ? .95 : 1)}px) rotateZ(${-9 * (1 - e)}deg) rotateX(${-15 * (1 - e) - 1}deg)`;
    kartu.forEach((k, i) => {
      const a = i * 360 / kartu.length + sudut, belakang = Math.cos(a * Math.PI / 180) < 0;
      k.style.transform = `rotateY(${a}deg) translateZ(${R * (.25 + .75 * masuk)}px) scale(${belakang ? -masuk : masuk},${masuk})`;
    });
    nama.style.opacity = 1 - jepit((p - .3) / .35);
    nama.style.transform = `translateZ(0) scale(${1 - e * .18})`;
    sapa.style.opacity = 1 - jepit(p / .22);
    sapa.style.visibility = p > .22 ? 'hidden' : '';
    if (jalan) requestAnimationFrame(gambar);
  };
  ukur(); gambar(mulai + 9999); mulai = lalu = performance.now();
  addEventListener('resize', () => { ukur(); if (!gerak) gambar(performance.now()); });
  if (gerak) {
    new IntersectionObserver(([m]) => {
      if (m.isIntersecting && !jalan) { jalan = true; lalu = performance.now(); requestAnimationFrame(gambar); }
      else if (!m.isIntersecting) jalan = false;
    }).observe(buka);
    panggung.addEventListener('pointerdown', ev => { if (!ev.target.closest('a')) { tarik = { x: ev.clientX, t: ev.timeStamp }; geserTotal = 0; } });
    addEventListener('pointermove', ev => {
      if (!tarik) return;
      const dx = ev.clientX - tarik.x, dt = Math.max(1, ev.timeStamp - tarik.t);
      putar += dx * .14; laju = jepit(dx * .14 / dt, -.25, .25); geserTotal += Math.abs(dx);
      tarik = { x: ev.clientX, t: ev.timeStamp };
    });
    for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { tarik = null; });
  }
  cincin.addEventListener('click', ev => {
    const ke = ev.target.dataset.ke;
    if (ke && geserTotal < 8) location.href = ke;
  });
}

/* SosMon: rumus Performance Score */
const hitung = $('.hitung');
if (hitung) {
  const fmt = n => n.toLocaleString('id-ID'), skor = $('.skor'), kata = $('#nilai');
  let tampil = 0, sasaran = 0, bingkai;
  const angka = n => { skor.textContent = n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; };
  const lari = () => {
    tampil += (sasaran - tampil) * .16;
    if (Math.abs(sasaran - tampil) < .02) tampil = sasaran;
    angka(tampil); if (tampil !== sasaran) bingkai = requestAnimationFrame(lari);
  };
  const baru = () => {
    const m = {};
    $$('input', hitung).forEach(i => { m[i.name] = +i.value; i.previousElementSibling.textContent = fmt(+i.value); });
    sasaran = Math.round((m.likes + m.komentar + m.share + m.save) / m.views * 10000) / 100;
    kata.textContent = sasaran >= 5 ? 'Sangat Baik' : sasaran >= 2 ? 'Baik' : sasaran >= 1 ? 'Cukup' : 'Kurang';
    cancelAnimationFrame(bingkai); gerak ? lari() : angka(sasaran);
  };
  hitung.addEventListener('input', baru); baru();
}

/* Cuplikan tanpa suara berputar saat terlihat; diklik membuka video penuh */
if (gerak) {
  const lihat = new IntersectionObserver(d => d.forEach(m => m.isIntersecting ? m.target.play().catch(() => {}) : m.target.pause()), { threshold: .2 });
  $$('.putar video').forEach(v => lihat.observe(v));
}
const kotak = $('dialog');
$$('.putar').forEach(b => b.addEventListener('click', () => {
  const v = $('video', kotak); v.src = b.dataset.video; kotak.showModal(); v.play().catch(() => {});
}));
if (kotak) {
  kotak.addEventListener('close', () => { const v = $('video', kotak); v.pause(); v.removeAttribute('src'); v.load(); });
  kotak.addEventListener('click', ev => { if (ev.target === kotak) kotak.close(); });
  $('button', kotak).addEventListener('click', () => kotak.close());
}

/* Latar berganti terang dan gelap mengikuti bagian yang sedang dibaca */
const bagian = $$('[data-latar]');
const paragraf = $('.tentang p');
if (paragraf && gerak) paragraf.innerHTML = paragraf.textContent.trim().split(/\s+/).map(k => `<i>${k}</i>`).join(' ');
const kata = $$('.tentang p i'), geser = $('.geser'), rel = $('.rel'), hp = $('.hp'), lebar = $('.lebar'), film = $$('.film .putar'), foto = $('.tentang figure');
let jauh = 0;
const siap = () => {
  if (geser && gerak) { jauh = Math.max(0, rel.scrollWidth - innerWidth); geser.style.setProperty('--tinggi', jauh + innerHeight + 'px'); }
};
const gulir = () => {
  antre = false;
  const H = innerHeight;
  let tema = 'terang';
  for (const b of bagian) if (b.getBoundingClientRect().top < H * .5) tema = b.dataset.latar;
  akar.dataset.tema = tema;
  if (!gerak) return;
  if (geser) rel.style.transform = `translate3d(${-jauh * jepit(-geser.getBoundingClientRect().top / Math.max(1, jauh))}px,0,0)`;
  if (hp) { const r = hp.getBoundingClientRect(); hp.style.setProperty('--p', halus(jepit((H - r.top) / (H * .85)))); }
  if (lebar) { const r = lebar.getBoundingClientRect(); lebar.style.setProperty('--p', halus(jepit((H * .35 - r.top) / (H * .9)))); }
  film.forEach((f, i) => { const r = f.parentNode.getBoundingClientRect(); f.style.setProperty('--y', (r.top + r.height / 2 - H / 2) / H * [40, 130, -30][i] + 'px'); });
  if (foto) { const r = foto.getBoundingClientRect(); $('img', foto).style.setProperty('--y', jepit((r.top - H * .12) / H, -1, 1) * -5 + '%'); }
  if (kata.length) { const r = paragraf.getBoundingClientRect(), n = jepit((H * .78 - r.top) / (r.height + H * .12)) * kata.length; kata.forEach((k, i) => k.classList.toggle('on', i < n)); }
};
let antre = false;
addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(gulir); } }, { passive: true });
addEventListener('resize', () => { siap(); gulir(); });
addEventListener('load', () => { siap(); gulir(); });
siap(); gulir();
