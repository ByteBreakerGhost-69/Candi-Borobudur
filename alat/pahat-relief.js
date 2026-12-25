/* Memahat empat panel relief dari bentuk 3D, lalu menyimpannya ke ../relief.js.
   Jalankan: node alat/pahat-relief.js   (butuh ffmpeg)
   Temanya meniru relief Borobudur; susunan gambarnya buatan sendiri. */
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const P = 1024, H = 384, N = 4, W = P * N, LANTAI = 348;

if (isMainThread) {
  const h = new Float32Array(W * H); let sisa = N;
  for (let i = 0; i < N; i++) new Worker(__filename, { workerData: i }).on('message', a => { for (let y = 0; y < H; y++) h.set(a.subarray(y * P, y * P + P), y * W + i * P); if (!--sisa) selesai(h); });
} else parentPort.postMessage(pahat(workerData));

function selesai(h) {
  const at = (x, y) => h[Math.min(H - 1, Math.max(0, y)) * W + (x + W) % W], nor = Buffer.alloc(W * H * 3), ao = Buffer.alloc(W * H);
  const I = new Float64Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) { let r = 0; for (let x = 0; x < W; x++) { r += h[y * W + x]; I[(y + 1) * (W + 1) + x + 1] = I[y * (W + 1) + x + 1] + r; } }
  const rata = (x, y, r) => { const a = Math.max(0, x - r), b = Math.min(W, x + r + 1), c = Math.max(0, y - r), d = Math.min(H, y + r + 1); return (I[d * (W + 1) + b] - I[c * (W + 1) + b] - I[d * (W + 1) + a] + I[c * (W + 1) + a]) / ((b - a) * (d - c)); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, dx = (at(x - 1, y) - at(x + 1, y)) * .5, dy = (at(x, y + 1) - at(x, y - 1)) * .5, l = Math.sqrt(dx * dx + dy * dy + 1);
    nor[i * 3] = (dx / l * .5 + .5) * 255; nor[i * 3 + 1] = (dy / l * .5 + .5) * 255; nor[i * 3 + 2] = (1 / l * .5 + .5) * 255;
    let g = 1; for (const [r, k] of [[3, 3.2], [9, 1.5], [26, .8]]) g *= 1 - Math.min(.62, Math.max(0, (rata(x, y, r) - h[i]) / r * k)); ao[i] = Math.min(255, (g * .9 + .1 * Math.min(1, h[i] / 40)) * 255);
  }
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'relief-')), ubah = (n, b, f, q, px) => { fs.writeFileSync(path.join(t, n + '.raw'), b); execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', f, '-s', `${W}x${H}`, '-i', path.join(t, n + '.raw'), '-pix_fmt', px, '-q:v', q, path.join(t, n + '.jpg')]); return fs.readFileSync(path.join(t, n + '.jpg')); };
  const a = ubah('nor', nor, 'rgb24', '4', 'yuvj444p'), b = ubah('ao', ao, 'gray', '5', 'gray');
  fs.writeFileSync(path.join(__dirname, '..', 'relief.js'), `/* Dibuat oleh alat/pahat-relief.js: peta normal dan bayangan celah untuk panel relief. */\nwindow.RELIEF = {\n  nor: 'data:image/jpeg;base64,${a.toString('base64')}',\n  ao: 'data:image/jpeg;base64,${b.toString('base64')}'\n};\n`);
  if (process.argv[2]) { fs.writeFileSync(path.join(process.argv[2], 'nor.jpg'), a); fs.writeFileSync(path.join(process.argv[2], 'ao.jpg'), b); }
  fs.rmSync(t, { recursive: true }); console.log('nor', a.length, 'ao', b.length);
}

function pahat(panel) {
  class G { setAttribute() {} setIndex() {} } global.window = { THREE: { BufferGeometry: G } }; require('../arca.js');
  const { gabung, kapsul, elips, buddha } = window.Arca.dasar, h = new Float32Array(P * H); let benih = 31 + panel * 977; const acak = () => { benih = benih * 16807 % 2147483647; return benih / 2147483647; };
  /* sebuah bentuk 3D dilihat dari depan; kedalamannya dimampatkan seperti relief */
  const taruh = (f, cx, gy, s, o = {}) => { const { x0 = -.62, x1 = .62, y0 = -.05, y1 = 1.2, z = 0, k = .62, zmax = .62, balik = 1 } = o;
    for (let py = Math.max(0, Math.floor(gy - y1 * s)); py < Math.min(H, gy - y0 * s); py++) for (let px = Math.max(0, Math.floor(cx + x0 * s)); px < Math.min(P, cx + x1 * s); px++) {
      const X = (px + .5 - cx) / s * balik, Y = (gy - py - .5) / s; let Z = zmax, d = 0, n = 0; for (; n < 60; n++) { d = f(X, Y, Z); if (d < .0012) break; Z -= d * .8; if (Z < -.25) break; }
      if (d < .0012) { const v = z + (Z + .12) * s * k; if (v > h[py * P + px]) h[py * P + px] = v; } } };
  const isi = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, y0 | 0); y < Math.min(H, y1); y++) for (let x = Math.max(0, x0 | 0); x < Math.min(P, x1); x++) { const v = f(x, y); if (v > h[y * P + x]) h[y * P + x] = v; } };
  const kotak = (x0, y0, x1, y1, t, b = 5) => isi(x0, y0, x1, y1, (x, y) => t * Math.min(1, (Math.min(x - x0, x1 - x, y - y0, y1 - y) + .5) / b) ** .6);
  const bola = (cx, cy, rx, ry, t, dasar = 0) => isi(cx - rx, cy - ry, cx + rx + 1, cy + ry + 1, (x, y) => { const q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2; return q > 0 ? dasar + t * Math.sqrt(q) : 0; });
  const tali = (pts, r, t) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy; isi(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - r, Math.max(a[0], b[0]) + r + 1, Math.max(a[1], b[1]) + r + 1, (x, y) => { const u = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)), d = Math.hypot(x - a[0] - dx * u, y - a[1] - dy * u); return d < r ? t * Math.sqrt(1 - (d / r) ** 2) : 0; }); } };

  const mahkota = (d, x, y, z, cx, cy, s) => { d = gabung(d, kapsul(x, y, z, [cx, cy + .05 * s, -.01], [cx, cy + .26 * s, -.02], .045 * s), .03); for (const [a, r] of [[.075, .078], [.125, .062], [.175, .048]]) d = gabung(d, elips(x, y, z, cx, cy + a * s, 0, r * s, .014 * s, r * s), .008); return gabung(d, elips(Math.abs(x - cx), y, z, .088 * s, cy - .045 * s, .02, .022 * s, .04 * s, .025 * s), .008); };
  const bersila = m => { const f = buddha(m, true); return (x, y, z) => { let d = mahkota(f(x, y, z), x, y, z, 0, .97, 1); d = gabung(d, elips(x, y, z, 0, .6, .115, .1, .016, .03) + .003, .01); return gabung(d, kapsul(Math.abs(x), y, z, [.285, .54, .02], [.315, .5, .03], .062), .01); }; };
  const penyembah = bersila('dharmacakra'), raja = bersila('witarka'), budha = buddha('dhyana', true), ajar = buddha('witarka', true);
  const berdiri = (m, lengan) => (x, y, z) => { x *= m; const X = Math.abs(x);
    let d = kapsul(x, y, z, [-.065, .5, 0], [-.085, .27, .045], .062); d = gabung(d, kapsul(x, y, z, [-.085, .27, .045], [-.075, .05, 0], .043), .03); d = gabung(d, kapsul(x, y, z, [.075, .5, 0], [.07, .27, .01], .064), .03); d = gabung(d, kapsul(x, y, z, [.07, .27, .01], [.06, .05, 0], .043), .03);
    d = gabung(d, elips(x + .085, y, z, 0, .025, .05, .036, .026, .075), .02); d = gabung(d, elips(x - .07, y, z, 0, .025, .05, .036, .026, .075), .02);
    const lipat = .0045 * Math.cos(y * 118 + X * 34); d = gabung(d, elips(x, y, z, .012, .46, 0, .142, .125, .1) - lipat, .04); d = gabung(d, kapsul(x, y, z, [.02, .4, .075], [.03, .13, .06], .02) - lipat, .02);
    d = gabung(d, kapsul(x, y, z, [.012, .55, 0], [-.008, .7, 0], .076), .05); d = gabung(d, elips(X, y, z, .05, .715, .025, .075, .062, .07), .04); d = gabung(d, kapsul(x, y, z, [-.135, .762, 0], [.12, .772, 0], .043), .035);
    d = gabung(d, elips(x, y, z, .01, .535, .02, .118, .016, .098), .008); d = gabung(d, kapsul(x, y, z, [-.01, .78, 0], [-.018, .84, .01], .034), .02);
    let k = elips(x, y, z, -.022, .888, .022, .05, .064, .056); k = gabung(k, elips(x, y, z, -.022, .88, .075, .008, .018, .012), .008); k = gabung(k, elips(Math.abs(x + .022), y, z, .019, .893, .066, .014, .006, .009), .005); k = gabung(k, elips(x, y, z, -.022, .858, .07, .014, .005, .008), .005); d = Math.min(d, mahkota(k, x, y, z, -.022, .922, .56));
    const L = lengan; for (const [a, b, c] of L) { d = gabung(d, kapsul(x, y, z, a, b, .034), .025); d = gabung(d, kapsul(x, y, z, b, c, .027), .02); d = gabung(d, elips(x, y, z, c[0], c[1], c[2] + .01, .03, .036, .024), .015); d = gabung(d, elips(x, y, z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, .045, .012, .045), .006); }
    return d; };
  const ka = [-.158, .752, 0], ki = [.146, .762, 0];
  const LENGAN = { pinggang: [[ka, [-.255, .6, .02], [-.15, .52, .08]], [ki, [.23, .62, .03], [.24, .47, .08]]], angkat: [[ka, [-.25, .65, .05], [-.225, .84, .09]], [ki, [.235, .6, .03], [.14, .52, .09]]], sembah: [[ka, [-.2, .6, .06], [-.045, .69, .13]], [ki, [.19, .6, .06], [.0, .7, .135]]], bawa: [[ka, [-.215, .6, .06], [-.08, .63, .14]], [ki, [.2, .6, .06], [.04, .63, .145]]] };
  const orang = (x, s, m, l, o) => taruh(berdiri(m, LENGAN[l]), x, LANTAI, s, { x0: -.34, x1: .34, y1: 1.12, ...o });
  const duduk = (f, x, s, o = {}) => taruh(f, x, (o.y ?? LANTAI), s, { y1: 1.32, ...o });
  const gajah = (x, y, z) => { const Z = Math.abs(z); let d = elips(x, y, z, .05, .6, 0, .42, .29, .24); d = gabung(d, elips(x, y, z, -.4, .7, .05, .18, .2, .17), .08); d = gabung(d, elips(Math.abs(x + .42), y, z, .055, .86, .1, .075, .06, .08), .04);
    for (const [a, b] of [[[-.53, .62, .1], [-.61, .4, .13]], [[-.61, .4, .13], [-.6, .17, .14]], [[-.6, .17, .14], [-.5, .08, .15]]]) d = gabung(d, kapsul(x, y, z, a, b, a[1] > .5 ? .075 : a[1] > .3 ? .056 : .042) - .004 * Math.cos(y * 105), .05);
    for (const [e, g] of [[-.24, .13], [-.06, -.02], [.2, .13], [.37, -.02]]) { d = gabung(d, kapsul(x, y, z, [e, .42, g], [e, .06, g], .088), .06); d = gabung(d, elips(x, y, z, e, .03, g + .02, .1, .03, .1), .02); }
    d = gabung(d, kapsul(x, y, z, [-.52, .52, .17], [-.68, .47, .24], .02), .015); d = gabung(d, elips(x, y, z, -.25, .7, .23, .115, .175, .03) - .004 * Math.cos(y * 60 + x * 40), .02); d = gabung(d, kapsul(x, y, z, [.46, .68, .02], [.5, .34, .05], .018), .02);
    const p = Math.max(elips(x, y, z, .08, .66, 0, .4, .3, .275), Math.abs(x - .08) - .17, .5 - y); d = gabung(d, p - .006 * Math.cos(x * 90) * Math.cos(y * 90), .012); return Math.min(d, elips(x, y, z, -.44, .74, .2, .02, .014, .02)); };
  const pohon = (cx, s, buah) => { tali([[cx, LANTAI], [cx + 3, LANTAI - s * .3], [cx - 2, LANTAI - s * .56]], s * .036, 20); for (let r = 0; r < 6; r++) { const n = 6 - Math.abs(r - 1.6) | 0; for (let i = 0; i < n; i++) { const x = cx + (i - (n - 1) / 2) * s * .125 + (r % 2 ? 4 : -4), y = LANTAI - s * (.5 + r * .098), R = s * .074; for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283 + r; const lx = x + Math.cos(a) * R * .55, ly = y + Math.sin(a) * R * .5, c = Math.cos(a), t = Math.sin(a); isi(lx - R, ly - R, lx + R, ly + R, (px, py) => { const u = ((px - lx) * c + (py - ly) * t) / (R * .62), v = (-(px - lx) * t + (py - ly) * c) / (R * .3), k = 1 - u * u - v * v; return k > 0 ? 9 + 15 * Math.sqrt(k) - 5 * Math.exp(-((v / .16) ** 2)) : 0; }); } bola(x, y, R * .26, R * .26, 12, 17); if (buah && (i + r) % 3 === 0) bola(x, y + R * .8, R * .26, R * .34, 16, 12); } } };
  const payung = (x, y, r) => { tali([[x, y], [x, LANTAI - 60]], 3.6, 17); for (const [d, k] of [[0, 1], [9, .82], [-8, .5]]) bola(x, y - d + 2, r * k, 8, 17, 9); for (let i = -4; i <= 4; i++) bola(x + i * r * .22, y + 9, 3.6, 7, 9, 9); };
  const lotus = (cx, y, r) => { for (let i = -5; i <= 5; i++) bola(cx + i * r * .19, y, r * .125, 12, 15, 11); kotak(cx - r * 1.04, y - 18, cx + r * 1.04, y - 9, 25, 3); };

  isi(0, 0, P, H, (x, y) => 1.1 + .7 * Math.sin(x * .05 + panel) * Math.sin(y * .06) + acak() * .5);
  if (panel === 0) {                                     // raja di balairung
    kotak(300, 312, 724, LANTAI, 26); kotak(284, 330, 740, LANTAI + 2, 31); for (const x of [322, 676]) { kotak(x, 118, x + 26, 314, 24); kotak(x - 7, 116, x + 33, 132, 28, 3); kotak(x - 7, 298, x + 33, 314, 28, 3); for (let i = 0; i < 5; i++) bola(x + 13, 156 + i * 30, 9, 9, 7, 23); }
    isi(270, 18, 754, 120, (x, y) => { const b = (118 - y) / 100, w = 242 * (1 - b ** .8); if (Math.abs(x - 512) > w) return 0; return 21 + 8 * Math.abs(((y / 17) % 1) - .5) + 4 * Math.min(1, (w - Math.abs(x - 512)) / 6); }); for (let i = -3; i <= 3; i++) { bola(512 + i * 66, 114, 11, 15, 11, 22); }
    bola(512, 176, 52, 58, 10, 5); duduk(raja, 512, 178, { y: 312 }); for (const [x, s] of [[78, 158], [186, 168], [250, 128], [842, 168], [948, 158]]) duduk(penyembah, x, s, { balik: x < 512 ? 1 : -1 }); payung(792, 62, 40); pohon(130, 300, true); pohon(900, 290);
  } else if (panel === 1) {                              // kapal bercadik
    const ombak = (x, y) => { let v = 0; for (let k = 0; k < 5; k++) { const c = 300 + k * 13 + 5 * Math.sin(x * .034 + k * 1.7), d = Math.abs(y - c) / 6.4; if (d < 1) v = Math.max(v, 7 + k * 2.3 + 6 * Math.sqrt(1 - d * d)); } return v; }; isi(0, 286, P, LANTAI + 4, ombak);
    const lambung = x => { const u = (x - 520) / 360; return [214 - 66 * Math.max(0, Math.abs(u) - .45) ** 1.25 * 1.9, 284 - 74 * u ** 4]; };
    isi(160, 130, 884, 300, (x, y) => { const [a, b] = lambung(x), k = (y - a) / (b - a); return k > 0 && k < 1 ? 17 + 24 * Math.sqrt(Math.sin(Math.PI * Math.min(.98, k * .8 + .2))) + 2.4 * Math.sin(k * 25) : 0; });
    for (const [x, y] of [[172, 158], [868, 158]]) { bola(x, y, 21, 26, 26, 12); bola(x, y, 9, 11, 13, 32); } tali([[210, 304], [500, 312], [822, 304]], 9, 43); tali([[228, 322], [500, 330], [800, 322]], 8, 40); for (let x = 250; x < 800; x += 62) tali([[x, 226], [x - 13, 316]], 4.4, 45);
    for (let x = 236; x < 810; x += 22) { tali([[x, 214], [x, 191]], 2.8, 30); } tali([[222, 190], [820, 190]], 4.6, 34);
    for (const [mx, t, s] of [[392, 34, 1], [640, 22, .9]]) { tali([[mx - 17, 210], [mx, t]], 5, 26); tali([[mx + 17, 210], [mx, t]], 5, 26); const L = 104 * s; isi(mx - L * 1.4, t, mx + L * 1.6, 184, (x, y) => { const v = (y - t - 14 - (mx - x) * .16) / 128, u = (x - mx + 8 + v * 20) / L; if (v < 0 || v > 1 || Math.abs(u) > 1) return 0; return 14 + 17 * Math.sqrt((1 - u * u) * .8 + .2) * (.55 + .45 * Math.sin(v * Math.PI)) + 1.8 * Math.cos(u * 34); }); tali([[mx - L - 14, t + 32], [mx + L - 2, t - 3]], 5.4, 37); tali([[mx - L - 36, t + 158], [mx + L - 24, t + 126]], 5, 35); }
    for (const [x, s, l, m] of [[262, 118, 'angkat', 1], [516, 120, 'pinggang', -1], [566, 112, 'bawa', 1], [764, 122, 'angkat', -1]]) taruh(berdiri(m, LENGAN[l]), x, 224, s, { x0: -.34, x1: .34, y1: 1.12, z: 9 }); pohon(74, 268); orang(968, 226, -1, 'sembah');
  } else if (panel === 2) {                              // Buddha mengajar di bawah pohon
    pohon(512 - 92, 334); pohon(512 + 92, 334); pohon(512, 344, true); lotus(512, 336, 122); kotak(398, 306, 626, 322, 27, 4);
    isi(420, 40, 604, 250, (x, y) => { const d = Math.hypot((x - 512) / 82, (y - 152) / 92); return d < 1 ? 27 + 6 * Math.exp(-(((d - .92) / .07) ** 2)) : 0; }); duduk(ajar, 512, 214, { y: 306, z: 24 });
    for (const [x, s] of [[66, 168], [168, 180], [276, 164], [748, 164], [856, 180], [958, 168]]) duduk(penyembah, x, s, { balik: x < 512 ? 1 : -1, z: 4 }); for (const x of [118, 224, 800, 908]) { bola(x, 92, 58, 13, 13, 4); bola(x - 22, 100, 34, 9, 13, 5); taruh(penyembah, x, 104, 82, { y1: 1.32, z: 3, balik: x < 512 ? 1 : -1 }); }
  } else {                                               // arak-arakan
    pohon(60, 320); payung(238, 46, 62); payung(736, 26, 56); taruh(gajah, 716, LANTAI, 262, { x0: -.75, x1: .56, y1: 1.02, z: 2 }); kotak(690, 118, 786, 176, 40, 6); duduk(raja, 738, 112, { y: 140, z: 22 });
    for (const [x, s, m, l] of [[118, 262, 1, 'bawa'], [206, 272, -1, 'angkat'], [300, 280, 1, 'sembah'], [392, 268, -1, 'pinggang'], [466, 256, 1, 'angkat'], [926, 270, -1, 'bawa'], [990, 258, 1, 'pinggang']]) orang(x, s, m, l, { z: 5 });
  }
  /* bingkai: untaian mutiara, pelipit, dan pilar bermedali di batas panel */
  kotak(-9, 0, P + 9, 15, 34, 4); isi(0, 15, P, 24, (x, y) => 12 * Math.sqrt(Math.max(0, 1 - (((x % 16) - 8) / 7) ** 2 - ((y - 19) / 5) ** 2)) + 6); kotak(-9, LANTAI, P + 9, H, 33, 5); for (let x = 16; x < P; x += 32) { bola(x, 367, 12, 9, 12, 26); bola(x, 367, 4, 4, 9, 32); }
  for (const c of [0, P]) { kotak(c - 27, 14, c + 27, LANTAI + 2, 31, 5); for (let y = 42; y < 340; y += 50) isi(c - 21, y - 22, c + 22, y + 23, (x, Y) => { const d = Math.hypot(x - c, Y - y), a = Math.atan2(Y - y, x - c); return d < 20 ? 31 + 9 * Math.exp(-(((d - 17) / 2.4) ** 2)) + 7 * Math.sqrt(Math.max(0, 1 - ((d - 8) / 6) ** 2)) * (.5 + .5 * Math.cos(a * 8)) : 0; }); }
  /* aus: tepi dihaluskan dan permukaan dikikis tipis */
  const o = new Float32Array(h.length); for (let y = 0; y < H; y++) for (let x = 0; x < P; x++) { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const Y = y + j, X = x + i; if (Y < 0 || Y >= H || X < 0 || X >= P) continue; const w = i || j ? 1 : 2.4; s += h[Y * P + X] * w; n += w; } o[y * P + x] = s / n; }
  for (let k = 0; k < 420; k++) { const cx = acak() * P, cy = acak() * H, r = 1 + acak() * 2.6; for (let y = Math.max(0, cy - r | 0); y < Math.min(H, cy + r + 1); y++) for (let x = Math.max(0, cx - r | 0); x < Math.min(P, cx + r + 1); x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) o[y * P + x] -= (1 - d * d) * r * .7; } }
  return o;
}
