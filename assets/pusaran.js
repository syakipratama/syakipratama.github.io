/* Pusaran karya: layar melengkung mengelilingi Tama. WebGL murni, tanpa pustaka. */
function pusaran(kanvas, { atlas, badan, gerak }) {
  const gl = kanvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!gl) return null;
  const vs = `#version 300 es
  in vec2 a; out vec2 uv; out float jauh; uniform mat4 pv; uniform vec4 g; uniform vec4 h; uniform int jenis;
  void main(){ vec3 p; uv=a;
    if(jenis==0){ float s=g.x+(a.x-.5)*g.y, r=g.z+(a.y-.5)*g.w*.28; p=vec3(sin(s)*r,h.x+(a.y-.5)*g.w,cos(s)*r); if(h.z>.5) p.y=-p.y; if(h.y<0.) uv.x=1.-uv.x; }
    else if(jenis==1){ p=vec3((a.x-.5)*g.x,a.y*g.y,0.); if(h.z>.5) p.y=-p.y; }
    else p=vec3((a.x-.5)*g.x,.0,(a.y-.5)*g.x);
    gl_Position=pv*vec4(p,1.); jauh=gl_Position.w; }`;
  const fs = `#version 300 es
  precision highp float; precision highp int; in vec2 uv; in float jauh; out vec4 o; uniform sampler2D t; uniform int jenis; uniform vec4 f; uniform vec4 k;
  void main(){
    if(jenis==0){ vec2 q=abs(uv-.5)*vec2(.8,1.); vec2 d=q-vec2(.4,.5)+.055; float s=length(max(d,0.))-.055; float w=fwidth(s); float al=1.-smoothstep(-w,w,s); if(al<.02) discard;
      vec3 c=texture(t,(f.xy+vec2(mix(.012,.988,uv.x),mix(.988,.012,uv.y)))/vec2(10.,5.),k.y).rgb; float kab=clamp((jauh-k.z)/k.w,0.,1.); c=mix(c,vec3(.02,.06,.34),kab*.82);
      c+=vec3(.35,.55,1.)*smoothstep(.03,.0,-s)*.4; c+=vec3(.55,.7,1.)*pow(max(0.,1.-abs(uv.x*.8+uv.y-1.25)*2.2),3.)*.13; c*=mix(.8,1.06,uv.y); if(f.z>.5){ al*=.3*(1.-uv.y); } al*=smoothstep(.55,1.5,jauh)*k.x; o=vec4(c*al,al); }
    else if(jenis==1){ vec4 c=texture(t,vec2(uv.x,1.-uv.y),-.9); float al=c.a*mix(smoothstep(.0,.16,uv.y),1.,f.x)*f.y; float tepi=0.; for(int i=0;i<6;i++){ float q=float(i)*1.0472; tepi+=1.-texture(t,vec2(uv.x,1.-uv.y)+vec2(cos(q)*.021,sin(q)*.014),1.5).a; tepi+=1.-texture(t,vec2(uv.x,1.-uv.y)+vec2(cos(q)*.009,sin(q)*.006),.5).a; } tepi=smoothstep(0.,.62,tepi/12.); c.rgb+=vec3(.16,.36,1.)*tepi*.62*c.a; c.rgb+=vec3(.05,.14,.5)*pow(1.-uv.y,2.)*.55; if(f.z>.5) al*=.32*smoothstep(.42,.0,uv.y); if(al<.01) discard; o=vec4(c.rgb*al,al); }
    else { float r=length(uv-.5)*2.; float a=pow(max(0.,1.-r),1.6)*f.x; vec3 c=mix(vec3(.08,.25,1.),vec3(.62,.82,1.),pow(max(0.,1.-r*1.6),2.)); o=vec4(c*a,a); } }`;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr); gl.useProgram(pr);
  const U = {}; for (const n of ['pv', 'g', 'h', 'jenis', 't', 'f', 'k']) U[n] = gl.getUniformLocation(pr, n);
  const N = 18, v = []; for (let i = 0; i <= N; i++) v.push(i / N, 0, i / N, 1);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const muat = (url, mip) => new Promise((ok, no) => { const i = new Image(); i.onload = () => { try { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); ok(t); } catch (e) { no(e); } }; i.onerror = no; i.src = url; });
  const CINCIN = [[2.7, 1.05, .45, 13, 1], [4.2, 1.55, 1.35, 14, -1], [6.3, 2.3, 2.6, 15, 1], [9.4, 3.3, 4.6, 16, -1]];
  const lembar = []; let q = 0;
  CINCIN.forEach(([r, t, y, n, arah], j) => { for (let i = 0; i < n; i++) lembar.push({ j, r, t, y, arah, a: i / n * Math.PI * 2 + j * .4, no: q++ % 50 }); });
  let T1, T2, W = 1, H = 1, kam = { x: 0, y: 7, z: 10 }, lihat = { x: 0, y: 1, z: 0 }, geserX = 0, PV;
  const kali = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
  const satu = a => { const l = Math.hypot(...a); return a.map(x => x / l); }, silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], titik = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const FOV = 50 * Math.PI / 180, F = 1 / Math.tan(FOV / 2);
  const campur = (a, b, t) => a + (b - a) * t;
  function panel(l, e, muncul, sempit, pantul) {
    const h = l.t * (1 + e * .5); gl.bindTexture(gl.TEXTURE_2D, T1); gl.uniform1i(U.jenis, 0); gl.uniform4f(U.g, l.a, h * .8 / l.r, l.r, h); gl.uniform4f(U.h, l.Y, l.luar ? 1 : -1, pantul, 0);
    gl.uniform4f(U.f, l.no % 10, Math.floor(l.no / 10), pantul, 0); gl.uniform4f(U.k, muncul * (pantul ? 1 - e : 1), pantul ? 3 : l.d < 4 && e < .5 ? .8 : -.4, campur(sempit ? 11 : 9.5, 2.5, e), 9); gl.drawArrays(gl.TRIANGLE_STRIP, 0, N * 2 + 2);
  }
  const api = {
    mutu: 1, atas: 0,
    ukur() { const d = Math.min(devicePixelRatio || 1, 1.5) * api.mutu; W = kanvas.clientWidth; H = kanvas.clientHeight; kanvas.width = W * d; kanvas.height = H * d; gl.viewport(0, 0, kanvas.width, kanvas.height); },
    gambar(e, putar, mx = 0, my = 0, muncul = 1, orbit = 0) {
      if (!T1) return; const rasio = W / H, sempit = rasio < .9;
      const dekat = sempit ? Math.max(1.08 / (.9326 * rasio), 1.95) : 1.95, yD = api.atas ? 1.9 - (H / 2 - api.atas) * 2 * dekat / (H * F) : sempit ? .98 : .99; /* api.atas: tepi atas foto, di bawah nama */
      const tinggi = sempit ? 9.4 : 6.9, mundur = sempit ? 9.6 : 7.4;
      const c = Math.pow(e, .55); kam = { x: mx * 1.1 * (1 - e), y: campur(tinggi - my * .7, yD, c), z: campur(mundur, dekat, c) }; lihat = { x: 0, y: campur(sempit ? 1.35 : 1.25, yD, c), z: 0 };
      geserX = sempit ? 0 : -.085 * e;
      const z = satu([kam.x - lihat.x, kam.y - lihat.y, kam.z - lihat.z]), x = satu(silang([0, 1, 0], z)), y = silang(z, x), p = [kam.x, kam.y, kam.z];
      const V = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -titik(x, p), -titik(y, p), -titik(z, p), 1]);
      const P = new Float32Array([F / rasio, 0, 0, 0, 0, F, 0, 0, -geserX, 0, -1.01, -1, 0, 0, -.2, 0]); PV = kali(P, V);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniformMatrix4fv(U.pv, false, PV);
      const daftar = lembar.map(l => { const buka = 1 + e * (1.5 - l.j * .3), a = l.a + orbit + putar * l.arah / (1 + l.j * .45) + (1 - muncul) * (1.5 + l.j) * l.arah, r = l.r * buka * campur(1.7, 1, muncul), Y = l.y + e * (.5 + l.j * .1); const X = Math.sin(a) * r, Z = Math.cos(a) * r; return { ...l, a, r, Y, d: (X - kam.x) * -z[0] + (Y - kam.y) * -z[1] + (Z - kam.z) * -z[2], luar: X * (kam.x - X) + Z * (kam.z - Z) > 0 }; });
      const orang = kam.x * z[0] + (kam.y - .9) * z[1] + kam.z * z[2];
      gl.uniform1i(U.jenis, 2); gl.uniform4f(U.g, 6.5 + e * 5, 0, 0, 0); gl.uniform4f(U.f, .95 * (1 - e * .4), 0, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, N * 2 + 2);
      const b = campur(1.55, 1, e);
      if (e < .98) for (const l of daftar) if (l.j < 2 && l.d > .6) panel(l, e, muncul, sempit, 1);
      if (e < .98) { gl.bindTexture(gl.TEXTURE_2D, T2); gl.uniform1i(U.jenis, 1); gl.uniform4f(U.g, 1.2667 * b, 1.9 * b, 0, 0); gl.uniform4f(U.h, 0, 0, 1, 0); gl.uniform4f(U.f, 1, 1 - e, 1, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, N * 2 + 2); }
      daftar.push({ orang: true, d: orang }); daftar.sort((a, b) => b.d - a.d);
      for (const l of daftar) {
        if (l.orang) { gl.bindTexture(gl.TEXTURE_2D, T2); gl.uniform1i(U.jenis, 1); gl.uniform4f(U.h, 0, 0, 0, 0); gl.uniform4f(U.g, 1.2667 * b, 1.9 * b, 0, 0); gl.uniform4f(U.f, sempit ? 0 : Math.max(0, e - .85) / .15, 1, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, N * 2 + 2); continue; }
        if (l.d < .3) continue;
        panel(l, e, muncul, sempit, 0);
      }
    },
    /* kotak foto di layar, untuk menempelkan garis pada kepalan */
    kotak() { const pr = (x, y) => { const w = PV[3] * x + PV[7] * y + PV[15]; return [((PV[0] * x + PV[4] * y + PV[12]) / w + 1) / 2 * W, (1 - (PV[1] * x + PV[5] * y + PV[13]) / w) / 2 * H]; }; const a = pr(-.63335, 1.9), b = pr(.63335, 0); return { x: a[0], y: a[1], w: b[0] - a[0], h: b[1] - a[1] }; },
    siap: null
  };
  /* Dibuka langsung dari folder (file://), gambar biasa tidak boleh jadi tekstur: pakai salinan di tekstur.js */
  const cadangan = () => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/tekstur.js'; s.onload = ok; s.onerror = no; document.head.append(s); }).then(() => Promise.all([muat(TEKSTUR.atlas), muat(TEKSTUR.badan)]));
  const batas = new Promise((_, no) => setTimeout(() => no(new Error('terlalu lama')), 15000));
  api.siap = Promise.race([Promise.all([muat(atlas), muat(badan)]).catch(cadangan), batas]).then(([a, b]) => { T1 = a; T2 = b; });
  return api;
}
