const akar = document.documentElement, gerak = akar.classList.contains('gerak');
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)];
const jepit = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)), halus = t => t * t * (3 - 2 * t), campur = (a, b, t) => a + (b - a) * t;
const lebar = () => innerWidth >= 800, tetikus = matchMedia('(hover: hover)').matches;

/* Tali: garis yang bergetar saat dipetik dan bisa ditarik */
class Tali {
  constructor(paths, n = 26) { this.paths = paths.filter(p => !p.classList.contains('pilin')); this.pilin = paths.find(p => p.classList.contains('pilin')); this.n = n; this.d = new Float32Array(n); this.v = new Float32Array(n); this.pegang = null; }
  atur(ax, ay, bx, by, lendut = 0) { Object.assign(this, { ax, ay, bx, by, lendut }); }
  dasar(t) { return this.ay + (this.by - this.ay) * t + this.lendut * 4 * t * (1 - t); }
  y(x) { const t = (x - this.ax) / (this.bx - this.ax); return t < 0 || t > 1 ? null : this.dasar(t) + (() => { const u = t * (this.n - 1), i = Math.min(this.n - 2, Math.floor(u)); return this.d[i] + (this.d[i + 1] - this.d[i]) * (u - i); })(); }
  petik(x, dorong) { const c = (x - this.ax) / (this.bx - this.ax) * (this.n - 1); for (let i = 1; i < this.n - 1; i++) this.v[i] += dorong * Math.exp(-((i - c) ** 2) / 7); }
  langkah() {
    const { d, v, n } = this; let aktif = 0;
    for (let s = 0; s < 3; s++) {
      for (let i = 1; i < n - 1; i++) v[i] = (v[i] + .3 * (d[i - 1] - 2 * d[i] + d[i + 1]) - .004 * d[i]) * .985;
      for (let i = 1; i < n - 1; i++) d[i] += v[i];
      if (this.pegang) {
        const { x, y } = this.pegang, c = jepit((x - this.ax) / (this.bx - this.ax), .08, .92) * (n - 1), tuju = y - this.dasar(c / (n - 1));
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
    [x, y] = p(this.n - 1); s += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    if (s === this.terakhir) return; this.terakhir = s;
    for (const e of this.paths) e.setAttribute('d', s);
    if (!this.pilin) return;
    /* pilinan: garis miring pendek mengikuti arah tali */
    const r = +this.pilin.dataset.r, jarak = r * 1.75; let q = '', sisa = 0, a = p(0);
    for (let i = 1; i <= (this.n - 1) * 4; i++) {
      const u = i / 4, j = Math.min(this.n - 2, Math.floor(u)), f = u - j, A = p(j), B = p(j + 1), b = [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (L > 0) { const tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L; let k = jarak - sisa; for (; k <= L; k += jarak) { const cx = a[0] + tx * k, cy = a[1] + ty * k, ex = -ty * r + tx * r * .8, ey = tx * r + ty * r * .8; q += `M${(cx - ex).toFixed(1)} ${(cy - ey).toFixed(1)}L${(cx + ex).toFixed(1)} ${(cy + ey).toFixed(1)}`; } sisa = L - (k - jarak); }
      a = b;
    }
    this.pilin.setAttribute('d', q || 'M0 0');
  }
}
/* Tali mandiri yang bereaksi pada kursor atau jari */
function senar(wadah, svg, tata) {
  const tali = $$('.tl', svg).map(g => new Tali($$('path', g)));
  const ukur = () => { const r = svg.getBoundingClientRect(); tata(tali, r.width, r.height); tali.forEach(t => t.gambar()); };
  ukur(); new ResizeObserver(ukur).observe(svg);
  if (!gerak) return;
  let jalan = false, akhir = null;
  const putar = () => { let a = false; for (const t of tali) a = t.langkah() || a; jalan = a; if (a) requestAnimationFrame(putar); };
  wadah.addEventListener('pointermove', ev => {
    const r = svg.getBoundingClientRect(), p = { x: ev.clientX - r.left, y: ev.clientY - r.top };
    if (akhir) for (const t of tali) { const y = t.y(p.x); if (y !== null && (akhir.y - y) * (p.y - y) <= 0 && akhir.y !== p.y) { t.petik(p.x, jepit((p.y - akhir.y) * .28, -9, 9)); if (!jalan) { jalan = true; requestAnimationFrame(putar); } } }
    akhir = p;
  });
  wadah.addEventListener('pointerleave', () => { akhir = null; });
}

/* 1. Pembuka */
/* letak huruf 3D pada nama-perak.webp dan nama-emas.webp, dalam satuan em */
const HURUF = {a:[7.4219,4.3477],p:0.15,d:1.0,t:1.4492,g:{A:[0.0,0.0,1.0742,0.776],h:[1.0742,0.0,0.8984,0.601],m:[1.9727,0.0,1.1992,0.899],a:[3.1719,0.0,0.8984,0.599],d:[4.0703,0.0,0.8984,0.599],S:[4.9688,0.0,0.8789,0.58],y:[5.8477,0.0,0.7969,0.498],k:[0.0,1.4492,0.8438,0.546],i:[0.8438,1.4492,0.6133,0.315],P:[1.457,1.4492,1.125,0.825],r:[2.582,1.4492,0.7891,0.489],t:[3.3711,1.4492,0.6289,0.329],W:[4.0,1.4492,1.2734,0.974],b:[5.2734,1.4492,0.8789,0.577],o:[6.1523,1.4492,0.8633,0.565],w:[0.0,2.8984,1.1484,0.848]},k:[["Ahmad",3.474,[0.0,0.776,1.377,2.276,2.875]],["Syaki",2.538,[0.0,0.58,1.078,1.677,2.223]],["Pratama",4.3389,[0.0,0.825,1.314,1.913,2.242,2.8409,3.7399]],["Wibowo",3.844,[0.0,0.974,1.289,1.866,2.431,3.279]]]};
const buka = $('.buka');
(() => {
  const pentas = $('.pentas'), kanvas = $('canvas', pentas), tangan = $('.tangan'), svg = $('.senar', pentas), simpul = $('.simpul', svg), nama = $('.nama', pentas), jala = $('.pegang', pentas), benda = $$('.benda', pentas), datar = $('.badan-datar', pentas);
  const tali = $$('.tl', svg).map(g => new Tali($$('path', g)));
  /* nama: tiap huruf berdiri sendiri, perak di bawah dan emas di atasnya sebagai pantulan cahaya */
  nama.textContent = '';
  const huruf = HURUF.k.flatMap(([kata, , geser], k) => [...kata].map((c, i) => {
    const [gx, gy, gw, maju] = HURUF.g[c], b = document.createElement('b'), m = document.createElement('i'); b.append(m); nama.append(b);
    b.style.cssText = `width:${gw}em;height:${HURUF.t}em;background-position:${-gx}em ${-gy}em;background-size:${HURUF.a[0]}em ${HURUF.a[1]}em;transform-origin:${HURUF.p + maju / 2}em ${HURUF.d}em`;
    return { b, m, k, geser: geser[i], maju, x: 0, y: 0, naik: 0, v: 0, miring: 0, vm: 0 };
  }));
  huruf.forEach((h, i) => { h.i = i / huruf.length; });
  let ukuran = 0, dekat = null;
  const susun = (f, x, y) => { ukuran = f; nama.style.fontSize = f + 'px'; huruf.forEach(h => { h.x = x(h.k) + (h.geser + h.maju / 2) * f; h.y = y(h.k) * f; }); };
  const gerakHuruf = (t, ujung) => {
    const tegak = pentas.classList.contains('tegak'), f = ukuran, sapu = ((t * .00026) % 1.7 - .35) * W, ny = tegak ? nama.offsetTop : 0;
    for (const h of huruf) {
      let y = h.y, sudut = 0, k = gerak ? 0 : h.i > .4 && h.i < .55 ? .8 : 0;
      if (!tegak) { const s = tali[h.k < 2 ? 0 : 2], a = s.y(h.x - 9), b = s.y(h.x + 9); y += s.y(h.x) ?? 0; sudut = a !== null && b !== null ? Math.atan2(b - a, 18) : 0; }
      let q = 1, dx = 0, dy = 0, skala = 1;
      if (gerak) {
        q = jepit(ujung * 1.75 - (h.k < 2 ? 1 - h.i * 2.3 : h.i * 1.3 - .56) * .75);
        const r = q - 1, pantul = 1 + 2.6 * r * r * r + 1.6 * r * r, sisa = 1 - pantul;
        /* datang dari luar layar, tidak melintasi foto */
        if (tegak) dy = -sisa * (h.y + ny + f); else dx = (h.k < 2 ? -1 : 1) * sisa * W * .3;
        skala = .4 + .6 * pantul; sudut += sisa * (h.k < 2 ? -1.2 : 1.2);
        let tuju = 0; if (dekat) { const d = Math.hypot(dekat.x - h.x, dekat.y - (y + ny - f * .35)) / f, p = Math.exp(-d * d * 1.1); tuju = -.2 * f * p; k = p; }
        h.v = (h.v + (tuju - h.naik) * .09) * .84; h.naik += h.v; h.vm = (h.vm - h.miring * .07) * .9; h.miring += h.vm;
        dy += h.naik + Math.sin(t * .0016 + h.i * 9) * f * .012; sudut += h.miring - h.naik / f * .35; k = Math.max(k, Math.exp(-(((h.x - sapu) / (W * .085)) ** 2)));
      }
      h.b.style.transform = `translate(${(h.x + dx - (HURUF.p + h.maju / 2) * f).toFixed(1)}px,${(y + dy - HURUF.d * f).toFixed(1)}px) rotate(${sudut.toFixed(4)}rad) scale(${skala.toFixed(3)})`;
      h.b.style.opacity = jepit(q * 3).toFixed(2); h.m.style.opacity = k.toFixed(3);
    }
  };
  const sentil = ev => {
    const r = pentas.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, ny = pentas.classList.contains('tegak') ? nama.offsetTop : 0; let kena = false;
    for (const h of huruf) { const m = h.b.getBoundingClientRect(), d = Math.hypot(ev.clientX - m.left - m.width / 2, ev.clientY - m.top - m.height / 2) / ukuran; if (d < .75) kena = true; h.pukul = Math.exp(-d * d * .35); }
    if (!kena) return false;
    for (const h of huruf) { h.v -= ukuran * .085 * h.pukul; h.vm += (h.x < x ? -1 : 1) * .11 * h.pukul; }
    if (!ny) tali[x < W / 2 ? 0 : 2].petik(x, 9); return true;
  };
  let dunia = null;
  try { dunia = pusaran(kanvas, { atlas: lebar() ? 'assets/img/atlas.webp' : 'assets/img/atlas-s.webp', badan: 'assets/img/badan.webp' }); } catch { dunia = null; }
  let W, H, sisi, kotak = null, putar = .3, orbit = 0, orbitTuju = 0, kunci = '', laju = 0, tarik = null, senarPegang = false, e = gerak ? 0 : 1, mx = 0, my = 0, tx = 0, ty = 0, mulai = 0, jalan = false, lalu = 0, sapa = false, lihat = false;
  const ukur = () => {
    W = pentas.clientWidth; H = pentas.clientHeight; sisi = parseFloat(getComputedStyle($('.akhir')).left) || 16;
    /* layar lebar: nama di kiri dan kanan foto; layar tegak: nama di atas kepala */
    const tegak = W / H < 1.25; pentas.classList.toggle('tegak', tegak);
    if (tegak) {
      const l = HURUF.k.map(k => k[1]), a = l[0] + .2 + l[1], b = l[2] + .2 + l[3], f = Math.min((W - sisi * 2) / b, H * .115);
      susun(f, k => (W - (k < 2 ? a : b) * f) / 2 + (k % 2 ? (l[k - 1] + .2) * f : 0), k => k < 2 ? .8 : 1.76); nama.style.height = 2.02 * f + 'px';
    } else nama.style.height = '';
    const atas = tegak ? nama.offsetTop + nama.offsetHeight + 6 : 0; kunci = '';
    if (dunia) { dunia.atas = atas; dunia.ukur(); }
    else { const h = lebar() ? H * 1.03 : Math.min(H * .86, W * 1.62), w = h / 1.5; kotak = { x: (W - w) / 2 - (lebar() ? W * .04 : 0), y: atas || (lebar() ? H * .05 : H * .09), w, h }; }
  };
  const tata = () => {
    /* titik genggam pada foto: tali masuk di sisi jempol, keluar di bawah kelingking; ujungnya tertutup jari */
    const baru = [kotak.x, kotak.y, kotak.w, W, H].map(v => v.toFixed(1)).join(); if (baru === kunci) return; kunci = baru;
    const k = kotak, s = k.w / 1024, X = v => k.x + v * s, Y = v => k.y + v * s;
    tali[0].atur(-30, Y(738) + H * .05, X(334), Y(738), H * .012); tali[1].atur(X(368), Y(800), X(792), Y(772), H * .075); tali[2].atur(X(818), Y(716), W + 30, Y(716) - H * .05, H * .012);
    for (const [q, v] of [['width', k.w], ['height', k.h], ['left', k.x], ['top', k.y]]) { tangan.style[q] = v + 'px'; datar.style[q] = v + 'px'; }
    if (!pentas.classList.contains('tegak')) {
      /* huruf hanya memakai ruang di luar siku foto, jadi tidak pernah menimpa badan */
      const kiri = X(140) - sisi - 14, kanan = W - sisi - X(915) - 14, l = HURUF.k.map(k => k[1]);
      const f = Math.max(12, Math.min(kiri / Math.max(l[0], l[1]), kanan / Math.max(l[2], l[3]), H * (H < 520 ? .16 : .19)));
      susun(f, k => k < 2 ? X(140) - 14 - l[k] * f : X(915) + 14, k => k % 2 ? -.2 : -1.14);
    }
  };
  /* perangkat lambat: turunkan ketajaman 3D bertahap, terakhir pakai latar diam */
  let jumlah = 0, cacah = 0;
  const pantau = ms => {
    jumlah += ms; if (++cacah < 40) return; const rata = jumlah / cacah; jumlah = cacah = 0;
    if (rata > 23 && dunia.mutu > .65) { dunia.mutu = Math.max(.65, dunia.mutu * .8); dunia.ukur(); }
    else if (rata > 85) { dunia = null; akar.classList.add('datar'); ukur(); }
  };
  const bingkai = t => {
    const mentah = lalu ? t - lalu : 0, dt = Math.min(50, mentah || 16); lalu = t; if (dunia && mentah > 0 && mentah < 400) pantau(mentah);
    const r = buka.getBoundingClientRect(), p = gerak ? jepit(-r.top / Math.max(1, r.height - H)) : 1;
    const sasaran = halus(jepit((p - .02) / .7)); e += (sasaran - e) * (1 - Math.pow(.86, dt / 16)); if (Math.abs(sasaran - e) < .0006) e = sasaran;
    if (gerak) { if (!tarik) { putar += dt * .00013; orbitTuju += laju * dt; laju *= Math.pow(.965, dt / 16); } orbit += (orbitTuju - orbit) * (1 - Math.pow(.7, dt / 16)); mx += (tx - mx) * .06; my += (ty - my) * .06; }
    if (dunia) { dunia.gambar(e, putar, mx, my, gerak ? 1 - Math.pow(1 - jepit((t - mulai) / 1900), 4) : 1, orbit); kotak = dunia.kotak(); }
    const ujung = jepit((e - .9) / .1);
    pentas.style.setProperty('--maju', dunia ? p : 1); pentas.style.setProperty('--akhir', dunia ? ujung : 1);
    pentas.classList.toggle('ujung', !dunia || e > .55); tangan.style.opacity = dunia ? ujung : 1;
    benda.forEach((b, i) => { if (p > .32) { b.style.opacity = 0; return; } const a = t * .0006 + i * 1.7, z = 1 + i * .22; b.style.transform = `translate(${mx * -26 * z}px,${(gerak ? Math.sin(a) * 12 : 0) + my * -18 * z}px) rotate(${(gerak ? Math.sin(a * .8) * 9 : 0) + (i - 1.5) * 9}deg)`; b.style.opacity = jepit(1 - p * 3.4); });
    if (ujung > 0 || !dunia) {
      tata(); if (gerak) tali.forEach(x => x.langkah()); else tali.forEach(x => x.gambar());
      gerakHuruf(t, dunia ? ujung : 1);
      const x = (tali[1].ax + tali[1].bx) / 2, y = tali[1].y(x); simpul.setAttribute('transform', `translate(${x} ${y})`); jala.style.transform = `translate(${x - 44}px,${y - 44}px)`;
      if (ujung > .985 && !sapa && gerak) { sapa = true; tali[0].petik(tali[0].bx * .5, -7); tali[1].petik(x, 9); tali[2].petik((tali[2].ax + tali[2].bx) / 2, -7); }
      if (e < .8) sapa = false;
    }
    nama.style.visibility = ujung > 0 || !dunia ? 'visible' : 'hidden';
    if (jalan) requestAnimationFrame(bingkai);
  };
  const nyala = () => { if (!jalan && lihat && !document.hidden) { jalan = true; lalu = 0; requestAnimationFrame(bingkai); } };
  const ulang = () => { ukur(); if (!jalan) bingkai(performance.now()); };
  const siap = () => {
    mulai = performance.now(); akar.classList.add('siap'); if (!dunia) akar.classList.add('datar'); ulang();
    addEventListener('resize', ulang); document.fonts?.ready.then(ulang);
    if (gerak) { new IntersectionObserver(([m]) => { lihat = m.isIntersecting; if (lihat) nyala(); else jalan = false; }).observe(buka); document.addEventListener('visibilitychange', () => { if (document.hidden) jalan = false; else nyala(); }); }
  };
  kanvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); dunia = null; akar.classList.add('datar'); jalan = false; ulang(); nyala(); });
  if (dunia) dunia.siap.then(siap, () => { dunia = null; siap(); }); else siap();
  if (!gerak) return;
  pentas.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') { tx = ev.clientX / innerWidth - .5; ty = ev.clientY / innerHeight - .5; const r = pentas.getBoundingClientRect(); dekat = { x: ev.clientX - r.left, y: ev.clientY - r.top }; } });
  pentas.addEventListener('pointerleave', () => { dekat = null; });
  pentas.addEventListener('pointerdown', ev => { if (ev.target.closest('a') || ev.target === jala) return; if (pentas.classList.contains('ujung') && sentil(ev)) return; tarik = { x: ev.clientX, t: ev.timeStamp }; laju = 0; });
  addEventListener('pointermove', ev => {
    if (senarPegang) { const r = pentas.getBoundingClientRect(); tali[1].pegang = { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    if (!tarik) return; const dx = ev.clientX - tarik.x, dt = Math.max(1, ev.timeStamp - tarik.t); const sudut = dx * Math.PI * 2 / Math.max(320, W * .9); /* satu usapan selebar layar = satu putaran penuh */ orbitTuju += sudut; laju = campur(laju, jepit(sudut / dt, -.01, .01), .5); tarik = { x: ev.clientX, t: ev.timeStamp };
  });
  jala.addEventListener('pointerdown', ev => { senarPegang = true; ev.preventDefault(); const r = pentas.getBoundingClientRect(); tali[1].pegang = { x: ev.clientX - r.left, y: ev.clientY - r.top }; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, ev => { if (tarik && ev.timeStamp - tarik.t > 90) laju = 0; tarik = null; if (senarPegang) { senarPegang = false; tali[1].pegang = null; } });
})();

/* 2. SosMon: rumus Performance Score */
(() => {
  const skor = $('.skor'), nilai = $('#nilai'), kanvas = $('.kanvas'), garis = $$('.senar path', kanvas), titik = $$('.senar rect', kanvas), masuk = $$('input', kanvas);
  let tampil = 0, sasaran = 0, bingkai;
  const angka = n => { skor.textContent = n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%'; };
  const lari = () => { tampil += (sasaran - tampil) * .16; if (Math.abs(sasaran - tampil) < .02) tampil = sasaran; angka(tampil); if (tampil !== sasaran) bingkai = requestAnimationFrame(lari); };
  const baru = () => {
    const m = {}, W = kanvas.clientWidth, H = kanvas.clientHeight;
    const p = masuk.map((i, k) => { m[i.name] = +i.value; $(`[data-n=${i.name}]`).textContent = (+i.value).toLocaleString('id-ID'); return [(k + .5) * W / 5, 22 + (1 - (i.value - i.min) / (i.max - i.min)) * (H - 44)]; });
    let d = `M${p[0]}`; for (let k = 1; k < p.length; k++) { const c = (p[k][0] - p[k - 1][0]) * .45; d += `C${p[k - 1][0] + c} ${p[k - 1][1]} ${p[k][0] - c} ${p[k][1]} ${p[k]}`; }
    garis.forEach(g => g.setAttribute('d', d)); titik.forEach((t, k) => { t.setAttribute('x', p[k][0] - 11); t.setAttribute('y', p[k][1] - 11); });
    sasaran = Math.round((m.likes + m.komentar + m.share + m.save) / m.views * 10000) / 100;
    nilai.textContent = sasaran >= 5 ? 'Sangat Baik' : sasaran >= 2 ? 'Baik' : sasaran >= 1 ? 'Cukup' : 'Kurang';
    cancelAnimationFrame(bingkai); if (gerak) lari(); else angka(sasaran);
  };
  kanvas.addEventListener('input', baru); new ResizeObserver(baru).observe(kanvas); baru();
})();

/* 3. Scootermaal: jalan menanjak dari 2.000 ke 11.000 */
const jalanan = $('.jalanan');
let majuMotor = () => {};
{
  const garis = $$('path', jalanan), motor = $('.motor', jalanan), dari = $('.dari', jalanan), ke = $('.ke', jalanan), angka = $('b', ke); let L = 0, p0 = gerak ? 0 : 1;
  const ukur = () => {
    const W = jalanan.clientWidth, H = jalanan.clientHeight, a = H * .8, b = H * .62, s = parseFloat(getComputedStyle(jalanan.parentNode).paddingLeft);
    garis.forEach(g => g.setAttribute('d', `M-20 ${a}C${W * .3} ${a} ${W * .33} ${a} ${W * .45} ${(a + b) / 2}S${W * .57} ${b} ${W * .68} ${b}L${W + 20} ${b}`)); L = garis[0].getTotalLength();
    dari.style.cssText = `left:${s}px;top:${a - (lebar() ? 44 : 38)}px`; ke.style.top = b + (lebar() ? 24 : 15) + 'px'; majuMotor(p0);
  };
  majuMotor = p => {
    p0 = p; const w = motor.clientWidth, h = w * 634 / 720, W = jalanan.clientWidth, l = W * .05 + p * (W * .9 - w) + w * .5 + 20, g = garis[0];
    const q = g.getPointAtLength(jepit(l, 0, L)), r = g.getPointAtLength(jepit(l + w * .36, 0, L)), k = g.getPointAtLength(jepit(l - w * .36, 0, L));
    motor.style.transformOrigin = '50% 100%'; motor.style.transform = `translate(${q.x - w / 2}px,${(r.y + k.y) / 2 - h + 1}px) rotate(${Math.atan2(r.y - k.y, r.x - k.x)}rad)`;
    dari.style.opacity = jepit((p - .22) / .1); angka.textContent = (Math.round((2000 + 9000 * p) / 100) * 100).toLocaleString('id-ID');
  };
  ukur(); new ResizeObserver(ukur).observe(jalanan); addEventListener('load', ukur);
}

/* 4. Tali ring dan garis penutup */
senar($('.throne'), $('.throne .senar'), (t, W, H) => t.forEach((x, i) => { const s = $('.throne .sudut'), tepi = s.offsetLeft + s.offsetWidth / 2, y = H * ((lebar() ? .56 : .5) + i * .09); x.atur(tepi, y, W - tepi, y, H * .012); }));
$$('.jemur').forEach(j => senar(j, $('.senar', j), (t, W) => t[0].atur(-20, 26, W + 20, 26, 9)));
senar($('.kontak'), $('.kontak > .senar'), (t, W, H) => t[0].atur(-20, H * .6, W + 20, H * .52, H * .03));

/* 5. Live3i: kabel prototipe; telepon bisa ditarik */
{
  const live = $('.live'), hp = $$('.hp', live), svg = $('.senar', live), garis = $$('path', svg), bulat = $$('circle', svg);
  const kabel = () => {
    const o = svg.getBoundingClientRect(); if (!o.width) return; const k = svg.clientWidth / o.width || 1, r = e => { const b = e.getBoundingClientRect(); return { l: (b.left - o.left) * k, r: (b.right - o.left) * k, t: (b.top - o.top) * k, h: b.height * k }; };
    const b = r(hp[0]), c = r(hp[1]), m = [b.r - 2, b.t + b.h * .635], n = [c.l + 2, c.t + c.h * .33], j = Math.max(34, Math.abs(n[0] - m[0]) * .6);
    garis.forEach(g => g.setAttribute('d', `M${m}C${m[0] + j} ${m[1]} ${n[0] - j} ${n[1]} ${n}`)); [m, n].forEach((q, i) => { bulat[i].setAttribute('cx', q[0]); bulat[i].setAttribute('cy', q[1]); });
  };
  kabel(); new ResizeObserver(kabel).observe(live); addEventListener('load', kabel); $$('img', live).forEach(i => i.addEventListener('load', kabel));
  live.addEventListener('transitionend', kabel);
  if (gerak) hp.forEach(e => {
    let x = 0, y = 0, m = null; const taruh = () => { e.style.transform = `translate(${x}px,${y}px) rotate(${x * .05}deg)`; kabel(); };
    e.addEventListener('dragstart', ev => ev.preventDefault());
    e.addEventListener('pointerdown', ev => { m = { x: ev.clientX - x, y: ev.clientY - y }; e.setPointerCapture(ev.pointerId); });
    e.addEventListener('pointermove', ev => { if (m) { x = jepit(ev.clientX - m.x, -110, 110); y = jepit(ev.clientY - m.y, -90, 90); taruh(); } });
    const lepas = () => { if (!m) return; m = null; let vx = 0, vy = 0; const balik = () => { if (m) return; vx = (vx - x * .09) * .78; vy = (vy - y * .09) * .78; x += vx; y += vy; if (Math.abs(x) + Math.abs(y) + Math.abs(vx) + Math.abs(vy) < .3) { x = y = 0; taruh(); return; } taruh(); requestAnimationFrame(balik); }; balik(); };
    e.addEventListener('pointerup', lepas); e.addEventListener('pointercancel', lepas);
  });
}

/* 6. Drama: linimasa */
{
  const waktu = $('.waktu'), v = $('.layar video'); let geser = false;
  const ke = ev => { const r = waktu.getBoundingClientRect(), p = jepit((ev.clientX - r.left) / r.width); waktu.style.setProperty('--w', p * 100 + '%'); if (v.duration) v.currentTime = p * v.duration; else v.load(); };
  waktu.addEventListener('pointerdown', ev => { geser = true; waktu.setPointerCapture(ev.pointerId); v.pause(); ke(ev); });
  waktu.addEventListener('pointermove', ev => { if (geser) ke(ev); });
  for (const n of ['pointerup', 'pointercancel']) waktu.addEventListener(n, () => { if (!geser) return; geser = false; if (gerak) v.play().catch(() => {}); });
  v.addEventListener('timeupdate', () => { if (!geser && v.duration) waktu.style.setProperty('--w', v.currentTime / v.duration * 100 + '%'); });
}

/* 7. Cahaya mengikuti kursor, TV menoleh, foto bergeser */
if (gerak && tetikus) {
  $$('.kotak').forEach(k => k.addEventListener('pointermove', ev => { const r = k.getBoundingClientRect(); k.style.setProperty('--kx', ev.clientX - r.left + 'px'); k.style.setProperty('--ky', ev.clientY - r.top + 'px'); }));
  $$('.tv').forEach(k => {
    k.addEventListener('pointermove', ev => { const r = k.getBoundingClientRect(); k.style.setProperty('--ry', ((ev.clientX - r.left) / r.width - .5) * 22 + 'deg'); k.style.setProperty('--rx', ((ev.clientY - r.top) / r.height - .5) * -16 + 'deg'); });
    k.addEventListener('pointerleave', () => { k.style.setProperty('--ry', '0deg'); k.style.setProperty('--rx', '0deg'); });
  });
  const kontak = $('.kontak'); let ax = 0, ay = 0, bx = 0, by = 0, hidup = false;
  const ikut = () => { ax += (bx - ax) * .08; ay += (by - ay) * .08; kontak.style.setProperty('--mx', ax * 34 + 'px'); kontak.style.setProperty('--my', ay * 16 + 'px'); hidup = Math.abs(bx - ax) + Math.abs(by - ay) > .002; if (hidup) requestAnimationFrame(ikut); };
  kontak.addEventListener('pointermove', ev => { bx = ev.clientX / innerWidth - .5; by = ev.clientY / innerHeight - .5; if (!hidup) { hidup = true; requestAnimationFrame(ikut); } });
}

/* 8. Cuplikan tanpa suara hanya berputar saat terlihat */
if (gerak) {
  const lihat = new IntersectionObserver(d => d.forEach(m => { if (m.isIntersecting) m.target.play().catch(() => {}); else m.target.pause(); }), { threshold: .15 });
  $$('.putar video, .kaca video').forEach(v => lihat.observe(v));
  /* animasi di bagian yang tidak terlihat berhenti dulu */
  const istirahat = new IntersectionObserver(d => d.forEach(m => m.target.classList.toggle('jeda', !m.isIntersecting)), { rootMargin: '120px 0px' });
  $$('#isi > section').forEach(s => istirahat.observe(s));
  const pita = $('.dinding'); new IntersectionObserver(([m]) => pita.classList.toggle('diam', !m.isIntersecting)).observe(pita);
}

/* 9. Penampil gambar dan video */
const kotakLihat = $('dialog'), kv = $('video', kotakLihat), ki = $('img', kotakLihat), hit = $('.alat span', kotakLihat);
let deret = [], ke = 0;
const tunjuk = i => {
  ke = (i + deret.length) % deret.length; const b = deret[ke], vid = b.dataset.video;
  kv.pause(); kv.hidden = !vid; ki.hidden = !!vid;
  if (vid) { kv.src = vid; kv.play().catch(() => {}); } else { kv.removeAttribute('src'); const g = $('.isi-s', b) || $('img', b); ki.src = g.currentSrc || g.src; ki.alt = g.alt; }
  hit.textContent = `${ke + 1} / ${deret.length}`; const satu = deret.length < 2; hit.hidden = satu; $$('.pindah', kotakLihat).forEach(x => { x.hidden = satu; });
};
const bukaKotak = (d, i) => { deret = d; kotakLihat.showModal(); document.body.style.overflow = 'hidden'; tunjuk(i); };
$$('.film').forEach(j => { const d = $$('button', j); d.forEach((b, i) => b.addEventListener('click', () => bukaKotak(d, i))); });
$('.layar').addEventListener('click', ev => bukaKotak([ev.currentTarget], 0));
$$('.throne .foto').forEach((b, i, d) => b.addEventListener('click', () => bukaKotak(d, i)));
{ const d = $$('.ss'); d.forEach((b, i) => b.addEventListener('click', () => bukaKotak(d, i))); }
{ const d = $$('.surat'); d.forEach((b, i) => b.addEventListener('click', () => bukaKotak(d, i))); }
$$('.jajar').forEach(j => { const d = $$('button', j); d.forEach((b, i) => b.addEventListener('click', () => bukaKotak(d, i))); });
kotakLihat.addEventListener('close', () => { if (kotakLihat.open) return; document.body.style.overflow = ''; kv.pause(); kv.removeAttribute('src'); kv.load(); });
kotakLihat.addEventListener('click', ev => { if (ev.target === kotakLihat) kotakLihat.close(); });
$('.tutup', kotakLihat).addEventListener('click', () => kotakLihat.close());
$$('.pindah', kotakLihat).forEach((b, i) => b.addEventListener('click', () => tunjuk(ke + (i ? 1 : -1))));
kotakLihat.addEventListener('keydown', ev => { if (ev.target === kv) return; if (ev.key === 'ArrowRight') tunjuk(ke + 1); if (ev.key === 'ArrowLeft') tunjuk(ke - 1); });
{ let x0 = null; ki.addEventListener('pointerdown', ev => { x0 = ev.clientX; }); ki.addEventListener('dragstart', ev => ev.preventDefault()); addEventListener('pointerup', ev => { if (x0 !== null && kotakLihat.open && Math.abs(ev.clientX - x0) > 45) tunjuk(ke + (ev.clientX < x0 ? 1 : -1)); x0 = null; }); }

/* 10. Etalase: saringan dan panah */
$$('.rak').forEach(r => {
  const j = $('.jajar', r); if (!j) return; const [a, b] = $$('.panah button', r);
  const cek = () => { a.disabled = j.scrollLeft < 4; b.disabled = j.scrollLeft > j.scrollWidth - j.clientWidth - 4; a.parentNode.style.display = a.disabled && b.disabled ? 'none' : ''; };
  const geser = n => j.scrollBy({ left: n * j.clientWidth * .8, behavior: gerak ? 'smooth' : 'auto' }); a.onclick = () => geser(-1); b.onclick = () => geser(1);
  j.addEventListener('scroll', cek, { passive: true }); new ResizeObserver(cek).observe(j); cek();
});
/* Rak seperti laci: satu terbuka, yang lain tinggal papan namanya */
const setelRak = (r, ya) => { r.classList.toggle('terbuka', ya); const t = $('.kenop', r); t.setAttribute('aria-expanded', ya); t.setAttribute('aria-label', `${ya ? 'Tutup' : 'Buka'} rak ${$('h3', r).textContent}`); };
const gerakRak = (r, dari, ke) => r.animate([{ height: dari + 'px' }, { height: ke + 'px' }], { duration: 620, easing: 'cubic-bezier(.16,1,.3,1)' });
const klikRak = r => {
  const papan = $('.bibir', r); r.getAnimations().forEach(a => a.cancel());
  if (r.classList.contains('terbuka')) {
    if (!gerak) { setelRak(r, false); return; }
    const a = gerakRak(r, r.offsetHeight, papan.offsetHeight); a.onfinish = () => setelRak(r, false); return;
  }
  const y = papan.getBoundingClientRect().top;
  $$('.rak.terbuka').forEach(x => { x.getAnimations().forEach(a => a.cancel()); setelRak(x, false); });
  setelRak(r, true); scrollBy({ top: papan.getBoundingClientRect().top - y, behavior: 'instant' });
  if (!gerak) return;
  gerakRak(r, papan.offsetHeight, r.offsetHeight);
  $$('.jajar > button, .lembar-kerja > li', r).forEach((b, i) => b.animate([{ opacity: 0, transform: 'translate(70px,-50px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: Math.min(i, 7) * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
};
$$('.rak').forEach(r => {
  const papan = $('.bibir', r), t = document.createElement('button'); t.type = 'button'; t.className = 'kenop';
  t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'; papan.append(t); setelRak(r, false);
  papan.addEventListener('click', ev => { if (!ev.target.closest('a, .panah')) klikRak(r); });
});
const isiLemari = k => {
  let pertama = true;
  $$('.rak').forEach(r => { r.getAnimations().forEach(a => a.cancel()); r.hidden = !(k === 'semua' || r.dataset.k.split(' ').includes(k)); r.classList.add('tampak'); setelRak(r, !r.hidden && pertama); if (!r.hidden) pertama = false; });
};
isiLemari('desain');
let tungguPintu;
const saring = (k, jeda = 380) => {
  $$('.saring button').forEach(x => { const ya = x.dataset.s === k; x.setAttribute('aria-pressed', ya); if (ya && x.parentNode.scrollWidth > x.parentNode.clientWidth) x.parentNode.scrollTo({ left: x.offsetLeft - x.parentNode.offsetLeft - 60, behavior: gerak ? 'smooth' : 'auto' }); });
  clearTimeout(tungguPintu); if (!gerak) { isiLemari(k); return; }
  /* pintu geser menutup, isi diganti, lalu pintu terbuka */
  const lemari = $('.rak-rak'); lemari.classList.add('tertutup');
  tungguPintu = setTimeout(() => { isiLemari(k); tungguPintu = setTimeout(() => lemari.classList.remove('tertutup'), jeda - 300); }, 300);
};
$$('.saring button').forEach(b => b.addEventListener('click', () => { saring(b.dataset.s); if ($('.rak-rak').getBoundingClientRect().top < 0) $('#semua').scrollIntoView({ behavior: 'auto' }); }));
$$('.tv').forEach(b => b.addEventListener('click', () => { saring(b.dataset.s, 1000); $('#semua').scrollIntoView({ behavior: gerak ? 'smooth' : 'auto' }); }));

/* Deretan bisa ditarik dengan tetikus; di layar sentuh digeser jari seperti biasa */
$$('.deret-s, .film, .jajar').forEach(j => {
  let m = null, tergeser = false;
  j.addEventListener('dragstart', ev => ev.preventDefault());
  j.addEventListener('pointerdown', ev => { tergeser = false; if (ev.pointerType === 'mouse' && ev.button === 0 && j.scrollWidth > j.clientWidth + 1) m = { x: ev.clientX, s: j.scrollLeft }; });
  addEventListener('pointermove', ev => { if (!m) return; const dx = ev.clientX - m.x; if (!tergeser && Math.abs(dx) < 6) return; tergeser = true; j.style.scrollSnapType = 'none'; j.scrollLeft = m.s - dx; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (m) { m = null; j.style.scrollSnapType = ''; } });
  j.addEventListener('click', ev => { if (tergeser) { tergeser = false; ev.preventDefault(); ev.stopPropagation(); } }, true);
});

/* 11. Gulir */
const atas = $('.atas'), daftar = $('.jalur ol'), kenal = $('.kenal .naik'), tujuan = $$('.atas nav a').map(a => [a, $(a.hash)]);
if (gerak) { const muncul = new IntersectionObserver(d => d.forEach(m => { if (m.isIntersecting) { m.target.classList.add('tampak'); muncul.unobserve(m.target); } }), { rootMargin: '0px 0px 8% 0px' }); $$('.muncul').forEach(e => muncul.observe(e)); }
let yLalu = scrollY, antre = false;
const gulir = () => {
  antre = false; const H = innerHeight, y = scrollY;
  atas.classList.toggle('padat', y > buka.offsetHeight - 80);
  if (Math.abs(y - yLalu) > 6) { atas.classList.toggle('sembunyi', y > yLalu && y > 80); yLalu = y; }
  let kini = null; for (const [a, t] of tujuan) if (t.getBoundingClientRect().top < H * .5) kini = a; if (y > akar.scrollHeight - H - 40) kini = tujuan[tujuan.length - 1][0];
  for (const [a] of tujuan) { if (a === kini) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
  if (!gerak) return;
  const r = jalanan.getBoundingClientRect(); if (r.bottom > -100 && r.top < H + 100) majuMotor(halus(jepit((H * 1.0 - r.bottom + r.height * .35) / (H * .5))));
  const q = daftar.getBoundingClientRect(); daftar.style.setProperty('--p', jepit((H * .82 - q.top) / q.height));
  const k = kenal.getBoundingClientRect(); if (k.bottom > 0 && k.top < H) kenal.style.setProperty('--jx', (jepit((k.top + k.height / 2 - H / 2) / H, -1, 1)) * (lebar() ? 130 : 46) + 'px');
};
addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(gulir); } }, { passive: true });
addEventListener('resize', gulir); addEventListener('load', gulir); gulir();

/* Website Throne: ganti halaman di layar laptop */
{
  const s = $('.situs'), tombol = $$('.pilih button', s), layar = $$('.monitor img', s); let kini = 0, sendiri = null;
  const buka = i => { kini = i; tombol.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); layar.forEach((g, k) => { g.classList.toggle('kini', k === i); g.setAttribute('aria-hidden', k !== i); }); };
  const henti = () => { clearInterval(sendiri); sendiri = null; };
  buka(0); let dipilih = false;
  tombol.forEach((b, i) => b.addEventListener('click', () => { dipilih = true; henti(); buka(i); }));
  if (gerak) new IntersectionObserver(([m]) => { henti(); if (m.isIntersecting && !dipilih) sendiri = setInterval(() => buka((kini + 1) % layar.length), 3800); }, { threshold: .3 }).observe(s);
  if (gerak && tetikus) { const g = $('.gawai', s); s.addEventListener('pointermove', ev => { const r = s.getBoundingClientRect(); g.style.setProperty('--ry', ((ev.clientX - r.left) / r.width - .5) * 10 + 'deg'); g.style.setProperty('--rx', ((ev.clientY - r.top) / r.height - .5) * -7 + 'deg'); }); s.addEventListener('pointerleave', () => { g.style.setProperty('--ry', '0deg'); g.style.setProperty('--rx', '0deg'); }); }
}

/* Instagram Throne: garis tergambar bersama hitungan pengikut */
{
  const k = $('.tumbuh'), b = $('.angka-ig b', k);
  if (gerak) {
    b.textContent = '0';
    new IntersectionObserver(([m], o) => {
      if (!m.isIntersecting) return; o.disconnect(); k.classList.add('mulai'); let awal = 0;
      const hitung = t => { awal ||= t; const p = jepit((t - awal) / 2200); b.textContent = Math.round(1355 * halus(p)).toLocaleString('id-ID'); if (p < 1) requestAnimationFrame(hitung); };
      requestAnimationFrame(hitung);
    }, { threshold: .45 }).observe(k);
  }
}
/* Sela App: kipas layar HP; geser, ketuk layar samping, atau pakai tombol */
{
  const s = $('.sela'), isi = $('.kipas-isi', s), hp = $$('.hp', isi), n = hp.length, nama = $('.kendali b', s), judul = ['Sambutan', 'Beranda', 'Detail kelas', 'Hasil kuis', 'Sertifikat', 'Cari proyek', 'Portofolio', 'Dompet'];
  let pos = 1, tuju = 1, jalan = false, pegang = null, geser = 0, otomatis = null, dipilih = false, terakhir = -1;
  const gambar = () => {
    const w = hp[0].offsetWidth, W = isi.clientWidth, renggang = jepit((W / 2 - w * .44) / w, .3, .62), sempit = lebar() && W < w * 2.4;
    hp.forEach((e, i) => {
      let d = ((i - pos) % n + n) % n; if (d > n / 2) d -= n; const a = Math.abs(d), x = Math.sign(d) * (Math.min(a, 1) * renggang + Math.max(0, a - 1) * renggang * (sempit ? .2 : .58)) * w;
      e.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${(a * a * 5).toFixed(1)}px,${(-Math.min(a, 3) * 120).toFixed(1)}px) rotateY(${(-jepit(d, -1, 1) * 28).toFixed(2)}deg) rotate(${(jepit(d, -2, 2) * 3).toFixed(2)}deg)`;
      e.style.zIndex = 20 - Math.round(a * 4); e.style.opacity = jepit((sempit ? 2.1 : 3.2) - a).toFixed(2); e.style.setProperty('--gelap', (Math.min(a, 2) * .3).toFixed(2));
    });
    const kini = ((Math.round(tuju) % n) + n) % n; if (kini !== terakhir) { terakhir = kini; nama.textContent = judul[kini]; hp.forEach((e, i) => e.setAttribute('aria-hidden', i !== kini)); }
  };
  const putar = () => { pos += (tuju - pos) * .13; if (Math.abs(tuju - pos) < .002) pos = tuju; gambar(); jalan = pos !== tuju; if (jalan) requestAnimationFrame(putar); };
  const ke = t => { tuju = t; if (!gerak) { pos = t; gambar(); } else if (!jalan) { jalan = true; requestAnimationFrame(putar); } };
  const henti = () => { clearInterval(otomatis); otomatis = null; }, pilih = t => { dipilih = true; henti(); ke(t); };
  $$('.kendali button', s).forEach((b, i) => b.addEventListener('click', () => pilih(Math.round(tuju) + (i ? 1 : -1))));
  isi.addEventListener('pointerdown', ev => { if (ev.button) return; pegang = { x: ev.clientX, p: tuju }; geser = 0; dipilih = true; henti(); });
  addEventListener('pointermove', ev => { if (!pegang) return; geser = ev.clientX - pegang.x; if (Math.abs(geser) > 4) ke(pegang.p - geser / (hp[0].offsetWidth * .7)); });
  addEventListener('pointerup', ev => {
    if (!pegang) return; pegang = null;
    if (Math.abs(geser) > 6) { const r = Math.round(tuju); ke(r); return; }
    const r = isi.getBoundingClientRect(), x = ev.clientX - r.left - r.width / 2, w = hp[0].offsetWidth; if (Math.abs(x) > w * .5) ke(Math.round(tuju) + Math.sign(x));
  });
  addEventListener('pointercancel', () => { if (pegang) { pegang = null; ke(Math.round(tuju)); } });
  new ResizeObserver(gambar).observe(isi); gambar();
  if (gerak) new IntersectionObserver(([m]) => { henti(); if (m.isIntersecting && !dipilih) otomatis = setInterval(() => ke(Math.round(tuju) + 1), 2800); }, { threshold: .35 }).observe(s);
}
