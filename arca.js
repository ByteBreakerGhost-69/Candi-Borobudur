/* arca.js: memahat arca, singa, dan kepala kala dari rumus jarak (SDF).
   Tiap bentuk adalah gabungan halus elips dan kapsul, lalu diubah jadi jaring segitiga. */
(function () {
'use strict';
const T = window.THREE;
if (!T) { window.Arca = null; return; }
const q = Math.sqrt;
const gabung = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function kapsul(x, y, z, a, b, r) {
  const px = x - a[0], py = y - a[1], pz = z - a[2], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  let t = (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz + 1e-9); t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t;
  return q(ex * ex + ey * ey + ez * ez) - r;
}
function elips(x, y, z, cx, cy, cz, rx, ry, rz) {
  x -= cx; y -= cy; z -= cz;
  const a = x / rx, b = y / ry, c = z / rz, k0 = q(a * a + b * b + c * c), d = a / rx, e = b / ry, f = c / rz;
  return k0 * (k0 - 1) / (q(d * d + e * e + f * f) + 1e-9);
}
const norm = v => { const l = Math.hypot(...v); return v.map(c => c / l); };
const silang = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/* Sikap tangan. Tangan kanan arca ada di sisi -x karena arca menghadap +z.
   siku, pergelangan, arah jari, arah punggung atau telapak. */
const PANGKU = [[.34, .37, .03], [.15, .205, .24], [-1, 0, .12], [0, 1, 0]];
const MUDRA = {
  bhumisparsa: { ka: [[-.35, .39, .07], [-.385, .27, .3], [0, -.86, .5], [0, .5, .86]], ki: PANGKU },
  wara: { ka: [[-.35, .38, .06], [-.37, .205, .25], [-.05, -.2, 1], [0, 1, .2]], ki: PANGKU },
  dhyana: { ka: [[-.34, .37, .03], [-.15, .245, .25], [1, 0, .1], [0, 1, 0]], ki: PANGKU },
  abhaya: { ka: [[-.35, .36, .09], [-.35, .35, .31], [0, 1, .08], [0, -.08, 1]], ki: PANGKU },
  witarka: { ka: [[-.34, .38, .09], [-.3, .45, .28], [0, 1, .08], [0, -.08, 1]], ki: PANGKU, cincin: true },
  dharmacakra: { ka: [[-.33, .4, .08], [-.13, .5, .2], [.72, .62, .1], [0, -.1, 1]], ki: [[.33, .4, .08], [.14, .45, .215], [-.86, .3, .1], [0, .15, 1]], cincin: true }
};
for (const m of Object.values(MUDRA)) for (const s of ['ka', 'ki']) {
  const [, , d, n] = m[s], D = norm(d), W = norm(silang(n, D)), N = silang(D, W);
  m[s + 'F'] = [D, W, N];
}
function tangan(x, y, z, l, F, halus) {
  const p = l[1], [D, W, N] = F, px = x - p[0], py = y - p[1], pz = z - p[2];
  const a = px * D[0] + py * D[1] + pz * D[2], b = px * W[0] + py * W[1] + pz * W[2], c = px * N[0] + py * N[1] + pz * N[2];
  let d = elips(a, b, c, .085, 0, 0, .1, .05, .024);
  if (halus && a > .07) d += .0045 * (1 - Math.min(1, Math.abs(((b / .024 + 40.5) % 1) - .5) * 5));
  return gabung(d, kapsul(a, b, c, [.02, .03, .01], [.085, .062, .02], .012), .015);
}
function buddha(mudra, halus) {
  const m = MUDRA[mudra];
  return (x, y, z) => {
    const X = Math.abs(x);
    let d = kapsul(X, y, z, [.12, .11, .02], [.4, .095, .17], .09);                   // paha
    d = gabung(d, kapsul(x, y, z, [-.36, .085, .24], [.12, .1, .33], .07), .05);       // betis bersila
    d = gabung(d, kapsul(x, y, z, [.36, .075, .22], [-.14, .065, .3], .066), .04);
    d = gabung(d, elips(x, y, z, 0, .16, .02, .27, .13, .19), .08);
    d = gabung(d, elips(x, y, z, 0, .4, 0, .185, .26, .122), .07);                    // badan
    d = gabung(d, elips(X, y, z, .08, .545, .035, .15, .105, .11), .06);               // dada
    d = gabung(d, kapsul(X, y, z, [0, .625, -.01], [.225, .625, -.01], .072), .06);
    d = gabung(d, kapsul(x, y, z, [0, .66, -.005], [0, .79, .005], .056), .045);
    for (const s of ['ka', 'ki']) {
      const l = m[s], bahu = s === 'ka' ? [-.262, .615, -.005] : [.262, .615, -.005];
      d = gabung(d, kapsul(x, y, z, bahu, l[0], .057), .035);
      d = gabung(d, kapsul(x, y, z, l[0], l[1], .042), .03);
      d = gabung(d, tangan(x, y, z, l, m[s + 'F'], halus), .018);
    }
    if (halus) {                                                                        // tepi jubah
      const t = (y - .43) - (x + .2) * .56, r = Math.exp(-((t / .013) ** 2));
      if (z > .02 && y > .3 && y < .7 && x > -.22 && x < .24) d -= .0065 * r;
      d -= .0035 * Math.exp(-(((y - .305 + X * .12) / .012) ** 2)) * (z > .03 && X < .2 ? 1 : 0);
    }
    let h = elips(x, y, z, 0, .895, .012, .094, .128, .104);                           // kepala
    h = gabung(h, elips(x, y, z, 0, .838, .035, .062, .06, .07), .04);
    if (halus) {
      h = gabung(h, elips(x, y, z, 0, .885, .108, .012, .036, .02), .014);
      h = gabung(h, elips(X, y, z, .036, .9, .093, .026, .011, .016), .008);
      h = gabung(h, elips(X, y, z, .038, .925, .092, .032, .006, .012), .008);
      h = gabung(h, elips(x, y, z, 0, .836, .098, .028, .0075, .014), .008);
      h = gabung(h, elips(x, y, z, 0, .818, .092, .022, .007, .013), .008);
    }
    let r = elips(x, y, z, 0, .925, -.012, .106, .118, .112);                          // rambut ikal
    const batas = .945 - Math.max(0, .06 - z) * 1.25;
    r = Math.max(r, batas - y);
    if (halus) { const th = Math.atan2(x, z + .012); r -= .0042 * Math.cos(th * 26) * Math.cos((y - .93) * 190); }
    h = gabung(h, r, .008);
    h = gabung(h, elips(x, y, z, 0, 1.035, -.02, .05, .045, .05), .018);
    h = gabung(h, elips(X, y, z, .102, .868, -.002, .015, .062, .026), .012);
    return gabung(d, h, .03);
  };
}
function singa(x, y, z) {
  const X = Math.abs(x);
  let d = kapsul(x, y, z, [0, .3, -.2], [0, .78, .1], .2);
  d = gabung(d, elips(X, y, z, .2, .2, -.18, .15, .22, .26), .08);
  d = gabung(d, kapsul(X, y, z, [.15, .7, .16], [.16, .06, .27], .075), .05);
  d = gabung(d, elips(X, y, z, .16, .05, .34, .09, .06, .13), .04);
  let h = elips(x, y, z, 0, 1.0, .14, .25, .26, .22);
  h -= .018 * Math.cos(Math.atan2(x, y - 1) * 14) * (z < .2 ? 1 : 0);
  h = gabung(h, elips(x, y, z, 0, .93, .34, .13, .11, .12), .05);
  h = gabung(h, elips(X, y, z, .085, 1.06, .31, .045, .045, .04), .02);
  h = Math.max(h, -elips(x, y, z, 0, .87, .45, .1, .035, .1));
  return gabung(d, h, .07);
}
function kala(x, y, z) {
  const X = Math.abs(x);
  let d = elips(x, y, z, 0, .42, 0, .62, .42, .26);
  d = gabung(d, elips(X, y, z, .24, .52, .2, .14, .13, .12), .05);
  d = gabung(d, elips(X, y, z, .25, .7, .16, .22, .06, .12), .05);
  d = gabung(d, elips(x, y, z, 0, .38, .24, .13, .13, .14), .05);
  d = gabung(d, elips(X, y, z, .42, .28, .12, .16, .14, .16), .05);
  d = gabung(d, elips(x, y, z, 0, .92, .02, .16, .28, .12), .08);
  d = Math.max(d, -elips(x, y, z, 0, .14, .28, .4, .1, .16));
  for (const a of [.07, .2, .32]) d = gabung(d, elips(X, y, z, a, .16, .2, .035, .075, .04), .01);
  return d;
}
function makara(x, y, z) {                                  // pancuran di sudut, menghadap +z
  const X = Math.abs(x);
  let d = kapsul(x, y, z, [0, .3, -.4], [0, .32, .3], .24);
  d = gabung(d, kapsul(x, y, z, [0, .42, .35], [0, .75, .62], .1), .1);
  d = gabung(d, elips(X, y, z, .15, .46, .3, .07, .07, .07), .03);
  d = gabung(d, kapsul(x, y, z, [0, .12, .3], [0, .06, .55], .09), .06);
  return Math.max(d, -elips(x, y, z, 0, .27, .6, .13, .1, .3));
}

/* Mengubah rumus jarak menjadi jaring (surface nets), dengan bayangan celah di warna titik. */
function jaring(f, min, max, sel, ao = .07) {
  const n = [0, 1, 2].map(i => Math.ceil((max[i] - min[i]) / sel) + 1), [nx, ny, nz] = n, sy = nx, sz = nx * ny;
  const v = new Float32Array(nx * ny * nz), id = new Int32Array(v.length).fill(-1);
  const B = 5, jauh = sel * B * 1.35;                       // lewati blok yang jauh dari permukaan
  for (let K = 0; K < nz; K += B) for (let J = 0; J < ny; J += B) for (let I0 = 0; I0 < nx; I0 += B) {
    const c = f(min[0] + (I0 + B / 2) * sel, min[1] + (J + B / 2) * sel, min[2] + (K + B / 2) * sel), lewat = Math.abs(c) > jauh;
    for (let k = K; k < Math.min(nz, K + B); k++) for (let j = J; j < Math.min(ny, J + B); j++) for (let i = I0; i < Math.min(nx, I0 + B); i++)
      v[i + j * sy + k * sz] = lewat ? c : f(min[0] + i * sel, min[1] + j * sel, min[2] + k * sel);
  }
  const P = [], I = [], tepi = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const g = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const o = i + j * sy + k * sz; let m = 0;
    for (let c = 0; c < 8; c++) { g[c] = v[o + (c & 1) + (c >> 1 & 1) * sy + (c >> 2) * sz]; if (g[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, c = 0;
    for (const [a, b] of tepi) if ((g[a] < 0) !== (g[b] < 0)) {
      const t = g[a] / (g[a] - g[b]);
      x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++;
    }
    id[o] = P.length / 3; P.push(min[0] + (i + x / c) * sel, min[1] + (j + y / c) * sel, min[2] + (k + z / c) * sel);
  }
  const kotak = (a, b, c, d, balik) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; balik ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = i + j * sy + k * sz, s = v[o] < 0;
    if (s !== v[o + 1] < 0) kotak(id[o - sy - sz], id[o - sz], id[o], id[o - sy], !s);
    if (s !== v[o + sy] < 0) kotak(id[o - 1 - sz], id[o - 1], id[o], id[o - sz], !s);
    if (s !== v[o + sz] < 0) kotak(id[o - 1 - sy], id[o - sy], id[o], id[o - 1], !s);
  }
  const N = new Float32Array(P.length), W = new Float32Array(P.length), h = sel * .5;
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    let a = f(x + h, y, z) - f(x - h, y, z), b = f(x, y + h, z) - f(x, y - h, z), c = f(x, y, z + h) - f(x, y, z - h);
    const l = q(a * a + b * b + c * c) || 1; a /= l; b /= l; c /= l; N[i] = a; N[i + 1] = b; N[i + 2] = c;
    const t = Math.max(0, Math.min(1, f(x + a * ao, y + b * ao, z + c * ao) / ao)); W[i] = W[i + 1] = W[i + 2] = .42 + .58 * t;
  }
  const G = new T.BufferGeometry();
  G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3));
  G.setAttribute('color', new T.BufferAttribute(W, 3)); const uv = new Float32Array(P.length / 3 * 2); for (let i = 0; i < P.length / 3; i++) { uv[i * 2] = P[i * 3] / 4.6 + .13; uv[i * 2 + 1] = P[i * 3 + 1] / 4.4 + .21; } G.setAttribute('uv', new T.BufferAttribute(uv, 2));
  G.setIndex(I); return G;
}
const simpan = {};
window.Arca = {
  dasar: { gabung, kapsul, elips, buddha },               // dipakai alat/pahat-relief.js
  mudra: Object.keys(MUDRA),
  halus: m => simpan[m] || (simpan[m] = jaring(buddha(m, true), [-.52, -.03, -.24], [.52, 1.11, .46], .0135, .05)),
  kasar: m => jaring(buddha(m, false), [-.6, -.1, -.3], [.6, 1.2, .56], .108, .1),
  singa: () => jaring(singa, [-.5, -.1, -.6], [.5, 1.4, .6], .11, .12),
  kala: () => jaring(kala, [-.8, -.1, -.4], [.8, 1.3, .5], .095, .12),
  makara: () => jaring(makara, [-.4, -.15, -.75], [.4, 1, .85], .115, .12)
};
})();
