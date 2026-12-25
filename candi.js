/* candi.js: model 3D Candi Borobudur. Satuan meter; +x timur, +y atas, +z selatan.

   Dari sumber: denah 123 m, kaki setinggi 4 m, stupa induk bergaris tengah 9,9 m,
   puncak sekitar 35 m, relung 104/104/88/72/64, stupa berlubang 32/24/16.
   Diperkirakan: lebar tiap teras, tinggi tiap lorong, jari-jari teras bundar, ukuran arca.

   p adalah kemajuan cerita, 0 sampai 8:
   0-1 bukit, 1-2 kaki, 2-3 lorong, 3-4 arca, 4-5 stupa berlubang, 5-6 stupa induk,
   6-7 tertimbun lalu dibersihkan, 7-8 dibongkar dan disusun lagi. */
(function () {
'use strict';
const T = window.THREE, Arca = window.Arca;
if (!T || !Arca) { window.Candi = null; return; }
const C = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, k) => a + (b - a) * k;
const sm = k => { k = C(k); return k * k * (3 - 2 * k); };
const out = k => 1 - (1 - k) ** 3;
let seed = 11;
const rnd = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
const PI = Math.PI, RAD = PI / 180;

const A = [61.5, 53.5, 47.5, 42, 36.8, 32];            // setengah sisi: kaki tambahan, lalu langkan 1 sampai 5
const F = [4, 5.4, 9.2, 12.9, 16.2, 19.3];             // muka lantai: kaki, lorong 1-4, pelataran
const RB = [25.5, 19, 13], FB = [21, 22.7, 24.4];      // teras bundar
const RELUNG = [104, 104, 88, 72, 64], CINCIN = [[32, 22.5, 19.3 + 1.7], [24, 15.8, 22.7], [16, 10.5, 24.4]];
const PUNCAK = 35.4;
let kotor = true;                                        // true: gambar ulang seluruh keadaan

/* ---------- tekstur ---------- */
function kanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; }
function jadiTex(c, srgb) { const t = new T.CanvasTexture(c); if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
/* Peta tinggi abu-abu menjadi peta normal, supaya cahaya mengikuti ukirannya. */
function normalDari(ctx, w, h, kuat) {
  const s = ctx.getImageData(0, 0, w, h).data, [c, g] = kanvas(w, h), o = g.createImageData(w, h), d = o.data;
  for (let y = 0; y < h; y++) {
    const a = ((y + h - 1) % h) * w, b = ((y + 1) % h) * w, r = y * w;
    for (let x = 0; x < w; x++) {
      const l = s[(r + (x + w - 1) % w) * 4], k = s[(r + (x + 1) % w) * 4], u = s[(a + x) * 4], n = s[(b + x) * 4];
      const dx = (l - k) / 255 * kuat, dy = (n - u) / 255 * kuat, m = 1 / Math.sqrt(dx * dx + dy * dy + 1), i = (r + x) * 4;
      d[i] = (dx * m * .5 + .5) * 255; d[i + 1] = (dy * m * .5 + .5) * 255; d[i + 2] = (m * .5 + .5) * 255; d[i + 3] = 255;
    }
  }
  g.putImageData(o, 0, 0); return jadiTex(c);
}
const [texBatu, norBatu] = (() => {                      // susunan batu andesit, 4,6 m lebar, 20 lapis
  const n = 1024, [c, g] = kanvas(n, n), [hc, hg] = kanvas(n, n), baris = 20, bh = n / baris;
  g.fillStyle = '#4a4a46'; g.fillRect(0, 0, n, n); hg.fillStyle = '#202020'; hg.fillRect(0, 0, n, n);
  for (let r = 0; r < baris; r++) {
    let x = -rnd() * 90; const awal = x;
    while (x < awal + n) {
      let w = 84 + rnd() * 44; if (awal + n - x - w < 50) w = awal + n - x;
      const v = 118 + rnd() * 44, t = rnd(), warna = t < .1 ? [v + 10, v + 1, v - 13] : t < .2 ? [v - 26, v - 26, v - 26] : [v, v - 1, v - 6];
      for (const X of [x, x + n, x - n]) {
        g.fillStyle = `rgb(${warna.map(q => q | 0)})`; g.fillRect(X + 1.4, r * bh + 1.4, w - 2.8, bh - 2.8);
        const k = 150 + rnd() * 50; hg.fillStyle = `rgb(${k},${k},${k})`; hg.beginPath(); hg.roundRect(X + 2.5, r * bh + 2.5, w - 5, bh - 5, 5); hg.fill();
      }
      x += w;
    }
  }
  for (let i = 0; i < 24000; i++) {                      // pori batu
    const x = rnd() * n, y = rnd() * n, s = .5 + rnd() ** 3 * 2, gelap = rnd() < .62;
    g.fillStyle = gelap ? `rgba(30,30,28,${.1 + rnd() * .3})` : `rgba(214,212,200,${.06 + rnd() * .2})`; g.fillRect(x, y, s, s);
    hg.fillStyle = gelap ? 'rgba(60,60,60,.45)' : 'rgba(215,215,215,.22)'; hg.fillRect(x, y, s, s);
  }
  for (let i = 0; i < 130; i++) {                        // lumut kerak pucat
    const x = rnd() * n, y = rnd() * n, s = 5 + rnd() * 22, a = g.createRadialGradient(x, y, 0, x, y, s);
    a.addColorStop(0, `rgba(208,205,188,${.1 + rnd() * .24})`); a.addColorStop(1, 'rgba(208,205,188,0)'); g.fillStyle = a; g.fillRect(x - s, y - s, s * 2, s * 2);
  }
  return [jadiTex(c, true), normalDari(hg, n, n, 2.1)];
})();
const [texPori, norPori] = (() => {                      // andesit polos berpori untuk arca
  const n = 512, [c, g] = kanvas(n, n), [hc, hg] = kanvas(n, n); g.fillStyle = '#b4b1a8'; g.fillRect(0, 0, n, n); hg.fillStyle = '#b0b0b0'; hg.fillRect(0, 0, n, n);
  for (let i = 0; i < 90; i++) { const x = rnd() * n, y = rnd() * n, s = 14 + rnd() * 50, v = rnd() < .55 ? '70,70,64' : '226,222,206'; for (const X of [x - n, x, x + n]) for (const Y of [y - n, y, y + n]) { const a = g.createRadialGradient(X, Y, 0, X, Y, s); a.addColorStop(0, `rgba(${v},.2)`); a.addColorStop(1, `rgba(${v},0)`); g.fillStyle = a; g.fillRect(X - s, Y - s, s * 2, s * 2); } }
  for (let i = 0; i < 9000; i++) { const x = rnd() * n, y = rnd() * n, s = .6 + rnd() ** 4 * 4.4, d = rnd() < .7; g.fillStyle = d ? `rgba(38,38,34,${.12 + rnd() * .4})` : `rgba(240,238,226,${.08 + rnd() * .2})`; hg.fillStyle = d ? `rgba(40,40,40,${.3 + rnd() * .5})` : 'rgba(230,230,230,.25)'; for (const G of [g, hg]) { G.beginPath(); G.arc(x, y, s / 2, 0, 7); G.fill(); } }
  return [jadiTex(c, true), normalDari(hg, n, n, 1.5)];
})();
for (const t of [texPori, norPori]) t.repeat.set(5, 5);
const texNoda = (() => {                                 // noda besar (merah) dan halus (hijau), bisa disambung
  const n = 256, [c, g] = kanvas(n, n); g.fillStyle = 'rgb(128,128,0)'; g.fillRect(0, 0, n, n);
  const bercak = (jml, s0, s1, ch) => { for (let i = 0; i < jml; i++) {
    const x = rnd() * n, y = rnd() * n, s = s0 + rnd() * s1, v = rnd() < .5 ? 0 : 255, a = .1 + rnd() * .22;
    for (const X of [x - n, x, x + n]) for (const Y of [y - n, y, y + n]) {
      if (X + s < 0 || X - s > n || Y + s < 0 || Y - s > n) continue;
      const k = g.createRadialGradient(X, Y, 0, X, Y, s), w = ch ? `128,${v},0` : `${v},128,0`; k.addColorStop(0, `rgba(${w},${a})`); k.addColorStop(1, `rgba(${w},0)`); g.fillStyle = k; g.fillRect(X - s, Y - s, s * 2, s * 2);
    } } };
  bercak(120, 24, 46, 0); bercak(420, 3, 9, 1);
  return jadiTex(c);
})();
/* Relief: empat panel hasil pahatan alat/pahat-relief.js. Dimuat menyusul, lalu digambar ulang. */
const [texRelief, norRelief] = (() => {
  const W = 4096, H = 384, [c, g] = kanvas(W, H), [nc, ng] = kanvas(W, H); ng.fillStyle = 'rgb(128,128,255)'; ng.fillRect(0, 0, W, H);
  g.fillStyle = '#a5a29a'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < 5; y++) for (let X = -rnd() * 90; X < W;) { const w = 130 + rnd() * 90, v = 150 + rnd() * 30, t = rnd() < .12 ? 14 : 0; g.fillStyle = `rgb(${v + 3 + t | 0},${v | 0},${v - 8 - t | 0})`; g.fillRect(X, y * H / 5, w - 1.5, H / 5 - 1.5); X += w; }
  const warna = jadiTex(c, true), nor = jadiTex(nc);
  if (window.RELIEF) for (const [k, f] of [['nor', im => { ng.drawImage(im, 0, 0); nor.needsUpdate = true; }], ['ao', im => { g.globalCompositeOperation = 'multiply'; g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-over'; warna.needsUpdate = true; }]]) { const im = new Image(); im.onload = () => { f(im); kotor = true; if (window.Candi.saatSiap) window.Candi.saatSiap(); }; im.src = window.RELIEF[k]; }
  return [warna, nor];
})();

/* ---------- material ---------- */
const potong = { kaki: new T.Plane(new T.Vector3(0, -1, 0), 0), persegi: new T.Plane(new T.Vector3(0, -1, 0), 0), bundar: new T.Plane(new T.Vector3(0, -1, 0), 0) };
const semua = [];
function bernoda(m, kuat = 1) {                          // noda, lumut, dan pudar yang menyatu antar batu
  m.onBeforeCompile = s => {
    s.uniforms.uNoda = { value: texNoda };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vA;')
      .replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wq = vec4(transformed, 1.); vec3 an = objectNormal;
      #ifdef USE_INSTANCING
      wq = instanceMatrix * wq; an = mat3(instanceMatrix) * an;
      #endif
      vW = wq.xyz; vA = an;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vA; uniform sampler2D uNoda;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 a3 = abs(normalize(vA)); vec2 nq = a3.y > .62 ? vW.xz : (a3.x > a3.z ? vW.zy : vW.xy);
      float n1 = texture2D(uNoda, nq * .043).r, n2 = texture2D(uNoda, nq * .31).g;
      float lum = smoothstep(.5, .8, n1 * .7 + n2 * .42) * (.35 + .65 * step(.4, a3.y));
      diffuseColor.rgb *= mix(1., mix(.62, 1.32, n1) * mix(.82, 1.18, n2), ${kuat.toFixed(2)});
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.78, .92, .5), lum * ${(kuat * .7).toFixed(2)});`);
  };
  semua.push(m); return m;
}
const std = o => new T.MeshStandardMaterial(Object.assign({ roughness: .96, metalness: 0, vertexColors: true }, o));
const bata = (bidang, o) => bernoda(std(Object.assign({ map: texBatu, normalMap: norBatu, normalScale: new T.Vector2(.9, .9), clippingPlanes: bidang ? [bidang] : null, clipShadows: true }, o)));
const M = {
  kaki: bata(potong.kaki), persegi: bata(potong.persegi), bundar: bata(potong.bundar),
  relief: bernoda(std({ map: texRelief, normalMap: norRelief, normalScale: new T.Vector2(1, 1), clippingPlanes: [potong.persegi] }), .6),
  pahat: bernoda(std({ map: texBatu, normalMap: norBatu, normalScale: new T.Vector2(.7, .7) })), arca: bernoda(std({ map: texPori, normalMap: norPori, normalScale: new T.Vector2(.8, .8), color: '#c9c6bd' })), kerawang: bernoda(std({ map: texBatu, normalMap: norBatu, normalScale: new T.Vector2(.6, .6), side: T.DoubleSide })),
  tanah: bernoda(std({ roughness: 1 }), .85), daun: std({ roughness: .95 }), balok: bernoda(std({ color: '#96938a' }), .6)
};
semua.push(M.daun);

/* ---------- alat bentuk ---------- */
/* Denah persegi bersudut banyak. n dan d membuat celah untuk tangga di tengah tiap sisi. */
function garis(a, { s1 = 2, s2 = 2, n = 0, d = 0 } = {}) {
  const k = a - s1 - s2, c2 = .72 * a, c1 = .46 * a, p = [[-k, k]];
  if (s2) p.push([-c2, k], [-c2, a - s1]);
  p.push([-c1, a - s1], [-c1, a]); if (n) p.push([-n, a], [-n, a - d], [n, a - d], [n, a]); p.push([c1, a], [c1, a - s1]);
  if (s2) p.push([c2, a - s1], [c2, k]);
  return [(u, v) => [u, v], (u, v) => [v, -u], (u, v) => [-u, -v], (u, v) => [-v, u]].flatMap(f => p.map(q => f(...q)));
}
const lingkar = (R, e = 2, n = 96) => Array.from({ length: n }, (_, i) => { const t = i / n * PI * 2, s = Math.sin(t), c = Math.cos(t), k = R / (Math.abs(s) ** e + Math.abs(c) ** e) ** (1 / e); return [s * k, c * k]; });
function geser(pts, o, tutup = true) {
  const n = pts.length, N = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return pts.map((p, i) => {
    let a = i || tutup ? N(pts[(i + n - 1) % n], p) : null, b = i < n - 1 || tutup ? N(p, pts[(i + 1) % n]) : null; a = a || b; b = b || a;
    const k = o / (1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}
/* Menyapu profil pelipit [geser keluar, tinggi, gelap terang] sepanjang garis denah. */
function sapu(pts, prof, y0, { su = 4.6, sv = 4.4, tutup = true, penuh = false, u0 = 0 } = {}) {
  const P = [], U = [], K = [], R = prof.map(q => geser(pts, q[0], tutup)), n = pts.length, m = tutup ? n : n - 1;
  let u = 0; const t = [0]; for (let j = 1; j < prof.length; j++) t.push(t[j - 1] + Math.hypot(prof[j][0] - prof[j - 1][0], prof[j][1] - prof[j - 1][1]));
  for (let i = 0; i < m; i++) {
    const k = (i + 1) % n, L = Math.hypot(pts[k][0] - pts[i][0], pts[k][1] - pts[i][1]), u1 = u + L;
    for (let j = 0; j < prof.length - 1; j++) {
      const a = R[j][i], b = R[j][k], c = R[j + 1][k], d = R[j + 1][i], ya = y0 + prof[j][1], yb = y0 + prof[j + 1][1];
      const va = penuh ? j : t[j] / sv, vb = penuh ? j + 1 : t[j + 1] / sv, ka = prof[j][2] ?? 1, kb = prof[j + 1][2] ?? 1;
      const v = [[a, ya, u, va, ka], [b, ya, u1, va, ka], [c, yb, u1, vb, kb], [d, yb, u, vb, kb]];
      for (const q of [0, 1, 2, 0, 2, 3]) { const w = v[q]; P.push(w[0][0], w[1], w[0][1]); U.push(w[2] / su + u0, w[3]); K.push(w[4], w[4], w[4]); }
    }
    u = u1;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.computeVertexNormals(); return g;
}
function datar(pts, lubang, y, terang = .92) {
  const s = new T.Shape(pts.map(p => new T.Vector2(p[0], -p[1]))); if (lubang) s.holes.push(new T.Path(lubang.map(p => new T.Vector2(p[0], -p[1]))));
  const g = new T.ShapeGeometry(s).toNonIndexed(); g.rotateX(-PI / 2); g.translate(0, y, 0);
  const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / 4.6, p.getZ(i) / 4.4);
  return warnai(g, terang);
}
function warnai(g, v) { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(v, v, v); if (typeof v === 'string') c.set(v); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }
function balok(w, h, d, x, y, z, v = 1) {               // y sisi bawah; uv mengikuti ukuran supaya susunan batu tetap wajar
  const g = new T.BoxGeometry(w, h, d).toNonIndexed(), u = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < u.count; i++) { const nx = Math.abs(n.getX(i)) > .5, ny = Math.abs(n.getY(i)) > .5; u.setXY(i, u.getX(i) * (nx ? d : w) / 4.6 + x * .13, u.getY(i) * (ny ? d : h) / 4.4 + y / 4.4); }
  g.translate(x, y + h / 2, z); return warnai(g, v);
}
const putar = (pr, n = 8) => { const g = new T.LatheGeometry(pr.map(q => new T.Vector2(...q)), n).toNonIndexed(), u = g.attributes.uv, k = Math.max(...pr.map(q => q[0])) * 6.283 / 4.6, t = Math.max(...pr.map(q => q[1])) / 4.4; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * t); const p = g.attributes.position, m = g.attributes.normal; for (let i = 0; i < u.count; i += 3) if (m.getY(i) + m.getY(i + 1) + m.getY(i + 2) > 2.2) for (let j = i; j < i + 3; j++) u.setXY(j, p.getX(j) / 4.6, p.getZ(j) / 4.4); return warnai(g, 1); };
function satukan(list) {
  const L = list.map(g => g.index ? g.toNonIndexed() : g), n = L.reduce((a, g) => a + g.attributes.position.count, 0), o = new T.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * s); let i = 0; for (const g of L) { const q = g.attributes[k]; if (q) a.set(q.array, i); i += g.attributes.position.count * s; } o.setAttribute(k, new T.BufferAttribute(a, s)); }
  return o;
}
const pindah = (g, x, y, z, k = 1, ry = 0) => { if (k !== 1) g.scale(k, k, k); if (ry) g.rotateY(ry); g.translate(x, y, z); return g; };

/* ---------- lapisan ---------- */
const scene = new T.Scene(), situs = new T.Group(), kaki = new T.Group(), persegi = new T.Group(), bundar = new T.Group();
scene.add(situs, kaki, persegi, bundar);
const G3 = { kaki, persegi, bundar };
const pasang = (list, mat, g) => { const o = new T.Mesh(satukan(list), mat); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; };
const LEBAR = 1.3;                                       // setengah lebar tangga
/* Tangga di keempat sisi, dari jari-jari r0 (bawah) ke r1 (atas), diapit pipi tangga. */
function tangga(r0, y0, r1, y1, pipi) {
  const n = Math.ceil((y1 - y0) / .27), dr = (r0 - r1) / n, dh = (y1 - y0) / n, L = [];
  for (let s = 0; s < 4; s++) for (let i = 0; i < n; i++) {
    const z = r0 - (i + .5) * dr, h = (i + 1) * dh, a = [balok(LEBAR * 2, h, dr + .02, 0, y0, z, .96)];
    if (pipi > LEBAR) for (const e of [-1, 1]) a.push(balok(pipi - LEBAR, h + .5, dr + .02, e * (pipi + LEBAR) / 2, y0, z, 1.04));
    for (const g of a) { g.rotateY(s * PI / 2); L.push(g); }
  }
  return L;
}

/* kaki tambahan yang menutup relief paling bawah */
{
  const B = garis(A[0], { n: 1.4, d: 4.6 });
  pasang([sapu(B, [[0, 0, .6], [0, .95], [-.22, 1.1, .85], [-.22, 1.4], [-1.7, 1.45, .85], [-1.7, 1.75, .65], [-1.45, 1.9], [-1.45, 2.3], [-1.6, 2.4, .8], [-1.6, 3.25], [-1.3, 3.4, .85], [-1.15, 3.55], [-1.15, 3.85], [-1.3, 4, .95]], 0),
    datar(geser(B, -1.3), garis(A[1] + .5), F[0]), ...tangga(62.3, 0, 57, F[0], 3.2)], M.kaki, kaki);
}
/* massa teras persegi, lorong, dan langkan */
{
  const L = [], R = [], O = [null];
  L.push(sapu(garis(A[1]), [[2.4, 0, .5], [2.4, .45], [2.1, .55, .7], [2.1, .95], [1.7, 1.02, .75], [1.6, 1.1, .7]], 0));
  R.push(sapu(garis(A[1]), [[1.62, 1.1], [1.62, 2.5]], 0, { su: 15.1, penuh: true }));
  L.push(sapu(garis(A[1]), [[1.62, 2.5, .8], [1.9, 2.62], [2.15, 2.8], [2.15, 3.1], [1.4, 3.2, .8], [1.4, 3.9], [.9, 3.98, .75], [.9, 4.45], [.6, 4.6, .8], [.6, 5.0], [.9, 5.15], [.9, 5.4]], 0));
  L.push(...tangga(A[1] + 3, F[0], A[1] + .8, F[1], 2.2));
  for (let i = 1; i <= 5; i++) O.push(garis(A[i], i === 1 ? {} : { n: 2.2, d: 3.4, s2: i === 5 ? 0 : 2 }));
  for (let i = 1; i <= 5; i++) {
    const penuh = garis(A[i], { s2: i === 5 ? 0 : 2 }), y = F[i];
    if (i > 1) {
      const H = F[i] - F[i - 1], y0 = F[i - 1], b = i === 2 ? [[.68, 1.56], [1.7, 2.58]] : [[.75, H - 1.25]];
      L.push(sapu(O[i], [[.9, 0, .45], [.9, .24, .7], [.72, .3, .6], [.52, .46, .8], [.35, .52, .6], [.35, b[0][0], .8]], y0));
      b.forEach(([p, q], k) => R.push(sapu(O[i], [[.3, p], [.3, q]], y0, { su: (q - p) * 10.67, penuh: true, u0: k * .5 + i * .27 })));
      if (b[1]) L.push(sapu(O[i], [[.36, b[0][1], .8], [.36, b[1][0], .8]], y0));
      const t = b.at(-1)[1]; L.push(sapu(O[i], [[.35, t, .7], [.55, t + .1], [.74, t + .24], [.74, t + .42], [.32, t + .5, .65], [.32, H - .1, .9], [0, H - .02], [0, H]], y0), ...tangga(A[i] + .75, y0, A[i] - 2.75, y, 2.2));
    }
    L.push(datar(i === 1 ? garis(A[1] + .9) : O[i], i < 5 ? garis(A[i + 1] + .1, { s2: i === 4 ? 0 : 2 }) : null, y));
    const n = penuh.length / 4, c = penuh.findIndex(q => Math.abs(q[0] - .46 * A[i]) < .01 && Math.abs(q[1] - A[i]) < .01);
    for (let s = 0; s < 4; s++) {                        // langkan dari gerbang ke gerbang
      const d = [[2, A[i]], [A[i], -2], [-2, -A[i]], [-A[i], 2]], e = [[A[i], 2], [2, -A[i]], [-A[i], -2], [-2, A[i]]];
      const j = [d[s]]; for (let k = 0; k < n; k++) j.push(penuh[(c + s * n + k) % penuh.length]); j.push(e[s]);
      const J = j.filter((q, k) => !k || Math.hypot(q[0] - j[k - 1][0], q[1] - j[k - 1][1]) > .05);
      L.push(sapu(J, [[0, 0, .6], [.2, .08], [.2, .26], [-.02, .34, .7], [-.02, .92], [.22, 1.04], [.22, 1.3], [-.95, 1.32, .75], [-.95, 1.95], [-.8, 2.02], [-.8, 2.2], [-2.05, 2.2], [-2.05, 2.02], [-1.9, 1.94, .8], [-1.9, 1.72, .8]], y, { tutup: false }),
        sapu(J, [[-1.92, .4, .7], [-2.05, .3], [-2.2, .22], [-2.2, 0, .5]], y, { tutup: false }));
      const g = sapu(J, [[-1.9, 1.72], [-1.9, .4]], y, { su: 14.1, tutup: false, penuh: true }), u = g.attributes.uv; for (let k = 0; k < u.count; k++) u.setY(k, 1 - u.getY(k)); R.push(g);
    }
  }
  pasang(L, M.persegi, persegi); pasang(R, M.relief, persegi);
}
/* teras bundar dan stupa induk */
{
  const L = [], e = [2.32, 2.14, 2];
  for (let i = 0; i < 3; i++) {
    const O = lingkar(RB[i], e[i]), y0 = i ? FB[i - 1] : F[5], H = FB[i] - y0;
    L.push(sapu(O, [[.55, 0, .5], [.55, .28, .8], [.3, .38, .65], [.3, H - .62, .95], [.42, H - .5], [.62, H - .36], [.62, H - .1], [.5, H]], y0), datar(geser(O, .5), i < 2 ? lingkar(RB[i + 1], e[i + 1]) : null, FB[i]), ...tangga(RB[i] + 2.1, y0, RB[i] + .4, FB[i], 1.75));
  }
  const S = lingkar(4.95, 2, 64), genta = [];
  for (let k = 0; k <= 12; k++) { const s = k / 12, r = s < .42 ? 1 - .035 * s / .42 : .965 * Math.sqrt(Math.max(0, 1 - ((s - .42) / .64) ** 2.3)); genta.push([4.95 * (r - 1), 2.35 + s * 5.1]); }
  L.push(sapu(S, [[2.5, 0, .55], [2.5, .4], [2.2, .5, .7], [2.2, .8], [1.5, .9, .7], [1.75, 1.15], [1.6, 1.45], [.9, 1.62, .7], [.35, 1.7], [.35, 2.05], [.1, 2.12, .7], [0, 2.35, .8], ...genta.slice(1)], FB[2]));
  const y = FB[2] + 7.1; L.push(balok(3, .3, 3, 0, y - .1, 0), balok(2.5, 1.1, 2.5, 0, y + .2, 0), balok(3, .25, 3, 0, y + 1.3, 0));
  const pucuk = new T.CylinderGeometry(.5, .95, PUNCAK - y - 1.55, 8).toNonIndexed(); pucuk.translate(0, (PUNCAK + y + 1.55) / 2, 0); L.push(warnai(pucuk, 1));
  pasang(L, M.bundar, bundar);
}

/* ---------- kawanan benda kecil ---------- */
const D = new T.Object3D(), kawanan = [];
class Kawanan {
  constructor(geo, mat, it, g, o = {}) {
    Object.assign(this, { it, dur: .12, dari: [0, 5, 0], hantu: false }, o);
    this.m = new T.InstancedMesh(geo, mat, it.length); this.m.castShadow = o.bayang !== false; this.m.receiveShadow = true; this.m.frustumCulled = false;
    const c = new T.Color(); let a = 9, b = -9;
    it.forEach((i, n) => { a = Math.min(a, i.t); b = Math.max(b, (i.x2 || i.t) + this.dur); if (i.c) this.m.setColorAt(n, c.set(i.c)); });
    this.pergi = it.every(i => i.x2) ? b : 99; this.iv = [[a, b]]; if (it[0].g) this.iv.push([7.05, 7.95]); if (this.hantu) this.iv = [[7.05, 7.95]];
    this.last = null; this.ada = true; g.add(this.m); kawanan.push(this);
  }
  norma(p) { let r = this.iv[0][0]; for (const [a, b] of this.iv) if (p > a) r = Math.min(p, b); return r; }
  langkah(p) {
    const q = this.norma(p); if (q === this.last) return; this.last = q;
    const pugar = this.iv.at(-1)[0] === 7.05 && q > 7.05; this.ada = q > this.iv[0][0] && q < this.pergi; if (this.hantu) this.ada = q < 7.95 && q > 7.05; this.m.visible = this.ada; if (!this.ada) return;
    for (let n = 0; n < this.it.length; n++) {
      const i = this.it[n]; let k = this.hantu ? 1 : C((q - i.t) / this.dur); if (i.x2) k *= 1 - C((q - i.x2) / this.dur);
      const m = pugar && i.g ? sm((q - 7.07 - i.j * .22) / .15) - sm((q - 7.53 - (1 - i.j) * .22) / .15) : 0;
      if (this.hantu && m <= .001) k = 0;
      const e = 1 - out(k), s = Math.min(1, k * 3) * (i.s || 1), L = Math.sin(m * PI) * 9;
      if (k <= 0) { D.scale.setScalar(0); D.position.set(i.x, i.y, i.z); }
      else { const g = i.g || [0, 0, 0]; D.position.set(mix(i.x, g[0], m) + (i.d ? i.d[0] : this.dari[0]) * e, mix(i.y, g[1], m) + this.dari[1] * e + L, mix(i.z, g[2], m) + (i.d ? i.d[1] : this.dari[2]) * e); D.scale.set(s * (i.w || 1), s, s); }
      D.rotation.set(0, i.ry || 0, 0); D.updateMatrix(); this.m.setMatrixAt(n, D.matrix);
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}
const abu = () => { const v = .86 + rnd() * .24; return new T.Color(v * (1 + rnd() * .05), v, v * (.94 + rnd() * .05)); };

/* relung langkan: 432 buah, semuanya menghadap keluar */
const relung = [], arcaSisi = [];
RELUNG.forEach((jml, r) => {
  const a = A[r + 1], s2 = r === 4 ? 0 : 2, k = a - 2 - s2, c2 = .72 * a, c1 = .46 * a, ruas = s2 ? [[2.3, c1, a], [c1, c2, a - 2], [c2, k, k]] : [[2.3, c1, a], [c1, k, a - 2]];
  const n = jml / 8, L = ruas.map(q => q[1] - q[0]), tot = L.reduce((x, y) => x + y), bagi = L.map(l => Math.floor(l / tot * n));
  while (bagi.reduce((x, y) => x + y) < n) { const f = L.map((l, i) => l / (bagi[i] + 1)); bagi[f.indexOf(Math.max(...f))]++; }
  for (let s = 0; s < 4; s++) for (const e of [-1, 1]) ruas.forEach(([p, q, d], i) => { for (let j = 0; j < bagi[i]; j++) {
    const u = e * (p + (q - p) * (j + .5) / bagi[i]), z = d - .38, th = s * PI / 2, sn = Math.sin(th), cs = Math.cos(th);
    relung.push({ r, s, x: u * cs + z * sn, z: -u * sn + z * cs, y: F[r + 1] + 1.3, ry: th, u });
  } });
});
{
  const stupika = (k, y, x = 0, z = 0) => pindah(putar([[.36, 0], [.36, .1], [.27, .16], [.31, .36], [.24, .54], [.09, .62], [.09, .74], [.05, .8], [0, 1.15]], 7), x, y, z, k);
  const kecil = x => pindah(putar([[.36, 0], [.27, .16], [.31, .38], [.08, .64], [0, 1.15]], 5), x, 1.94, 0, .5);
  const lengkung = warnai(new T.TorusGeometry(.5, .1, 4, 7, PI).toNonIndexed(), 1); lengkung.translate(0, 1.05, .5);
  const geo = satukan([balok(1.95, .16, 1.2, 0, 0, 0), balok(.3, 1.5, 1, -.72, .16, -.02, .95), balok(.3, 1.5, 1, .72, .16, -.02, .95), balok(1.7, 1.55, .2, 0, .12, -.42, .5), balok(1.74, .22, 1.05, 0, 1.52, 0, .9), lengkung, balok(2, .2, 1.22, 0, 1.74, 0), balok(1.55, .2, .95, 0, 1.94, 0, .92), stupika(.95, 2.14), kecil(-.82), kecil(.82)]);
  const j = relung.map(() => rnd());
  const baris = relung.map((q, i) => {
    const t = 3.04 + q.r * .17 + (Math.abs(q.u) / 60) * .1 + rnd() * .02, R = Math.max(Math.abs(q.x), Math.abs(q.z)), k = (78 + (4 - q.r) * 5.2) / R;
    return { ...q, t, j: (4 - q.r) / 5 * .6 + j[i] * .4, g: [q.x * k, .05, q.z * k], c: abu() };
  });
  new Kawanan(geo, M.pahat, baris, persegi);
  ['bhumisparsa', 'wara', 'dhyana', 'abhaya', 'witarka'].forEach((m, k) => {
    const sisi = [1, 0, 3, 2][k];                        // timur, selatan, barat, utara
    const it = baris.filter(q => k === 4 ? q.r === 4 : q.r < 4 && q.s === sisi).map(q => ({ ...q, y: q.y + .16, t: q.t + .12, s: 1.12, g: [q.g[0], .2, q.g[2]] }));
    arcaSisi.push([new Kawanan(Arca.kasar(m), M.arca, it, persegi, { dari: [0, 3.5, 0], bayang: false }), k < 4 ? sisi : -1]);
  });
  const antara = []; for (let i = 0; i < baris.length - 1; i++) { const a = baris[i], b = baris[i + 1]; if (a.r !== b.r || a.s !== b.s) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < 5.2 && (Math.abs(a.x - b.x) < .1 || Math.abs(a.z - b.z) < .1)) antara.push({ x: (a.x + b.x) / 2, y: a.y, z: (a.z + b.z) / 2, t: a.t + .05, j: a.j, g: [(a.g[0] + b.g[0]) / 2, .05, (a.g[2] + b.g[2]) / 2], c: abu() }); }
  new Kawanan(satukan([balok(1, .5, .85, 0, 0, 0), stupika(1.05, .5)]), M.pahat, antara, persegi);

  /* gerbang berkepala kala di tiap tangga */
  const gb = satukan([balok(.85, 2.7, 1.5, -1.76, 0, 0), balok(.85, 2.7, 1.5, 1.76, 0, 0), balok(4.6, .3, 1.7, 0, 2.7, 0), balok(3.9, .5, 1.5, 0, 3, 0, .92), balok(3.2, .3, 1.35, 0, 3.5, 0), balok(2.4, .4, 1.15, 0, 3.8, 0, .92), balok(1.6, .35, .95, 0, 4.2, 0), stupika(1.15, 4.55), stupika(.6, 3.5, -1.7), stupika(.6, 3.5, 1.7), pindah(Arca.kala(), 0, 2.45, .72, 1.05)]);
  const gi = []; for (let i = 1; i <= 5; i++) for (let s = 0; s < 4; s++) { const r = A[i] - 1.1, th = s * PI / 2; gi.push({ x: Math.sin(th) * r, z: Math.cos(th) * r, y: F[i], ry: th, t: 3.1 + i * .15, j: .3 + rnd() * .3, g: [Math.sin(th) * r * (86 / r) + Math.cos(th) * (i - 3) * 7, .05, Math.cos(th) * r * (86 / r) - Math.sin(th) * (i - 3) * 7], c: abu() }); }
  new Kawanan(gb, M.pahat, gi, persegi, { dur: .16, dari: [0, 9, 0] });

  /* singa di kaki tangga dan pancuran makara di sudut */
  const si = []; for (let s = 0; s < 4; s++) for (const [r, y, w, k] of [[64.2, 0, 2.6, 1.35], [57.8, F[0], 3.4, 1.15], [A[1] - 3.1, F[1], 1.9, .85], [A[3] - 3.4, F[3], 1.8, .7]]) for (const e of [-1, 1]) { const th = s * PI / 2; si.push({ x: Math.sin(th) * r + Math.cos(th) * w * e, z: Math.cos(th) * r - Math.sin(th) * w * e, y, ry: th, s: k, t: 5.72 + rnd() * .1, c: abu() }); }
  new Kawanan(Arca.singa(), M.arca, si, kaki, { dari: [0, 2, 0] });
  const mk = []; for (let i = 1; i <= 5; i++) garis(A[i], { s2: i === 5 ? 0 : 2 }).forEach((p, k, all) => { const b = all[(k + 1) % all.length], a = all[(k + all.length - 1) % all.length], n = [(p[0] - a[0]) - (b[0] - p[0]), (p[1] - a[1]) - (b[1] - p[1])], l = Math.hypot(...n), c = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]); if (c < 0) mk.push({ x: p[0] + n[0] / l * .2, z: p[1] + n[1] / l * .2, y: F[i] - .25, ry: Math.atan2(n[0], n[1]), t: 5.72 + rnd() * .1, c: abu(), j: rnd(), g: [p[0] / l * 0 + p[0] * 1.62, .05, p[1] * 1.62] }); });
  new Kawanan(Arca.makara(), M.arca, mk, persegi, { dari: [0, 2, 0], bayang: false });
}

/* 72 stupa berlubang */
const TINGGI = 2.35, jari = s => 1.62 * (s < .3 ? 1 - .03 * s / .3 : .97 * Math.sqrt(Math.max(0, 1 - ((s - .3) / .76) ** 2.4)));
function kerawang(ketupat) {
  const n = 16, m = 4, a = .05, b = .86, P = [], N = [], U = [], tebal = .24;
  const ti = (th, s, d = 0) => { const r = jari(s) - d; return [Math.sin(th) * r, .5 + s * TINGGI - d * .3 * s, Math.cos(th) * r]; };
  const luar3 = (...v) => { for (const [th, s] of v) { P.push(...ti(th, s)); const q = (jari(s + .01) - jari(s - .01)) / .02, l = Math.hypot(TINGGI, q); N.push(Math.sin(th) * TINGGI / l, -q / l, Math.cos(th) * TINGGI / l); U.push(th * 1.6 / 4.6, s * TINGGI / 4.4); } };
  const va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3(), rata3 = (A, B, D) => { va.set(...B).sub(vc.set(...A)); vb.set(...D).sub(vc); va.cross(vb).normalize(); for (const q of [A, B, D]) { P.push(...q); N.push(va.x, va.y, va.z); U.push(q[0] / 4.6, q[1] / 4.4); } };
  const tengah = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    const t0 = i / n * PI * 2, t1 = (i + 1) / n * PI * 2, s0 = mix(a, b, j / m), s1 = mix(a, b, (j + 1) / m), tm = (t0 + t1) / 2, sm2 = (s0 + s1) / 2, dt = (t1 - t0) / 2, ds = (s1 - s0) / 2;
    const c = [[t0, s0], [t1, s0], [t1, s1], [t0, s1]], h = ketupat ? [[tm, sm2 - ds * .84], [tm + dt * .82, sm2], [tm, sm2 + ds * .84], [tm - dt * .82, sm2]] : [[tm - dt * .52, sm2 - ds * .56], [tm + dt * .52, sm2 - ds * .56], [tm + dt * .52, sm2 + ds * .56], [tm - dt * .52, sm2 + ds * .56]];
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4, M2 = tengah(c[k], c[l]), hm = tengah(h[k], h[l]);
      if (ketupat) { luar3(c[k], M2, h[k]); luar3(M2, c[l], h[k]); luar3(c[l], h[l], h[k]); } else { luar3(c[k], M2, hm); luar3(c[k], hm, h[k]); luar3(M2, c[l], h[l]); luar3(M2, h[l], hm); }
      const H0 = ti(...h[k]), H1 = ti(...h[l]), I0 = ti(...h[k], tebal), I1 = ti(...h[l], tebal); rata3(H0, H1, I1); rata3(H0, I1, I0);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); warnai(g, 1);
  const yb = .5 + b * TINGGI, rb = jari(b), pucuk = warnai(new T.CylinderGeometry(.16, .3, 1, 8).toNonIndexed(), 1); pucuk.translate(0, yb + 1.05, 0);
  return satukan([g, putar([[1.66, .42], [1.68, .6], [1.6, .64]], 20), putar([[rb + .02, yb - .02], [rb * .8, yb + .12], [0, yb + .16]], 14), balok(.95, .16, .95, 0, yb + .1, 0), balok(.74, .3, .74, 0, yb + .26, 0), pucuk]);
}
const stupa = [], arcaStupa = [], pamer = { x: 0, z: 0, y: 0, i: 0 };
CINCIN.forEach(([n, R, y], c) => { const O = [2.32, 2.14, 2][c]; for (let i = 0; i < n; i++) {
  const t = (i + .5) / n * PI * 2, s = Math.sin(t), k = Math.cos(t), r = R / (Math.abs(s) ** O + Math.abs(k) ** O) ** (1 / O);
  stupa.push({ c, x: s * r, z: k * r, y: c ? y : FB[0], ry: t, t: 4.42 + c * .13 + i / n * .12, cl: abu() });
} });
{
  pamer.i = 7; Object.assign(pamer, { x: stupa[7].x, y: stupa[7].y, z: stupa[7].z, ry: stupa[7].ry });   // stupa di timur yang dibuka untuk bagian mudra
  const alas = satukan([putar([[1.95, 0], [1.98, .16], [1.78, .22], [1.92, .38], [1.72, .5], [1.6, .54], [0, .54]], 20), putar([[.62, .54], [.66, .64], [.56, .7], [0, .7]], 12)]);
  new Kawanan(alas, M.pahat, stupa.map(q => ({ ...q, t: q.t - .12, c: q.cl })), bundar, { dari: [0, 2, 0] });
  arcaStupa.push(new Kawanan(Arca.kasar('dharmacakra'), M.arca, stupa.map(q => ({ ...q, y: q.y + .7, s: 1.2, t: q.t - .06, c: null })), bundar, { dari: [0, 3, 0], bayang: false }));
}
const sangkar = [[true, q => q.c < 2], [false, q => q.c === 2]].map(([k, f]) => new Kawanan(kerawang(k), M.kerawang, stupa.filter(f).map(q => ({ ...q, t: q.t + .08, c: q.cl })), bundar, { dari: [0, 7, 0], dur: .14 }));
const arcaPamer = new T.Mesh(new T.BufferGeometry(), M.arca); arcaPamer.castShadow = arcaPamer.receiveShadow = true; arcaPamer.visible = false;
arcaPamer.position.set(pamer.x, pamer.y + .7, pamer.z); arcaPamer.rotation.y = pamer.ry; arcaPamer.scale.setScalar(1.2); bundar.add(arcaPamer);

/* batu yang beterbangan ke tempatnya, lalu dijajarkan di halaman saat pemugaran */
{
  const it = [], pg = [], wkt = y => y < 5.4 ? 1.02 + y / 5.4 * .42 : 2.02 + (y - 5.4) / 16.2 * .92;
  const g = satukan([balok(.5, .24, .36, 0, 0, 0)]);
  for (let i = 1; i <= 5; i++) { const O = garis(A[i] + (i === 1 ? 2 : .4), { s2: i === 5 ? 0 : 2 }), y0 = i === 1 ? 0 : F[i - 1], y1 = F[i] + 2; for (let k = 0; k < 270; k++) {
    const e = Math.floor(rnd() * O.length), a = O[e], b = O[(e + 1) % O.length], f = rnd(), x = mix(a[0], b[0], f), z = mix(a[1], b[1], f), y = mix(y0, y1, k / 270), l = Math.hypot(x, z), t = wkt(y) - .1;
    it.push({ x, y, z, t, x2: t + .13, s: 1.9, ry: rnd() < .5 ? 0 : PI / 2, d: [x / l * 26, z / l * 26], c: abu() });
    const s = k % 4, q = Math.floor(k / 4) + (i - 1) * 68, kol = q % 38, bar = Math.floor(q / 38), th = s * PI / 2, u = -46 + kol * 2.5, w = 106 + bar * 1.9;
    pg.push({ x, y, z, t: 0, ry: rnd() < .5 ? 0 : PI / 2, s: 1.9, j: .2 + rnd() * .8, g: [u * Math.cos(th) + w * Math.sin(th), .05, -u * Math.sin(th) + w * Math.cos(th)], c: abu() });
  } }
  new Kawanan(g, M.balok, it, situs, { dur: .11, dari: [0, 13, 0] });
  new Kawanan(g, M.balok, pg, situs, { hantu: true });
}

/* ---------- bukit di dalam candi ---------- */
const jejari = (x, z) => { const a = Math.max(Math.abs(x), Math.abs(z)), b = Math.min(Math.abs(x), Math.abs(z)); return a + 4 * sm((b / (a + 1e-6) - .45) / .5); };
const lin = (t, r) => { for (let i = 1; i < t.length; i++) if (r <= t[i][0]) return mix(t[i - 1][1], t[i][1], C((r - t[i - 1][0]) / (t[i][0] - t[i - 1][0]))); return t.at(-1)[1]; };
const BENTUK = [[0, 19.1], [23, 19], [28.6, 18.6], [29.6, 15.9], [33.2, 15.7], [34.6, 12.6], [38.4, 12.4], [40, 8.9], [44, 8.7], [45.6, 5.1], [50.6, 4.9], [52.4, .4], [55, -.4], [80, -.6]];
const gumpal = (x, z) => Math.sin(x * .11 + 1.3) * Math.cos(z * .09) * .6 + Math.sin(x * .27 + z * .19) * .3 + Math.sin(x * .53 - z * .47) * .12;
const bukit = (() => {
  const n = 90, g = new T.PlaneGeometry(126, 126, n, n); g.rotateX(-PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3);
  g.setAttribute('color', new T.BufferAttribute(c, 3)); const o = new T.Mesh(g, M.tanah); o.receiveShadow = o.castShadow = true; situs.add(o);
  const rumput = new T.Color('#516d32'), tanah = new T.Color('#70503a'), w = new T.Color(); let akhir = -1;
  o.userData.atur = k => {
    if (k === akhir) return; akhir = k;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), alam = 13.5 * Math.exp(-((d / 34) ** 2.2)) * (1 + gumpal(x, z) * .14) + gumpal(x, z) * .35 * sm((62 - d) / 20) - .15 - 2 * sm((d - 56) / 6);
      const jadi = lin(BENTUK, jejari(x, z)) + gumpal(x * 1.7, z * 1.7) * .1, s = sm(k * 1.5 - d / 125); p.setY(i, mix(alam, jadi, s));
      w.copy(rumput).lerp(tanah, C(s * 1.3 + gumpal(x * 2, z * 2) * .16)).multiplyScalar(.86 + (gumpal(x * 3, z * 3) + 1) * .12); c[i * 3] = w.r; c[i * 3 + 1] = w.g; c[i * 3 + 2] = w.b;
    }
    p.needsUpdate = true; g.attributes.color.needsUpdate = true; g.computeVertexNormals();
  };
  return o;
})();
/* abu dan semak yang menutup candi selama berabad-abad */
const SELUBUNG = [[0, 32], [6, 31.4], [10.5, 29.4], [16, 27.8], [22.5, 26.2], [31.5, 25.2], [37, 22.4], [42.5, 18.8], [48, 15], [54, 11], [62, 6.2], [71, 1.8], [80, -.6], [90, -1]];
const tinggiSelubung = (x, z) => lin(SELUBUNG, jejari(x, z) * .8 + Math.hypot(x, z) * .22) + gumpal(x * 1.4, z * 1.4) * 1.7;
const selubung = (() => {
  const g = new T.PlaneGeometry(172, 172, 84, 84); g.rotateX(-PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), w = new T.Color(), a = new T.Color('#6d6a4a'), b = new T.Color('#4d6a30');
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, tinggiSelubung(x, z)); w.copy(a).lerp(b, C(.5 + gumpal(x * 2.2, z * 2.2) * .8)); c.set([w.r, w.g, w.b], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, M.tanah); o.castShadow = o.receiveShadow = true; o.visible = false; situs.add(o); return o;
})();

/* ---------- dataran Kedu ---------- */
const luar = (x, z) => { const d = Math.hypot(x, z); return -15 * sm((d - 118) / 120) + (d > 118 ? gumpal(x * .22, z * .22) * 5 * sm((d - 118) / 160) : 0); };
{
  const P = [], K = [], I = [], sg = 96, rg = [0, 58, 70, 84, 100, 118, 136, 156, 178, 204, 236, 280, 340, 420, 540, 720, 980, 1400, 2100], w = new T.Color(), h = ['#5c7638', '#4f6c33', '#66793c', '#48652f'].map(q => new T.Color(q)), sawah = ['#738a42', '#8c9150', '#58773a', '#4a6a34'].map(q => new T.Color(q));
  rg.forEach((r, i) => { for (let j = 0; j < sg; j++) { const t = j / sg * PI * 2, x = Math.sin(t) * r, z = Math.cos(t) * r; P.push(x, luar(x, z) - .02, z); w.copy(r < 125 ? h[0] : (r > 230 ? sawah : h)[Math.floor(rnd() * 4)]).multiplyScalar(.82 + rnd() * .2); if (Math.abs(z) < 5 && x > 58 && x < 140) w.set('#b3a58c'); K.push(w.r, w.g, w.b);
    if (i) { const a = (i - 1) * sg + j, b = (i - 1) * sg + (j + 1) % sg, c = i * sg + j, d = i * sg + (j + 1) % sg; I.push(a, c, b, b, c, d); } } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(K, 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new T.Mesh(g, M.tanah); o.receiveShadow = true; situs.add(o);
  const jalan = balok(56, .06, 7, 92, -.01, 0, '#a89c86'), halaman = datar(garis(70), garis(60), .03, '#a39a88'); const s = new T.Mesh(satukan([jalan, halaman]), M.tanah); s.receiveShadow = true; situs.add(s); s.userData.kini = true;
}
const hutan = [];
{
  const gumpalan = new T.IcosahedronGeometry(1, 1), pa = gumpalan.attributes.position; for (let i = 0; i < pa.count; i++) { const k = 1 + .2 * Math.sin(pa.getX(i) * 5 + 1) * Math.cos(pa.getY(i) * 6) + .1 * Math.sin(pa.getZ(i) * 9); pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k); } gumpalan.computeVertexNormals();
  const daun = (x, y, z, k, v) => {                      // normal dibulatkan dan bagian bawah digelapkan, supaya tajuk tampak lembut
    const g = gumpalan.clone(), p = g.attributes.position, n = g.attributes.normal; warnai(g, v); const w = g.attributes.color, a = new T.Vector3(), b = new T.Vector3();
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).normalize(); b.fromBufferAttribute(n, i).multiplyScalar(.42).add(a).normalize(); n.setXYZ(i, b.x, b.y, b.z); const q = .5 + .34 * (a.y + 1) + .16 * Math.sin(a.x * 9 + a.z * 7); w.setXYZ(i, w.getX(i) * q, w.getY(i) * q, w.getZ(i) * q); }
    g.scale(k, k * .82, k); g.translate(x, y, z); return g;
  };
  const rindang = satukan([warnai(new T.CylinderGeometry(.16, .26, 2.6, 5).toNonIndexed().translate(0, 1.3, 0), '#6b5a49'), daun(0, 4, 0, 1.75, '#5d8a3b'), daun(1.35, 3.3, .5, 1.2, '#6c9a43'), daun(-1.1, 3.4, -.7, 1.3, '#507d35'), daun(-.2, 3.2, 1.3, 1.1, '#64913f')]);
  const pl = []; for (let i = 0; i < 9; i++) { const t = i / 9 * 6.28, g = new T.BufferGeometry(), s = Math.sin(t), c = Math.cos(t), q = [[0, 0, 0], [s * 1 + c * .28, .35, c * 1 - s * .28], [s * 1 - c * .28, .35, c * 1 + s * .28], [s * 2.3, -.75, c * 2.3]]; g.setAttribute('position', new T.Float32BufferAttribute([...q[0], ...q[1], ...q[2], ...q[1], ...q[3], ...q[2], ...q[0], ...q[2], ...q[1], ...q[1], ...q[2], ...q[3]], 3)); g.computeVertexNormals(); g.translate(0, 7, 0); pl.push(warnai(g, i % 2 ? '#5f8a3a' : '#4e7832')); }
  const kelapa = satukan([warnai(new T.CylinderGeometry(.11, .2, 7, 5).toNonIndexed().translate(0, 3.5, 0), '#7d6b58'), ...pl]);
  const jauh = satukan([warnai(new T.CylinderGeometry(.2, .28, 2.6, 4, 1, true).toNonIndexed().translate(0, 1.3, 0), '#6b5a49'), daun(0, 3.7, 0, 2, '#5d8a3b')]);
  const a = [], b = [], z2 = [];
  for (let i = 0; i < 820; i++) { const t = rnd() * 6.283, d = 124 + (rnd() ** 1.5) * 520, x = Math.sin(t) * d, z = Math.cos(t) * d; if (Math.abs(z) < 15 && x > 0 && x < 260) continue; const s = 1.15 + rnd() * 1.05; (rnd() < .3 ? b : d > 250 ? z2 : a).push({ x, y: luar(x, z) - .3, z, ry: rnd() * 6, s: rnd() < .3 ? s * .9 : s, t: -1, c: new T.Color().setHSL(.25 + rnd() * .05, .1, .72 + rnd() * .28) }); }
  new Kawanan(rindang, M.daun, a, situs, { bayang: false }); new Kawanan(jauh, M.daun, z2, situs, { bayang: false }); new Kawanan(kelapa, M.daun, b, situs, { bayang: false });
  const bk = []; for (let i = 0; i < 120; i++) { const t = rnd() * 6.283, d = Math.sqrt(rnd()) * 112, x = Math.sin(t) * d, z = Math.cos(t) * d; bk.push({ x, y: Math.max(0, 13.2 * Math.exp(-((d / 34) ** 2.2))) - .3, z, ry: rnd() * 6, s: .8 + rnd() * 1.1, t: -1, x2: .06 + (1 - d / 112) * .3 + rnd() * .2, c: '#ffffff' }); }
  new Kawanan(rindang, M.daun, bk, situs);
  const sk = []; for (let i = 0; i < 620; i++) { const t = rnd() * 6.283, d = Math.sqrt(rnd()) * 84, x = Math.sin(t) * d, z = Math.cos(t) * d; sk.push({ x, y: tinggiSelubung(x, z) - .5, z, ry: rnd() * 6, s: .35 + rnd() ** 2 * 1.5, t: 6.34 + rnd() * .16, x2: 6.68 + rnd() * .1, c: new T.Color().setHSL(.25, .1, .7 + rnd() * .3) }); }
  new Kawanan(rindang, M.daun, sk, situs, { dari: [0, -1, 0], dur: .08 });
}

/* ---------- gunung, sesuai arah, jarak, dan tinggi sebenarnya ---------- */
/* arah derajat dari utara, jarak km, tinggi m di atas laut */
const GUNUNG = [['Merapi', 74.3, 27.7, 2910, 9.5], ['Merbabu', 56.8, 31, 3145, 9], ['Sumbing', 329.3, 28.9, 3371, 8], ['Sindoro', 325.7, 41.4, 3136, 7.5]];
const MATA = 24;
const lapisGunung = [];
{
  const buat = (R, f, kuat) => {
    const P = [], S = [], I = [], n = 1440; for (let i = 0; i <= n; i++) { const a = i / n * 360, h = f(a), l = f(a + .4) - f(a - .4), x = Math.sin(a * RAD) * R, z = -Math.cos(a * RAD) * R; P.push(x, MATA + Math.tan(h * RAD) * R, z, x, -140, z); S.push(a, h, l, a, 0, l); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('lereng', new T.Float32BufferAttribute(S, 3)); g.setIndex(I);
    const o = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { kabut: { value: new T.Color() }, batu: { value: new T.Color() }, sisi: { value: 0 }, kuat: { value: kuat } },
      vertexShader: 'attribute vec3 lereng; varying vec3 vL; varying float vE; void main(){ vL = lereng; vE = atan(position.y - 24., length(position.xz)) * 57.2958; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 kabut, batu; uniform float sisi, kuat; varying vec3 vL; varying float vE;
        float n(float x){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(fract(sin(i*12.9898)*43758.5), fract(sin((i+1.)*12.9898)*43758.5), f); }
        void main(){ float t = clamp(vE / max(vL.y, .01), 0., 1.), d = max(vL.y - vE, 0.);
          float alur = n(vL.x * 2.6 + d * vL.z * 3.) * .6 + n(vL.x * 7. - d * 2.3) * .4;
          vec3 c = batu * (1. + sisi * clamp(vL.z, -.5, .5) * .75 + (alur - .5) * .42 * smoothstep(0., .5, abs(vL.z) + t * .3));
          gl_FragColor = vec4(mix(kabut, c, kuat * smoothstep(.0, 1., vE / 2.6 + .04)), 1.);
          #include <colorspace_fragment>
        }` })); o.frustumCulled = false; o.userData.kuat = kuat; scene.add(o); lapisGunung.push(o);
  };
  const kerucut = ([, b, d, h, l]) => a => { const s = ((a - b + 540) % 360) - 180; if (Math.abs(s) > 60) return 0; const x = Math.abs(Math.tan(s * RAD) * d), k = Math.exp(-x / (l * .42)) * .92 + .08 * Math.exp(-((x / l) ** 2)); return Math.atan((h - 289) * k / (d * 1000)) / RAD + Math.sin(a * 9.1) * .02 * k; };
  const f = GUNUNG.map(kerucut), bukitan = (a, s) => Math.abs(Math.sin(a * .21 + s) * .5 + Math.sin(a * .53 + s * 2) * .3 + Math.sin(a * 1.31 + s) * .14);
  buat(2700, a => Math.max(f[3](a), .05), .5); buat(2600, a => Math.max(f[1](a), f[2](a), .05), .62); buat(2500, a => Math.max(f[0](a), .05), .74);
  buat(2300, a => { const s = Math.exp(-(((((a - 205 + 540) % 360) - 180) / 62) ** 2)); return .15 + bukitan(a, 3) * .55 + s * (3.6 + bukitan(a * 1.7, 5) * 3); }, .85);
}

/* ---------- cahaya ---------- */
const surya = new T.DirectionalLight('#fff', 3); surya.castShadow = true; Object.assign(surya.shadow.camera, { left: -84, right: 84, top: 84, bottom: -84, near: 10, far: 420 }); surya.shadow.bias = -.0004; surya.shadow.normalBias = .12;
const langitL = new T.HemisphereLight('#cfe0ee', '#7d7a5c', 1); scene.add(surya, surya.target, langitL); surya.target.position.set(0, 8, 0);
const kabut = new T.FogExp2('#fff', .001); scene.fog = kabut;
const cakram = (() => { const [c, g] = kanvas(256, 256), a = g.createRadialGradient(128, 128, 0, 128, 128, 128); a.addColorStop(0, 'rgba(255,255,250,1)'); a.addColorStop(.1, 'rgba(255,250,232,1)'); a.addColorStop(.14, 'rgba(255,226,176,.62)'); a.addColorStop(.4, 'rgba(255,200,140,.16)'); a.addColorStop(1, 'rgba(255,190,130,0)'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); const s = new T.Sprite(new T.SpriteMaterial({ map: jadiTex(c, true), fog: false, transparent: true, depthWrite: false })); s.scale.setScalar(620); s.renderOrder = -2; scene.add(s); return s; })();
const halimun = []; { const [c, g] = kanvas(256, 128); for (let i = 0; i < 26; i++) { const x = 40 + rnd() * 176, y = 52 + rnd() * 30, s = 18 + rnd() * 30, a = g.createRadialGradient(x, y, 0, x, y, s); a.addColorStop(0, 'rgba(255,255,255,.2)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 256, 128); }
  const t = jadiTex(c, true); for (let i = 0; i < 11; i++) { const m = new T.Sprite(new T.SpriteMaterial({ map: t, fog: false, transparent: true, depthWrite: false })), a = i / 11 * 6.283 + rnd() * .4, d = 200 + rnd() * 190; m.position.set(Math.sin(a) * d, -9 + rnd() * 9, Math.cos(a) * d); m.scale.set(230 + rnd() * 130, 34 + rnd() * 20, 1); scene.add(m); halimun.push(m); } }

/* Matahari dilihat dari Borobudur (7,608 LS, 110,204 BT, WIB). */
const LAT = -7.608 * RAD;
function matahari(hari, jam) {
  const b = 2 * PI * (hari - 81) / 364, eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b), siang = 12 - ((110.204 - 105) * 4 + eot) / 60;
  const dk = 23.45 * RAD * Math.sin(2 * PI * (284 + hari) / 365), H = (jam - siang) * 15 * RAD;
  const e = -Math.cos(dk) * Math.sin(H), n = Math.cos(LAT) * Math.sin(dk) - Math.sin(LAT) * Math.cos(dk) * Math.cos(H), u = Math.sin(LAT) * Math.sin(dk) + Math.cos(LAT) * Math.cos(dk) * Math.cos(H);
  return { dir: new T.Vector3(e, u, -n), tinggi: Math.asin(u) / RAD, az: (Math.atan2(e, n) / RAD + 360) % 360 };
}
function terbit(hari) { let a = 4.5, b = 7; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; matahari(hari, m).tinggi < -.83 ? a = m : b = m; } return { jam: a, az: matahari(hari, a).az }; }
const LANGIT = [[-14, '#1b2740', '#3c4664'], [-5, '#37466f', '#8a6480'], [-.6, '#51628f', '#a85f72'], [.6, '#8ea3c6', '#f1b3a0'], [5, '#93b4d4', '#fbd0b0'], [14, '#7fb3d8', '#f3e0cf'], [32, '#5fa3d3', '#dbeaf0'], [90, '#4f98cd', '#d3e8f1']].map(([e, a, b]) => [e, new T.Color(a), new T.Color(b)]);
const c1 = new T.Color(), c2 = new T.Color(), c3 = new T.Color();
function langitPada(e) { let i = 1; while (i < LANGIT.length - 1 && e > LANGIT[i][0]) i++; const a = LANGIT[i - 1], b = LANGIT[i], k = C((e - a[0]) / (b[0] - a[0])); c1.copy(a[1]).lerp(b[1], k); c2.copy(a[2]).lerp(b[2], k); return ['#' + c1.getHexString(), '#' + c2.getHexString()]; }

/* ---------- jalur berjalan: gerbang timur, lorong pertama, tangga selatan, teras bundar ---------- */
const jalur = (() => {
  const P = [[104, .1, 0], [70, .1, 0], [62.6, .1, 0], [57, F[0], 0], [56.6, F[0], 0], [54.2, F[1], 0], [49.9, F[1], 0]];
  const O = geser(garis(A[2]), 2.35), n = O.length / 4, a = O.slice(0, n * 2).filter(p => p[0] > .5 && p[1] > .5).reverse(); for (const p of a) P.push([p[0], F[1], p[1]]);
  P.push([0, F[1], 49.85]); for (let i = 2; i <= 5; i++) P.push([0, F[i - 1], A[i] + .8], [0, F[i], A[i] - 2.8]);
  P.push([0, F[5], RB[0] + 2.2], [0, FB[0], RB[0] + .3], [0, FB[0], RB[1] + 2.2], [0, FB[1], RB[1] + .3], [0, FB[1], 18.9]);
  for (let b = 185; b <= 440; b += 5) P.push([Math.sin(b * RAD) * 18.85, FB[1], -Math.cos(b * RAD) * 18.85]);
  const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]));
  const di = s => { s = C(s, 0, L.at(-1)); let i = 1; while (i < L.length - 1 && s > L[i]) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return P[i].map((v, j) => mix(P[i - 1][j], v, k)); };
  const halus = (s, r) => { const o = [0, 0, 0]; for (let i = -3; i <= 3; i++) di(s + i * r / 3).forEach((v, j) => { o[j] += v / 7; }); return o; };
  return { P, L, total: L.at(-1), halus, sudut: P.findIndex(p => p[0] === 0 && p[2] > 49) };
})();
/* Titik penting di jalur, dalam meter perjalanan. */
const TANDA = { gerbang: jalur.L[3], lorong: jalur.L[6] + 12, selatan: jalur.L[jalur.sudut], teras: jalur.L[jalur.sudut + 9], akhir: jalur.total };
function jalan(s, palingan = 0, tunduk = 0) {
  const p = jalur.halus(s, 1.5), q = jalur.halus(s + 6, 2.4); let a = Math.atan2(q[0] - p[0], q[2] - p[2]), e = Math.atan2(q[1] - p[1], Math.hypot(q[0] - p[0], q[2] - p[2])) * .62;
  if (s > jalur.total - 14) { const k = sm((s - jalur.total + 14) / 12), t = Math.atan2(Math.sin(74.3 * RAD), -Math.cos(74.3 * RAD)); let d = t - a; d = Math.atan2(Math.sin(d), Math.cos(d)); a += d * k; e *= 1 - k; }
  a += palingan; e += tunduk; const m = [p[0], p[1] + 1.68, p[2]];
  return { mata: m, lihat: [m[0] + Math.sin(a) * Math.cos(e) * 20, m[1] + Math.sin(e) * 20, m[2] + Math.cos(a) * Math.cos(e) * 20] };
}

/* ---------- gambar ---------- */
let R, cam, W = 1, H = 1, mutu = 1, bayang = false, nomor = 0, warnaLangit = null, mudraKini = '';
const kini = { p: -1, hari: -1, jam: -1, ex: -1 }, tarik = { kaki: 0, persegi: 0, bundar: 0 }, P3 = new T.Vector3();
let buka = 0;
const arahBayang = new T.Vector3(), arahKini = new T.Vector3();   // bayangan diperbarui bila matahari bergeser lebih dari setengah derajat
function init(canvas) {
  R = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.12; R.localClippingEnabled = true;
  surya.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) < 600 ? 1536 : 2048); cam = new T.PerspectiveCamera(30, 1, .3, 4200); ukuran();
}
function ukuran() { W = innerWidth; H = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 1.6 : 1.75) * mutu); R.setSize(W, H, false); cam.aspect = W / H; kotor = true; }
function aturCahaya(hari, jam) {
  const s = matahari(hari, jam), e = s.tinggi, siang = sm((e + 1.2) / 13); warnaLangit = langitPada(e);
  if (e > -1.5) { surya.position.copy(s.dir).multiplyScalar(210); surya.position.y = Math.max(surya.position.y, 5); surya.color.set('#ff9a63').lerp(c3.set('#fff2de'), sm(e / 24)); surya.intensity = 3.9 * siang + .12; }
  else { surya.position.set(-90, 150, 70); surya.color.set('#9db8e6'); surya.intensity = .55 * sm((-e - 1.5) / 6); }
  langitL.color.set(warnaLangit[0]).lerp(c3.set('#fff4ea'), .5); langitL.groundColor.set('#7a7558'); langitL.intensity = mix(.8, 1.95, siang);
  kabut.color.set(warnaLangit[1]); kabut.density = mix(.00175, .0007, sm((e - 1) / 26));
  for (const o of lapisGunung) { const u = o.material.uniforms; u.kabut.value.set(warnaLangit[1]); u.batu.value.set('#2c3757').lerp(c3.set('#4f6f97'), sm((e + 4) / 22)); u.sisi.value = (s.az < 180 ? -1 : 1) * siang; }
  cakram.position.copy(s.dir).multiplyScalar(3000); cakram.position.y += MATA; cakram.visible = e > -3; cakram.material.color.set('#ffc793').lerp(c3.set('#ffffff'), sm(e / 20)); cakram.material.opacity = mix(1, .55, sm(e / 40));
  for (const m of halimun) { m.material.opacity = .82 * (1 - sm((e - 4) / 30)) * (.35 + .65 * sm((e + 8) / 9)); m.material.color.set(warnaLangit[1]).lerp(c3.set('#ffffff'), .35); m.visible = m.material.opacity > .02; }
}
function aturCerita(p) {
  for (const k of kawanan) k.langkah(p);
  bukit.userData.atur(C(p / .95));
  const naik = p < 1 ? -1 : p < 2 ? 5.42 * C((p - 1.02) / .42) : p < 3 ? 5.42 + 16.2 * C((p - 2.02) / .92) : 99, bongkar = sm((p - 7.1) / .3) - sm((p - 7.55) / .32);
  potong.persegi.constant = p > 7 && bongkar > 0 ? mix(22, 5.42, bongkar) : naik; potong.kaki.constant = p >= 1.96 ? 99 : 4.1 * sm((p - 1.6) / .34) - .02;
  potong.bundar.constant = p < 4 ? -1 : p < 5 ? mix(19.2, 24.45, C((p - 4.04) / .36)) : p < 6 ? mix(24.45, 35.6, C((p - 5.05) / .62)) : 99;
  const k = sm((p - 6.04) / .34) * (1 - sm((p - 6.74) / .2)); selubung.visible = k > .001; selubung.scale.y = Math.max(.001, k); selubung.position.y = -1.6 * (1 - k);
}
function gambar(s, dt) {
  let sh = kotor, gerak = false;
  if (s.p !== kini.p || kotor) { kini.p = s.p; aturCerita(s.p); sh = true; }
  if (s.hari !== kini.hari || s.jam !== kini.jam || kotor) { kini.hari = s.hari; kini.jam = s.jam; aturCahaya(s.hari, s.jam); if (!dt || arahBayang.dot(arahKini.copy(surya.position).normalize()) < .99994) { sh = true; } }
  for (const k in G3) {
    const t = s.pilih === k ? sm(s.ex * 2 - 1) : 0; if (Math.abs(tarik[k] - t) > .003) { tarik[k] = mix(tarik[k], t, 1 - Math.exp(-(dt || .016) * 8)); gerak = true; }
    const y = { kaki: 0, persegi: 22, bundar: 47 }[k] * s.ex + tarik[k] * 3; if (Math.abs(G3[k].position.y - y) > 1e-4) { G3[k].position.y = y; sh = true; }
  }
  if (s.ex > .001) for (const k in potong) potong[k].constant = 999; else if (kini.ex > .001) aturCerita(s.p);
  kini.ex = s.ex;
  const b = s.mudra ? 1 : 0; if (Math.abs(buka - b) > .004) { buka = dt ? mix(buka, b, 1 - Math.exp(-dt * 5)) : b; if (Math.abs(buka - b) <= .004) buka = b; gerak = sh = true; }
  if (b && mudraKini !== s.mudra) { mudraKini = s.mudra; arcaPamer.geometry = Arca.halus(s.mudra); sh = true; }
  if (sh || gerak) aturPamer(s.p);
  cam.fov = s.fov; cam.position.set(...s.mata); cam.lookAt(...s.lihat); cam.setViewOffset(W, H, -(s.sx || 0) * W, -(s.sy || 0) * H, W, H);
  for (const [k, sisi] of arcaSisi) { const x = s.mata[0], z = s.mata[2], t = 26; k.m.visible = k.ada && (sisi < 0 || [z, x, -z, -x][sisi] > t || (s.p > 7 && s.p < 8)); }
  bayang = bayang || sh; if (bayang && (!dt || ++nomor % 2 === 0)) { R.shadowMap.needsUpdate = true; bayang = false; arahBayang.copy(surya.position).normalize(); }
  R.render(scene, cam); kotor = false; return gerak || bayang;
}
/* Mengangkat satu sangkar stupa supaya arcanya terlihat, dan menukar arca kasar dengan yang halus. */
function aturPamer(p) {
  if (p < 5) { arcaPamer.visible = false; return; }
  const q = sangkar[0], i = q.it[pamer.i]; D.position.set(i.x, i.y + buka * 9, i.z); D.rotation.set(0, i.ry, 0); D.scale.setScalar(Math.max(0, 1 - sm(buka * 1.6 - .6))); D.updateMatrix(); q.m.setMatrixAt(pamer.i, D.matrix); q.m.instanceMatrix.needsUpdate = true;
  const h = buka > .03, a = arcaStupa[0]; arcaPamer.visible = h && !!mudraKini; const j = a.it[pamer.i]; D.position.set(j.x, j.y, j.z); D.rotation.set(0, j.ry, 0); D.scale.setScalar(arcaPamer.visible ? 0 : 1.2); D.updateMatrix(); a.m.setMatrixAt(pamer.i, D.matrix); a.m.instanceMatrix.needsUpdate = true;
}
const JANGKAR = { bundar: [18, 23, 18], persegi: [40, 10.5, 24], kaki: [59, 2, 30], bukit: [30, 14, 30] };
function letak(k) { P3.set(...JANGKAR[k]); if (G3[k]) P3.y += G3[k].position.y; P3.project(cam); return [(P3.x + 1) / 2 * W, (1 - P3.y) / 2 * H, P3.z < 1]; }

window.Candi = {
  saatSiap: null,
  init, ukuran, gambar, letak, jalan, matahari, terbit, langitPada, TANDA, GUNUNG, pamer,
  langit: () => warnaLangit, mutu(k) { if (k !== mutu) { const d = kotor; mutu = k; ukuran(); kotor = d; } },
  siapkan: m => Arca.halus(m), rinci: () => { const o = []; scene.traverse(q => { if (q.isMesh && q.visible) { const g = q.geometry, n = (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0) / 3 * (q.isInstancedMesh ? q.count : 1); o.push([Math.round(n / 1000), q.isInstancedMesh ? q.count + 'x' + Math.round(n / q.count) : 'tunggal', q.castShadow ? 'B' : '']); } }); return o.sort((a, b) => b[0] - a[0]).slice(0, 14); }, info: () => ({ ...R.info.render }),
  hitung: { relung: RELUNG.map((_, r) => relung.filter(q => q.r === r).length), sisi: [0, 1, 2, 3].map(s => relung.filter(q => q.r < 4 && q.s === s).length), stupa: CINCIN.map((_, c) => stupa.filter(q => q.c === c).length), puncak: PUNCAK, denah: A[0] * 2, induk: 9.9 }
};
})();
