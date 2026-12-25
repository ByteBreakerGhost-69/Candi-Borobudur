# Borobudur, batu demi batu

Situs interaktif yang membangun Candi Borobudur dalam 3D mengikuti gulir halaman, dari bukit kosong sekitar tahun 780 sampai pemugaran 1975–1982. Setelah jadi, pengunjung bisa berjalan naik dari gerbang timur sampai ke teras stupa.

![Halaman pembuka: Borobudur saat fajar dengan Merapi dan Merbabu di belakangnya](gambar/pembuka.jpg)

## Isi halaman

| Bagian | Yang bisa dilakukan |
|---|---|
| Pembangunan | Gulir atau tekan **Putar** untuk melihat delapan tahap: bukit, kaki, lorong, arca, stupa, puncak, tertimbun, dan pemugaran |
| Lapisan | Mengurai candi menjadi Kamadhatu, Rupadhatu, dan Arupadhatu, serta melihat bukit di dalamnya |
| Jalan naik | Berjalan lewat gerbang timur, lorong relief, dan tangga selatan sampai ke puncak |
| Mudra | Melihat enam sikap tangan arca dari dekat |
| Matahari | Menggeser tanggal dan jam untuk melihat posisi matahari terbit terhadap Gunung Merapi |
| Data | Jumlah panel relief per cerita, batas ketelitian model, dan sumber |

| Lorong pertama | Pemugaran 1975–1982 | Matahari terbit |
|---|---|---|
| ![Lorong dengan relief di kedua dinding](gambar/lorong.jpg) | ![Relung dan batu dijajarkan di halaman candi](gambar/pemugaran.jpg) | ![Jam digital raksasa di belakang Merapi](gambar/matahari.jpg) |

## Menjalankan

Tidak perlu instalasi atau proses build. Klik dua kali `index.html`, atau jalankan server lokal:

```bash
python -m http.server 8000
```

Lalu buka `http://localhost:8000`. Halaman ini butuh internet untuk memuat Three.js dan font.

## Susunan file

| File | Isi |
|---|---|
| `index.html` | Struktur halaman dan hampir semua teks |
| `gaya.css` | Tampilan. Warna utama ada di bagian `:root` |
| `alur.js` | Menghubungkan gulir ke kamera, waktu, dan tahap cerita, plus semua tombol |
| `candi.js` | Model candi, taman, gunung, cahaya, dan jalur berjalan |
| `arca.js` | Bentuk arca, singa, kala, dan makara |
| `relief.js` | Tekstur relief hasil pahatan. Dibuat otomatis, jangan diubah dengan tangan |
| `alat/pahat-relief.js` | Pembuat `relief.js` |

Semua bentuk 3D dibuat dari kode. Tidak ada file model atau foto yang dipakai di situsnya.

### Mengubah sesuatu

- **Teks:** di `index.html`. Teks lapisan dan mudra ada di bagian atas `alur.js`.
- **Sudut kamera tiap tahap:** daftar `ORBIT` di `alur.js`.
- **Ukuran candi:** konstanta `A`, `F`, `RB`, dan `FB` di bagian atas `candi.js`.
- **Relief:** ubah `alat/pahat-relief.js`, lalu jalankan perintah berikut. Butuh Node.js dan ffmpeg.

```bash
node alat/pahat-relief.js
```

## Ketelitian model

**Mengikuti sumber**

- Denah 123 × 123 m, kaki setinggi 4 m, dan puncak sekitar 35 m
- 432 arca di relung (104, 104, 88, 72, 64) dan 72 arca di dalam stupa, dengan mudra menurut arah
- 72 stupa berlubang (32, 24, 16): dua teras pertama berlubang belah ketupat, teras teratas berlubang persegi
- Posisi matahari serta arah, jarak, dan tinggi Merapi, Merbabu, Sumbing, dan Sindoro

**Perkiraan**

- Lebar dan tinggi tiap teras dan lorong
- Ukuran arca, gerbang, dan stupa kecil
- Gambar relief, yang meniru tema aslinya dan bukan salinan panel tertentu
- Urutan pembangunan, yang disederhanakan

Tahun pembangunan mengikuti perkiraan Jacques Dumarçay. Sumber lain bisa berbeda.

## Tampilan dan kinerja

- Menyesuaikan layar desktop, tablet, dan HP.
- Resolusi turun otomatis saat bergerak bila komputer kewalahan, lalu kembali tajam saat berhenti.
- Mengikuti pengaturan "kurangi gerakan" di perangkat.
- Bila 3D tidak didukung, semua keterangan tetap bisa dibaca.

## Sumber

- [Borobudur, Wikipedia bahasa Inggris](https://en.wikipedia.org/wiki/Borobudur)
- [Borobudur, Wikipedia bahasa Indonesia](https://id.wikipedia.org/wiki/Borobudur)
- [The History of Art](https://www.thehistoryofart.org/architecture/landmarks/borobudur/)
- [Encyclopædia Universalis](https://www.universalis.fr/encyclopedie/borobudur-barabudur/2-l-architecture-et-la-sculpture/)
- [detikProperti](https://www.detik.com/properti/review-properti/d-7032241/membedah-arsitektur-candi-borobudur-yang-dibangun-tanpa-semen-ternyata-ini-rahasianya)
- [Kompas](https://regional.kompas.com/read/2023/10/17/231014978/bagian-bagian-candi-borobudur-tingkatan-stupa-relief-dan-arca?page=all)

Dibuat dengan [Three.js](https://threejs.org) serta font [Eczar](https://fonts.google.com/specimen/Eczar) dan [Anek Latin](https://fonts.google.com/specimen/Anek+Latin).

Situs ini contoh desain dan bukan situs resmi pengelola Borobudur.
