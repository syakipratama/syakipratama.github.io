const akar = document.documentElement;
const gerak = akar.classList.contains('gerak');
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const jepit = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const NS = 'http://www.w3.org/2000/svg';
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };
const lebar = () => innerWidth >= 900;

/* Tali: garis yang bergetar saat dipetik dan bisa ditarik */
class Tali {
  constructor(path, n = 26) { this.path = path; this.n = n; this.d = new Float32Array(n); this.v = new Float32Array(n); this.pegang = null; }
  atur(ax, ay, bx, by, lendut = 0) { Object.assign(this, { ax, ay, bx, by, lendut }); this.gambar(); }
  dasar(t) { return this.ay + (this.by - this.ay) * t + this.lendut * 4 * t * (1 - t); }
  y(x) { const t = (x - this.ax) / (this.bx - this.ax); return t < 0 || t > 1 ? null : this.dasar(t) + this.d[Math.round(t * (this.n - 1))]; }
  petik(x, dorong) {
    const c = (x - this.ax) / (this.bx - this.ax) * (this.n - 1);
    for (let i = 1; i < this.n - 1; i++) this.v[i] += dorong * Math.exp(-((i - c) ** 2) / 7);
  }
  langkah() {
    const { d, v, n } = this; let aktif = 0;
    for (let s = 0; s < 3; s++) {
      for (let i = 1; i < n - 1; i++) v[i] = (v[i] + .3 * (d[i - 1] - 2 * d[i] + d[i + 1]) - .004 * d[i]) * .985;
      for (let i = 1; i < n - 1; i++) d[i] += v[i];
      if (this.pegang) {
        const { x, y } = this.pegang, c = jepit((x - this.ax) / (this.bx - this.ax), .06, .94) * (n - 1), tuju = y - this.dasar(c / (n - 1));
        for (let i = 1; i < n - 1; i++) { d[i] += (tuju * (i < c ? i / c : (n - 1 - i) / (n - 1 - c)) - d[i]) * .35; v[i] = 0; }
      }
    }
    for (let i = 0; i < n; i++) aktif = Math.max(aktif, Math.abs(d[i]) + Math.abs(v[i]));
    this.gambar(); return aktif > .05 || !!this.pegang;
  }
  gambar() {
    const p = i => { const t = i / (this.n - 1); return [this.ax + (this.bx - this.ax) * t, this.dasar(t) + this.d[i]]; };
    let [x, y] = p(0), s = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let i = 1; i < this.n - 1; i++) { const a = p(i), b = p(i + 1); s += `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; }
    [x, y] = p(this.n - 1); this.path.setAttribute('d', s + `L${x.toFixed(1)} ${y.toFixed(1)}`);
  }
}
/* Menghubungkan sekumpulan tali dengan kursor atau jari */
function senar(wadah, tali, tata, sesudah = () => {}) {
  let jalan = false, akhir = null, ditarik = null;
  const putar = () => { let a = false; for (const t of tali) a = t.langkah() || a; sesudah(); jalan = a; if (a) requestAnimationFrame(putar); };
  const mulai = () => { if (!jalan) { jalan = true; requestAnimationFrame(putar); } };
  const pos = ev => { const r = wadah.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; };
  const ukur = () => { tata(); sesudah(); };
  ukur(); addEventListener('resize', ukur); document.fonts?.ready.then(ukur);
  if (!gerak) return { petik() {} };
  wadah.addEventListener('pointermove', ev => {
    const p = pos(ev);
    if (ditarik) { ditarik.pegang = p; mulai(); }
    else if (akhir) for (const t of tali) {
      const y = t.y(p.x); if (y === null) continue;
      if ((akhir.y - y) * (p.y - y) <= 0 && akhir.y !== p.y) { t.petik(p.x, jepit((p.y - akhir.y) * .28, -9, 9)); mulai(); }
    }
    akhir = p;
  });
  wadah.addEventListener('pointerleave', () => { akhir = null; });
  wadah.addEventListener('pointerdown', ev => {
    if (ev.target.closest('a,button,input')) return;
    const p = pos(ev); let dekat = 60;
    for (const t of tali) { const y = t.y(p.x); if (y !== null && Math.abs(y - p.y) < dekat) { dekat = Math.abs(y - p.y); ditarik = t; } }
    if (ditarik) { ditarik.pegang = p; mulai(); if (ev.pointerType === 'mouse') ev.preventDefault(); }
  });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (ditarik) { ditarik.pegang = null; ditarik = null; mulai(); } });
  return { petik: (i, x, d) => { tali[i].petik(x, d); mulai(); } };
}

/* Pembuka */
const buka = $('.buka');
if (buka) {
  const potret = $('.potret'), tangan = $('.tangan'), svg = $('.senar', buka), simpul = $('.simpul', svg), teks = $$('text', svg);
  const tali = $$('.garis', svg).map(p => new Tali(p));
  const tata = () => {
    const W = buka.clientWidth, H = buka.clientHeight, sisi = parseFloat(getComputedStyle($('.judul')).left);
    const h = lebar() ? Math.max(H * 1.06, 620) : Math.max(H * .94, W * 1.5), s = h / 1536, w = 1024 * s, jarak = 467 * s, genggam = 60 * s;
    let x0 = (W - w) / 2;
    if (lebar()) {
      const f = (W - sisi * 2 - jarak - genggam * 2 - 44) / 12.55;
      x0 = sisi + f * 5.35 + 22 + genggam - 345 * s;
      teks.forEach(t => t.setAttribute('font-size', f));
    }
    for (const e of [potret, tangan]) Object.assign(e.style, { width: w + 'px', height: h + 'px', left: x0 + 'px', top: 0 });
    const oy = 0;
    const kx = x0 + 345 * s, ky = oy + 768 * s, nx = x0 + 812 * s, ny = oy + 748 * s;
    tali[0].atur(-30, ky + H * .05, kx, ky, H * .012); tali[1].atur(kx, ky, nx, ny, H * .075); tali[2].atur(nx, ny, W + 30, ny - H * .05, H * .012);
    const L = tali[2].path.getTotalLength();
    if (lebar()) { teks[0].firstElementChild.setAttribute('startOffset', sisi + 30); teks[1].firstElementChild.setAttribute('startOffset', genggam + 22); }
  };
  const s = senar(buka, tali, tata, () => {
    const x = (tali[1].ax + tali[1].bx) / 2; simpul.setAttribute('transform', `translate(${x} ${tali[1].y(x)})`);
  });
  const siap = () => { buka.classList.add('siap'); setTimeout(() => { s.petik(0, tali[0].bx * .5, -7); s.petik(1, (tali[1].ax + tali[1].bx) / 2, 9); s.petik(2, (tali[2].ax + tali[2].bx) / 2, -7); }, 350); };
  document.fonts ? document.fonts.ready.then(siap) : siap();
}

/* SosMon: garis grafik dengan lima titik; rumus Performance Score */
const grafik = $('.grafik');
if (grafik) {
  const skor = $('.skor'), nilai = $('#nilai'), kanvas = $('.kanvas'), garis = $('.senar path', kanvas), titik = $$('.senar rect', kanvas), masuk = $$('input', kanvas);
  let tampil = 0, sasaran = 0, bingkai;
  const angka = n => { skor.textContent = n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; };
  const lari = () => {
    tampil += (sasaran - tampil) * .16;
    if (Math.abs(sasaran - tampil) < .02) tampil = sasaran;
    angka(tampil); if (tampil !== sasaran) bingkai = requestAnimationFrame(lari);
  };
  const baru = () => {
    const m = {}, W = kanvas.clientWidth, H = kanvas.clientHeight;
    const p = masuk.map((i, k) => {
      m[i.name] = +i.value; $(`[data-n=${i.name}]`).textContent = (+i.value).toLocaleString('id-ID');
      return [(k + .5) * W / 5, 22 + (1 - (i.value - i.min) / (i.max - i.min)) * (H - 44)];
    });
    let d = `M${p[0]}`; for (let k = 1; k < p.length; k++) { const c = (p[k][0] - p[k - 1][0]) * .45; d += `C${p[k - 1][0] + c} ${p[k - 1][1]} ${p[k][0] - c} ${p[k][1]} ${p[k]}`; }
    garis.setAttribute('d', d); titik.forEach((t, k) => { t.setAttribute('x', p[k][0] - 11); t.setAttribute('y', p[k][1] - 11); });
    sasaran = Math.round((m.likes + m.komentar + m.share + m.save) / m.views * 10000) / 100;
    nilai.textContent = sasaran >= 5 ? 'Sangat Baik' : sasaran >= 2 ? 'Baik' : sasaran >= 1 ? 'Cukup' : 'Kurang';
    cancelAnimationFrame(bingkai); gerak ? lari() : angka(sasaran);
  };
  kanvas.addEventListener('input', baru); addEventListener('resize', baru); baru();
}

/* Scootermaal: garis jadi jalan menanjak dari 2.000 ke 11.000 */
const jalanan = $('.jalanan');
let jalanMotor = () => {};
if (jalanan) {
  const path = $('path', jalanan), motor = $('img', jalanan), awal = $('.awal', jalanan), ujung = $('.akhir', jalanan); let L = 0, p0 = 1;
  const ukur = () => {
    const W = jalanan.clientWidth, H = jalanan.clientHeight, d = lebar(), a = H * (d ? .87 : .8), b = H * (d ? .77 : .56), s = parseFloat(getComputedStyle(jalanan.parentNode).paddingLeft);
    path.setAttribute('d', `M-20 ${a}C${W * .3} ${a} ${W * .33} ${a} ${W * .45} ${(a + b) / 2}S${W * .57} ${b} ${W * .68} ${b}L${W + 20} ${b}`); L = path.getTotalLength();
    awal.style.cssText = `left:${s}px;top:${a + 18}px`; ujung.style.cssText = `right:${s}px;top:${b + (d ? 26 : 18)}px`; jalanMotor(p0);
  };
  jalanMotor = p => {
    p0 = p; const w = motor.clientWidth, h = w * 514 / 600, W = jalanan.clientWidth;
    const l = (W * .05 + p * (W * .9 - w)) + w * .5 + 20, q = path.getPointAtLength(jepit(l, 0, L)), r = path.getPointAtLength(jepit(l + w * .3, 0, L)), k = path.getPointAtLength(jepit(l - w * .3, 0, L));
    motor.style.transformOrigin = '50% 100%';
    motor.style.transform = `translate(${q.x - w / 2}px,${(r.y + k.y) / 2 - h + 1}px) rotate(${Math.atan2(r.y - k.y, r.x - k.x)}rad)`;
    ujung.firstElementChild.textContent = Math.round((2000 + 9000 * p) / 100).toLocaleString('id-ID').replace('.', '') * 100 >= 11000 ? '11.000' : (Math.round((2000 + 9000 * p) / 100) * 100).toLocaleString('id-ID');
  };
  ukur(); addEventListener('resize', ukur); addEventListener('load', ukur);
}

/* Throne: garis jadi tali ring. Kontak: garis terakhir */
const ring = $('.throne');
if (ring) { const t = $$('.tali path', ring).map(p => new Tali(p)); senar(ring, t, () => { const W = ring.clientWidth, H = ring.clientHeight; t.forEach((x, i) => x.atur(-20, H * (.33 + i * .085), W + 20, H * (.31 + i * .085), H * .012)); }); }
const kontak = $('.kontak');
if (kontak) { const t = $$('.tali path', kontak).map(p => new Tali(p)); senar(kontak, t, () => { const W = kontak.clientWidth, H = kontak.clientHeight, y = lebar() ? .69 : .1; t[0].atur(-20, H * y, W + 20, H * (y - .02), H * .02); }); }

/* Live3i: garis jadi kabel prototipe; telepon bisa digeser */
const live = $('.live');
let kabel = () => {};
if (live) {
  const hp = $$('.hp', live), svg = $('.tali', live), pw = $$('path', svg), bulat = $$('circle', svg), h3 = $('h3', live);
  kabel = () => {
    if (!lebar()) return;
    const o = live.getBoundingClientRect(), k = live.clientWidth / o.width, r = e => { const b = e.getBoundingClientRect(); return { l: (b.left - o.left) * k, r: (b.right - o.left) * k, t: (b.top - o.top) * k, h: b.height * k }; };
    const a = r(h3), b = r(hp[0]), c = r(hp[1]), ay = a.t + a.h * 2.1, P = [[[a.l + 12, ay], [b.l - 4, b.t + b.h * .5]], [[b.r + 4, b.t + b.h * .635], [c.l - 4, c.t + c.h * .33]]];
    P.forEach(([m, n], i) => { const j = Math.max(60, Math.abs(n[0] - m[0]) * .5); pw[i].setAttribute('d', `M${m}C${m[0] + j} ${m[1]} ${n[0] - j} ${n[1]} ${n}`); [m, n].forEach((q, z) => { bulat[i * 2 + z].setAttribute('cx', q[0]); bulat[i * 2 + z].setAttribute('cy', q[1]); }); });
  };
  kabel(); addEventListener('resize', kabel); addEventListener('load', kabel);
  if (gerak) hp.forEach(e => {
    let x = 0, y = 0, m = null; const taruh = () => { e.style.transform = `translate(${x}px,${y}px) rotate(${x * .03}deg)`; kabel(); };
    e.addEventListener('pointerdown', ev => { m = { x: ev.clientX - x, y: ev.clientY - y }; e.setPointerCapture(ev.pointerId); if (ev.pointerType === 'mouse') ev.preventDefault(); });
    e.addEventListener('pointermove', ev => { if (m) { x = jepit(ev.clientX - m.x, -260, 260); y = jepit(ev.clientY - m.y, -140, 140); taruh(); } });
    const lepas = () => { if (!m) return; m = null; let vx = 0, vy = 0; const balik = () => { if (m) return; vx = (vx - x * .09) * .78; vy = (vy - y * .09) * .78; x += vx; y += vy; if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) < .3) { x = y = 0; taruh(); return; } taruh(); requestAnimationFrame(balik); }; balik(); };
    e.addEventListener('pointerup', lepas); e.addEventListener('pointercancel', lepas);
  });
}

/* Drama: garis jadi linimasa yang bisa digeser */
const waktu = $('.waktu');
if (waktu) {
  const v = $('.layar video'); let geser = false;
  const ke = ev => { const r = waktu.getBoundingClientRect(), p = jepit((ev.clientX - r.left) / r.width); waktu.style.setProperty('--w', p * 100 + '%'); if (v.duration) v.currentTime = p * v.duration; else v.load(); };
  waktu.addEventListener('pointerdown', ev => { geser = true; waktu.setPointerCapture(ev.pointerId); v.pause(); ke(ev); });
  waktu.addEventListener('pointermove', ev => { if (geser) ke(ev); });
  waktu.addEventListener('pointerup', () => { geser = false; if (gerak) v.play().catch(() => {}); });
  v.addEventListener('timeupdate', () => { if (!geser && v.duration) waktu.style.setProperty('--w', v.currentTime / v.duration * 100 + '%'); });
}

/* Cuplikan tanpa suara */
if (gerak) {
  const lihat = new IntersectionObserver(d => d.forEach(m => m.isIntersecting ? m.target.play().catch(() => {}) : m.target.pause()), { threshold: .2 });
  $$('.putar video').forEach(v => lihat.observe(v));
}

/* Penampil gambar dan video */
const kotak = $('dialog'), kv = $('video', kotak), ki = $('img', kotak), hit = $('.alat span', kotak);
let deret = [], ke = 0;
const tunjuk = i => {
  ke = (i + deret.length) % deret.length; const b = deret[ke], vid = b.dataset.video;
  kv.pause(); kv.hidden = !vid; ki.hidden = !!vid;
  if (vid) { kv.src = vid; kv.play().catch(() => {}); } else { const g = $('img', b); ki.src = g.src; ki.alt = g.alt; }
  hit.textContent = `${ke + 1} / ${deret.length}`; $$('.pindah', kotak).forEach(x => { x.hidden = deret.length < 2; }); hit.hidden = deret.length < 2;
};
const bukaKotak = (d, i) => { deret = d; kotak.showModal(); tunjuk(i); };
$$('.putar').forEach(b => b.addEventListener('click', () => { const d = $$('.putar', b.closest('.isi')); bukaKotak(d, d.indexOf(b)); }));
$$('.jajar').forEach(j => { const d = $$('button', j); d.forEach((b, i) => b.addEventListener('click', () => bukaKotak(d, i))); });
kotak.addEventListener('close', () => { kv.pause(); kv.removeAttribute('src'); kv.load(); });
kotak.addEventListener('click', ev => { if (ev.target === kotak) kotak.close(); });
$('.tutup', kotak).addEventListener('click', () => kotak.close());
$$('.pindah', kotak).forEach((b, i) => b.addEventListener('click', () => tunjuk(ke + (i ? 1 : -1))));
kotak.addEventListener('keydown', ev => { if (ev.target === kv) return; if (ev.key === 'ArrowRight') tunjuk(ke + 1); if (ev.key === 'ArrowLeft') tunjuk(ke - 1); });

/* Rak galeri dan saringan */
$$('.rak').forEach(r => {
  const j = $('.jajar', r); if (!j) return;
  const [a, b] = $$('.panah button', r);
  const cek = () => { a.disabled = j.scrollLeft < 4; b.disabled = j.scrollLeft > j.scrollWidth - j.clientWidth - 4; a.parentNode.style.visibility = a.disabled && b.disabled ? 'hidden' : ''; };
  a.onclick = () => j.scrollBy({ left: -j.clientWidth * .8, behavior: gerak ? 'smooth' : 'auto' }); b.onclick = () => j.scrollBy({ left: j.clientWidth * .8, behavior: gerak ? 'smooth' : 'auto' });
  j.addEventListener('scroll', cek, { passive: true }); new ResizeObserver(cek).observe(j); cek();
});
$$('.saring button').forEach(b => b.addEventListener('click', () => {
  $$('.saring button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('.rak').forEach(r => { r.hidden = !(b.dataset.s === 'semua' || r.dataset.k.split(' ').includes(b.dataset.s)); });
}));

/* Gulir */
const atas = $('.atas'), lembar = $$('.lembar'), paragraf = $('.tentang p'), daftar = $('.jalan');
if (paragraf && gerak) paragraf.innerHTML = paragraf.textContent.trim().split(/\s+/).map(k => `<i>${k}</i>`).join(' ');
const kata = $$('.tentang i');
let lalu = scrollY, antre = false;
const gulir = () => {
  antre = false;
  const H = innerHeight, y = scrollY;
  atas.classList.toggle('padat', y > H * .9);
  if (Math.abs(y - lalu) > 6) { atas.classList.toggle('sembunyi', y > lalu && y > 80); lalu = y; }
  if (!gerak) return;
  const tumpuk = lembar[0] && getComputedStyle(lembar[0]).position === 'sticky';
  if (tumpuk) lembar.forEach((l, i) => {
    const n = lembar[i + 1]; if (!n) return;
    const p = jepit(1 - n.getBoundingClientRect().top / H);
    l.style.transform = p ? `scale(${1 - p * .05})` : ''; l.style.filter = p ? `brightness(${1 - p * .3})` : '';
  });
  if (jalanan) {
    const r = jalanan.getBoundingClientRect();
    if (tumpuk) { const m = jalanan.closest('.lembar'), n = lembar[lembar.indexOf(m) + 1].getBoundingClientRect().top; jalanMotor(jepit(.35 * jepit(1 - m.getBoundingClientRect().top / H) + .65 * jepit((1.45 * H - n) / (.42 * H)))); }
    else jalanMotor(jepit((H - r.top) / (H * .8)));
  }
  kabel();
  if (daftar) { const r = daftar.getBoundingClientRect(); daftar.style.setProperty('--p', jepit((H * .8 - r.top) / r.height)); }
  if (kata.length) { const r = paragraf.getBoundingClientRect(), n = jepit((H * .85 - r.top) / (r.height + H * .1)) * kata.length; kata.forEach((k, i) => k.classList.toggle('on', i < n)); }
};
addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(gulir); } }, { passive: true });
addEventListener('resize', gulir); addEventListener('load', gulir); gulir();
