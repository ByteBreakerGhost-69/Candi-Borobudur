/* alur.js: menghubungkan posisi gulir ke model candi, plus semua kontrol.
   Setiap bagian punya "kunci": posisi gulir, kamera, tanggal, jam, dan kemajuan cerita. */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const C = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const sm = k => { k = C(k); return k * k * (3 - 2 * k); };
const RAD = Math.PI / 180, still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const ribu = n => n.toLocaleString('id-ID');

/* ---------- isi ---------- */
const TAHAP = ['Bukit', 'Kaki', 'Lorong', 'Arca', 'Stupa', 'Puncak', 'Terkubur', 'Pemugaran'];
const TAHUN = [[0, 780], [2, 792], [5, 824], [6.02, 833], [6.36, 1400], [6.7, 1814], [6.95, 1911], [7.08, 1975], [7.95, 1982], [8, 1982]];
const LAPIS = [
  ['bundar', 'Arupadhatu', 'Alam tanpa rupa. Tiga teras bundar tanpa satu pun relief. Dua teras terbawahnya sebenarnya tidak bulat sempurna, melainkan persegi bersisi lengkung.', [['72', 'stupa berlubang'], ['72', 'arca di dalamnya'], ['1', 'stupa induk']]],
  ['persegi', 'Rupadhatu', 'Alam rupa. Lima teras persegi dengan empat lorong berpagar langkan, tempat hampir semua cerita dipahatkan.', [['432', 'arca di relung'], ['1.300', 'panel cerita'], ['100', 'pancuran makara']]],
  ['kaki', 'Kamadhatu', 'Alam keinginan. Relief aslinya kini tertutup batu tambahan. Hanya sudut tenggara yang dibuka supaya sebagian panelnya terlihat.', [['4 m', 'tinggi kaki'], ['160', 'panel tertutup'], ['123 m', 'panjang sisi']]],
  ['bukit', 'Bukit di dalam', 'Tidak ada ruangan di dalam Borobudur. Di balik batunya ada bukit tanah. Air hujan yang meresap ke dalamnya pernah membuat dinding candi miring dan lapuk.', [['0', 'ruang dalam'], ['55.000 m³', 'batu'], ['±780', 'mulai dibentuk']]]
];
const MUDRA = [
  ['bhumisparsa', 'Bhumisparsa', 'Memanggil bumi sebagai saksi', 'Tangan kanan menyentuh bumi. Dipakai semua arca di sisi timur, pada empat langkan pertama.', '92 arca, sisi timur'],
  ['wara', 'Wara', 'Memberi', 'Telapak kanan terbuka ke atas di atas lutut. Dipakai arca di sisi selatan.', '92 arca, sisi selatan'],
  ['dhyana', 'Dhyana', 'Bermeditasi', 'Kedua tangan bertumpuk di pangkuan. Dipakai arca di sisi barat.', '92 arca, sisi barat'],
  ['abhaya', 'Abhaya', 'Jangan takut', 'Telapak kanan terangkat menghadap ke depan. Dipakai arca di sisi utara.', '92 arca, sisi utara'],
  ['witarka', 'Witarka', 'Menjelaskan ajaran', 'Ibu jari dan telunjuk kanan bertemu. Dipakai semua arca di langkan teratas, ke segala arah.', '64 arca, langkan kelima'],
  ['dharmacakra', 'Dharmacakra', 'Memutar roda ajaran', 'Kedua tangan bertemu di depan dada. Dipakai arca di dalam stupa berlubang.', '72 arca, teras bundar']
];
const CERITA = [['Jataka dan Awadana', 720, 'Kelahiran lampau Buddha dan kisah perbuatan mulia'], ['Gandawyuha', 460, 'Perjalanan Sudhana mencari kebijaksanaan'], ['Karmawibhangga', 160, 'Sebab dan akibat, di kaki yang tertutup'], ['Lalitawistara', 120, 'Riwayat Buddha sampai ajaran pertama']];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'], HARI = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const tanggal = n => { let b = 0; while (n > HARI[b]) n -= HARI[b++]; return `${n} ${BULAN[b]}`; };
const jamTeks = j => { let m = Math.round(j * 60); return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}.${String(m % 60).padStart(2, '0')}`; };

/* ---------- siapkan ---------- */
let ada = false;
if (window.Candi) try { Candi.init($('#kanvas')); ada = true; } catch (e) { console.error(e); }
$('#status').textContent = ada ? '' : 'Browser ini tidak bisa menampilkan model 3D. Semua keterangan tetap bisa dibaca di bawah.';
$('#garis').insertAdjacentHTML('beforeend', TAHAP.map((t, i) => `<button type="button" data-i="${i}" aria-label="Ke tahap ${t}">${t}</button>`).join(''));
$('#pilihLapis').innerHTML = LAPIS.map(l => `<button type="button" data-l="${l[0]}">${l[1]}</button>`).join('');
$('#label').innerHTML = LAPIS.map(l => `<span data-l="${l[0]}">${l[1]}</span>`).join('');
$('#pilihMudra').innerHTML = MUDRA.map(m => `<button type="button" data-m="${m[0]}">${m[1]}</button>`).join('');
$('#batang').innerHTML = CERITA.map(([n, v, k]) => `<div><span>${n}</span><b>${ribu(v)}</b><i style="--l:${v / 7.2}%"></i><small>${k}</small></div>`).join('');

let lapis = 'bundar', mudra = 'bhumisparsa';
function aturLapis(id) { lapis = id; const l = LAPIS.find(q => q[0] === id); $$('[data-l]').forEach(b => { const on = b.dataset.l === id; if (b.tagName === 'BUTTON') b.setAttribute('aria-pressed', on); else b.classList.toggle('aktif', on); });
  $('#rincian').innerHTML = `<p>${l[2]}</p><ul>${l[3].map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ul>`; bangun(); }
function aturMudra(id) { mudra = id; const m = MUDRA.find(q => q[0] === id); $$('[data-m]').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === id)); $('#artiMudra').innerHTML = `<p>${m[2]}</p><p>${m[3]}</p><p><b>${m[4]}</b></p>`; bangun(); }
$('#pilihLapis').onclick = e => { const b = e.target.closest('button'); if (b) aturLapis(b.dataset.l); };
$('#pilihMudra').onclick = e => { const b = e.target.closest('button'); if (b) aturMudra(b.dataset.m); };

/* Tanggal saat matahari melewati puncak Merapi, dihitung dari arah dan tinggi sudutnya. */
const MERAPI = ada ? Candi.GUNUNG[0][1] : 74.3;
const azDiPuncak = h => { let a = 5, b = 8; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; Candi.matahari(h, m).tinggi < 5.4 ? a = m : b = m; } return Candi.matahari(h, a).az; };
let hMerapi = 123; if (ada) { let t = 99; for (let h = 85; h < 172; h++) { const d = Math.abs(azDiPuncak(h) - MERAPI); if (d < t) { t = d; hMerapi = h; } } }
const jamMerapi = (() => { if (!ada) return 6.1; let a = 5, b = 8; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; Candi.matahari(hMerapi, m).tinggi < 6.3 ? a = m : b = m; } return a; })();
const kini = (() => { const d = new Date(); return Math.min(365, Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1); })();
const PRASET = [['Di atas Merapi', hMerapi], ['Paling utara, 21 Juni', 172], ['Paling selatan, 22 Desember', 356], ['Hari ini', kini]];
$('#pilihHari').innerHTML = PRASET.map(([n, h]) => `<button type="button" data-h="${h}">${n}</button>`).join('');
$('#fHari').value = hMerapi;
function aturHari() {
  const h = +$('#fHari').value, j = +$('#fJam').value; $('#nHari').textContent = tanggal(h); $('#nJam').textContent = jamTeks(j); $('#fHari').setAttribute('aria-valuetext', tanggal(h)); $('#fJam').setAttribute('aria-valuetext', jamTeks(j));
  $$('#pilihHari button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.h === h)); if (!ada) return;
  const t = Candi.terbit(h), d = t.az - MERAPI, s = Math.abs(d) < 1 ? 'hampir tepat searah puncak Merapi' : `${Math.round(Math.abs(d))}° di ${d < 0 ? 'kiri' : 'kanan'} puncak Merapi`;
  $('#terbit').textContent = `Pada ${tanggal(h)} matahari terbit sekitar pukul ${jamTeks(t.jam)}, ${s}.`; bangun();
}
$('#fHari').oninput = $('#fJam').oninput = aturHari;
$('#pilihHari').onclick = e => { const b = e.target.closest('button'); if (b) { $('#fHari').value = b.dataset.h; if (ada) $('#fJam').value = Candi.terbit(+b.dataset.h).jam + .42; aturHari(); } };

/* ---------- kunci ---------- */
/* orbit: arah kamera dari utara, sudut naik, jarak, tinggi titik pandang, sudut lensa */
const ORBIT = [[0, 150, 15, 300, 9, 26, 7.6], [.9, 134, 22, 270, 8, 26, 8.6], [1.33, 124, 4, 104, 2, 26, 9.2], [1.6, 114, 9, 170, 5, 26, 9.5], [2, 104, 20, 260, 8, 26, 10], [2.6, 82, 30, 265, 10, 26, 10.8], [3.2, 66, 14, 180, 11, 26, 11.5], [4, 44, 11, 160, 13, 26, 12.4], [4.7, 22, 31, 165, 21, 26, 13.2], [5.4, -8, 13, 175, 20, 26, 14.2], [6, -44, 12, 270, 16, 26, 15], [6.45, -62, 13, 300, 14, 26, 15.5], [7, -84, 24, 320, 9, 26, 16], [7.45, -98, 38, 400, 0, 26, 16.4], [8, -111, 12, 290, 18, 26, 17]];
const mata = o => { const a = o[0] * RAD, e = o[1] * RAD; return { mata: [Math.sin(a) * Math.cos(e) * o[2], o[3] + Math.sin(e) * o[2], -Math.cos(a) * Math.cos(e) * o[2]], lihat: [0, o[3], 0], fov: o[4] }; };
let kunci = [], vh = 1, sempit = false, bangunY = [0, 1], jalanY = [0, 1], tinggiPita = {};
const atasDari = e => e.getBoundingClientRect().top + scrollY;
function ukur() {
  vh = innerHeight; sempit = innerWidth < 860; const T = {}; for (const id of ['awal', 'proses', 'lapisan', 'jalan', 'mudra', 'matahari', 'data']) T[id] = atasDari($('#' + id));
  for (const id of ['awal', 'proses', 'lapisan', 'jalan', 'mudra', 'matahari']) tinggiPita[id] = $('#' + id + ' .pita').offsetHeight / vh;
  const K = [], tp = tinggiPita, k = (y, o) => K.push({ p: 8, ex: 0, hari: hMerapi, man: 0, pita: .25, yaw: 1, ...o, y });
  k(0, { p: 8, o: [249, -5, 300, 47, 27], jam: jamMerapi, pita: tp.awal });
  const a = T.proses - vh * .4, b = T.lapisan - vh * 1.02; bangunY = [a, b];
  k(a - vh * .38, { p: 8, o: [236, 6, 310, 22, 27], jam: 6.7, pita: tp.awal });
  for (const [p, az, el, d, ty, f, j] of ORBIT) k(mix(a, b, p / 8), { p, o: [az, el, d, ty, f], jam: j, pita: tp.proses });
  const L = T.jalan - T.lapisan; k(T.lapisan + L * .12, { ex: 1, o: [-238, 11, 335, 38, 26], jam: 32.6, pita: tp.lapisan }); k(T.lapisan + L * .55, { ex: 1, o: [-286, 11, 335, 38, 26], jam: 33.6, pita: tp.lapisan });
  k(T.jalan - vh * .62, { o: [-268, 13, 200, 13, 30], jam: 33.5, pita: tp.lapisan });
  const s0 = T.jalan - vh * .25, s1 = T.mudra - vh * 1.05, J = ada ? Candi.TANDA : { gerbang: 47, lorong: 67, selatan: 150, teras: 185, akhir: 245 }; jalanY = [s0, s1]; const w = (f, s, jam, o = {}) => k(mix(s0, s1, f), { s, jam, pita: tp.jalan, yaw: 0, ...o });
  w(0, 0, 33.4); w(.13, J.gerbang, 33.7); w(.2, J.lorong - 4, 34); w(.27, J.lorong + 5, 34.2, { paling: -1.25, tunduk: .04 }); w(.37, J.lorong + 20, 34.6, { paling: -1.1, tunduk: .02 }); w(.44, J.lorong + 34, 35); w(.57, J.selatan - 3, 36.6); w(.7, J.teras, 39.4, { tunduk: .06 }); w(.76, J.teras + 9, 40.4); w(.94, J.akhir - 5, 53.6); w(1, J.akhir, 48 + jamMerapi);
  const pm = ada ? Candi.pamer : { x: 22, y: 21, z: -2, ry: 1.5 }, n = [Math.sin(pm.ry), Math.cos(pm.ry)], q = 5.2;
  const dekat = { mata: [pm.x + n[0] * q + n[1] * 1.3, pm.y + 1.02, pm.z + n[1] * q - n[0] * 1.3], lihat: [pm.x, pm.y + 1.5, pm.z], fov: 26 };
  k(T.mudra - vh * .62, { o: [76, 26, 90, 22, 32], jam: 55, pita: tp.jalan }); k(T.mudra - vh * .02, { t: dekat, jam: 57.7, mudra: 1, pita: tp.mudra, yaw: 0 }); k(T.matahari - vh * 1.05, { t: dekat, jam: 58, mudra: 1, pita: tp.mudra, yaw: 0 });
  const g = 287 * RAD, h = 82 * RAD, M = [Math.sin(g) * 30, 30, -Math.cos(g) * 30], barat = { mata: M, lihat: [M[0] + Math.sin(h) * 100, M[1] - 3.5, M[2] - Math.cos(h) * 100], fov: 42 };
  k(T.matahari - vh * .55, { o: [300, 24, 95, 22, 34], jam: 61, pita: tp.mudra }); k(T.matahari - vh * .02, { t: barat, jam: 78.3, man: 1, pita: tp.matahari, yaw: 0 }); k(T.data, { t: barat, jam: 78.3, man: 1, pita: tp.matahari, yaw: 0 });
  kunci = K; bangun();
}
const lerp3 = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
function keadaan(y) {
  let i = 1; while (i < kunci.length - 1 && y > kunci[i].y) i++;
  const a = kunci[i - 1], b = kunci[i], t = C((y - a.y) / (b.y - a.y || 1)), s = sm(t), o = { p: mix(a.p, b.p, t), ex: mix(a.ex, b.ex, s), hari: a.hari, man: mix(a.man, b.man, s), pita: mix(a.pita, b.pita, s), yaw: mix(a.yaw, b.yaw, s) };
  o.jam = mix(a.jam, b.jam, a.s !== undefined ? t : s); if (still && y < bangunY[1]) o.p = y < bangunY[0] ? 8 : Math.min(8, Math.floor(o.p + .85));
  o.mudra = (a.mudra && b.mudra) || (a.mudra && t < .3) || (b.mudra && t > .55) ? mudra : null;
  const f = k => k.o ? mata([k.o[0] + yaw * k.yaw, ...k.o.slice(1)]) : k.s !== undefined ? { ...Candi.jalan(k.s, k.paling || 0, k.tunduk || 0), fov: 52 } : k.t;
  let v;
  if (a.o && b.o) { const q = lerp3(a.o, b.o, s); q[0] += yaw * o.yaw; v = mata(q); }
  else if (a.s !== undefined && b.s !== undefined) v = { ...Candi.jalan(mix(a.s, b.s, t), mix(a.paling || 0, b.paling || 0, s), mix(a.tunduk || 0, b.tunduk || 0, s)), fov: 52 };
  else { const A = f(a), B = f(b); v = { mata: lerp3(A.mata, B.mata, s), lihat: lerp3(A.lihat, B.lihat, s), fov: mix(A.fov, B.fov, s) }; v.mata[1] += Math.sin(s * Math.PI) * 4; }
  const asp = innerWidth / (innerHeight * (1 - o.pita)), kurang = Math.max(1, 1.75 / asp);
  if (kurang > 1) { const orbit = a.o || b.o; v.fov = 2 * Math.atan(Math.tan(v.fov * RAD / 2) * (orbit ? Math.pow(kurang, .94) : Math.min(kurang, 1.55))) / RAD; }
  o.sy = -o.pita / 2 + (y > vh * .3 ? .03 : 0); v.fov = 2 * Math.atan(Math.tan(v.fov * RAD / 2) * 1.12) / RAD;
  if (o.man > 0) { o.jam = mix(o.jam, +$('#fJam').value + 72, o.man); o.hari = Math.round(mix(o.hari, +$('#fHari').value, o.man > .5 ? 1 : 0)); }
  return Object.assign(o, v, { jam: o.jam % 24, pilih: o.ex > .3 ? lapis : null, man: o.man });
}

/* ---------- putar otomatis ---------- */
let main = null, mainY = 0;
function putar(ke) { main = ke; mainY = scrollY; const on = !!ke; $('#putarBangun').textContent = on ? 'Jeda' : 'Putar pembangunannya'; $('#jeda').textContent = on ? 'Jeda' : 'Putar'; bangun(); }
$('#putarBangun').onclick = $('#jeda').onclick = () => { if (main) return putar(null); if (scrollY >= bangunY[1] - 5) scrollTo({ top: bangunY[0], behavior: 'instant' }); putar(bangunY[1]); };
for (const e of ['wheel', 'touchstart', 'keydown']) addEventListener(e, q => { if (main && !(q.target.closest && q.target.closest('#putarBangun,#jeda'))) putar(null); }, { passive: true });
$('#garis').onclick = e => { const b = e.target.closest('button'); if (b) { putar(null); scrollTo({ top: mix(...bangunY, (+b.dataset.i + (b.dataset.i === '6' ? .5 : .9)) / 8), behavior: still ? 'instant' : 'smooth' }); } };
$('#menu').onclick = e => { if (e.target.tagName === 'A') $('#menu').open = false; };
/* tautan menu berhenti di titik terbaik tiap bagian */
const TUJUAN = { proses: () => bangunY[0] + 4, lapisan: () => kunci.find(k => k.ex === 1).y + vh * .1, jalan: () => jalanY[0], mudra: () => kunci.find(k => k.mudra).y + vh * .1, matahari: () => kunci.find(k => k.man === 1).y + vh * .1 };
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const f = TUJUAN[a.hash.slice(1)]; if (!f) return; e.preventDefault(); putar(null); history.replaceState(null, '', a.hash); const y = f(), jauh = Math.abs(y - scrollY) > vh * 4; scrollTo({ top: y, behavior: still || jauh ? 'instant' : 'smooth' }); if (jauh) ys = y; bangun(); });

/* ---------- geser untuk memutar ---------- */
let yaw = 0, yawT = 0, pegang = null; const utama = $('#utama');
utama.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button,input,label,.pita,#data')) return; pegang = { x: e.clientX, y: yawT }; utama.classList.add('tarik'); });
addEventListener('pointermove', e => { if (pegang) { yawT = pegang.y + (e.clientX - pegang.x) * .3; bangun(); } });
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { pegang = null; utama.classList.remove('tarik'); });

/* ---------- lingkar gambar ---------- */
let ys = scrollY, sampai = 0, lalu = 0, langitLama = '', yLama = scrollY, pakai = null, lanjut = false, rata = 16, mutu = 1, diam = true, coba = 0, dulu = 0, putus = false, tk = 0;
const TINGKAT = [1, .75, .6, .48];
function bangun() { sampai = performance.now() + 220; }
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const kontras = (a, b) => { a = lum(a); b = lum(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
const tinta = a => kontras('#ffffff', a) > kontras('#22292a', a) ? '#ffffff' : '#22292a';
function gambar(dt) {
  const o = pakai = keadaan(ys), gerak = Candi.gambar(o, dt), s = Candi.langit();
  if (s && s.join() !== langitLama) { langitLama = s.join(); root.style.setProperty('--atas', s[0]); root.style.setProperty('--bawah', s[1]); root.style.setProperty('--t', tinta(s[0])); }
  $('#label').style.opacity = o.ex > .8 ? 1 : 0;
  if (o.ex > .5) for (const l of $$('#label span')) { const [x, y] = Candi.letak(l.dataset.l); l.style.transform = `translate(${Math.min(x + (sempit ? 14 : 40), innerWidth - l.offsetWidth - 8)}px,${y - l.offsetHeight / 2}px)`; }
  return gerak;
}
const besar = $('#besar'), huruf = $('#besar span'); let besarLama = '';
function tulis(kelas, teks, op = 1) { if (besarLama !== kelas + teks) { besarLama = kelas + teks; besar.className = kelas; huruf.textContent = teks; } huruf.style.opacity = op; }
let iLama = -1, jLama = -1, tLama = '';
function papan() {
  const y = scrollY, [a, b] = bangunY;
  const p = pakai ? pakai.p : C((y - a) / (b - a)) * 8, i = Math.min(7, Math.floor(C((y - a) / (b - a)) * 8 + 1e-6)), w = C((y - jalanY[0]) / (jalanY[1] - jalanY[0])), j = w < .165 ? 0 : w < .47 ? 1 : w < .71 ? 2 : w < .9 ? 3 : 4;
  if (i !== iLama) { iLama = i; $$('#proses article').forEach((e, n) => e.classList.toggle('aktif', n === i)); $$('#garis button').forEach((e, n) => n === i ? e.setAttribute('aria-current', 'step') : e.removeAttribute('aria-current')); }
  if (j !== jLama) { jLama = j; $$('#jalan article').forEach((e, n) => e.classList.toggle('aktif', n === j)); }
  $('#garis i').style.transform = `scaleX(${C((y - a) / (b - a))})`;
  if (y < b + vh * .3) { let n = 1; while (n < TAHUN.length - 1 && p > TAHUN[n][0]) n++; const t = String(Math.round(mix(TAHUN[n - 1][1], TAHUN[n][1], C((p - TAHUN[n - 1][0]) / (TAHUN[n][0] - TAHUN[n - 1][0]))))); if (t !== tLama) $('#tahun').textContent = tLama = t; }
  if (y < a + vh * .2) tulis('', 'Borobudur', 1 - C((y - vh * .05) / (vh * .3)));
  else if (pakai && pakai.man > .6) tulis('angka', jamTeks(+$('#fJam').value));
  else huruf.style.opacity = 0;
  for (const e of $$('.pita')) { const r = e.getBoundingClientRect().bottom, q = C(1 - (vh - r - 2) / (vh * .1)); if (e.dataset.q !== String(q)) { e.dataset.q = q; e.style.opacity = q; e.style.visibility = q ? '' : 'hidden'; } }
  $('#kepala').classList.toggle('padat', y > vh * .3);
}
function putaran(now) {
  requestAnimationFrame(putaran);
  const jeda = now - lalu, dt = Math.min(.1, jeda / 1000 || .016); lalu = now;
  if (main) { mainY += dt * (bangunY[1] - bangunY[0]) / 48; if (mainY >= main) putar(null); else scrollTo({ top: mainY, behavior: 'instant' }); }
  const y = scrollY, tampak = y < kunci[kunci.length - 1].y + 4;
  if (y !== yLama) { yawT *= Math.exp(-Math.abs(y - yLama) / 600); yLama = y; bangun(); }
  if (!lanjut && performance.now() > sampai) { if (!diam) { diam = true; if (ada && tampak && mutu < 1) { Candi.mutu(1); gambar(0); } } return; }
  if (diam) { diam = false; if (ada) Candi.mutu(mutu); }
  else if (ada && tampak && !putus && jeda < 160) {                // turunkan resolusi bertahap selama itu memang mempercepat
    rata = mix(rata, jeda, .12);
    if (!coba) { if (rata > 24) { coba = 1; dulu = rata; Candi.mutu(mutu = TINGKAT[++tk]); } }
    else if (++coba > 40) { if (rata > dulu * .9) { putus = true; Candi.mutu(mutu = TINGKAT[--tk]); } else if (rata > 26 && tk < TINGKAT.length - 1) { coba = 1; dulu = rata; Candi.mutu(mutu = TINGKAT[++tk]); } else putus = true; }
  }
  ys = still || Math.abs(y - ys) < .4 ? y : mix(ys, y, 1 - Math.exp(-dt * 6)); yaw = still ? yawT : mix(yaw, yawT, 1 - Math.exp(-dt * 9)); lanjut = ys !== y || Math.abs(yaw - yawT) > .05;
  if (ada && tampak && gambar(dt)) lanjut = true;
  papan();
}

/* ---------- mulai ---------- */
aturLapis('bundar'); aturMudra('bhumisparsa'); aturHari(); ukur(); papan();
addEventListener('resize', () => { if (ada) Candi.ukuran(); ukur(); });
if (document.fonts) document.fonts.ready.then(ukur);
new ResizeObserver(ukur).observe(document.body);
requestAnimationFrame(putaran);
/* pahat arca halus saat browser senggang, supaya bagian mudra langsung siap */
if (ada) Candi.saatSiap = bangun;
if (ada) { const antre = MUDRA.map(m => m[0]), kerja = () => { const m = antre.shift(); if (!m) return; Candi.siapkan(m); jadwal(); }, jadwal = () => (window.requestIdleCallback || setTimeout)(kerja, { timeout: 9000 }); setTimeout(jadwal, 2500); }

/* Dipakai saat menguji. */
window.Uji = { lompat(y) { scrollTo({ top: y, behavior: 'instant' }); ys = yLama = scrollY; yaw = yawT = 0; if (ada) { gambar(0); gambar(0); } papan(); bangun(); return pakai; }, langkah(y) { ys = y; return gambar(.016); }, kunci: () => kunci, bangunY: () => bangunY, jalanY: () => jalanY, tanggal, hMerapi, kontras, tinta };
})();
