# REVISI_VIDEO.md — Patch Web 3D Agar Setara Video Referensi (Hemat Token)

## Aturan Kerja Hemat Token (WAJIB)
1. **Jangan bangun ulang dari nol.** Audit struktur file yang sudah ada terlebih dahulu (`index.html`, file CSS/JS, `denah.png`, `ruangan.json`, konfigurasi GitHub Pages).
2. **Jangan ubah aset yang sudah berjalan baik** (nama repo, setup deploy GitHub Pages, `CV`, atau konten teks portofolio asli) kecuali diminta di bawah.
3. **Kerjakan bertahap (incremental diff):** Ubah hanya file yang perlu diperbaiki. Jangan menulis ulang file besar yang tidak tersentuh.
4. **Path wajib relatif (`./...`)** agar tetap aman di sub-path GitHub Pages (`/Web-Pribadi/`).
5. **Audit engine terlebih dahulu:**
   - Jika scene kantor saat ini sudah memakai Three.js 3D nyata → **pertahankan geometri/material dasar**, fokus patch pada transisi intro, jalur kamera scroll, HUD, dan interaksi.
   - Jika scene saat ini ternyata masih gambar background 2D/statis → **gunakan ulang gambar langit/kota sebagai backdrop luar jendela**, lalu bangun geometri ruangan kantor 3D ringan berbasis *procedural Three.js* (lantai parket, dinding, kaca *floor-to-ceiling* bermullion hitam, plafon kisi kayu, meja kerja, kursi ergonomis, monitor *ultrawide*, laptop interaktif, rak arsip, meja diskusi bundar) supaya animasi denah → 3D dan *scroll parallax* benar-benar nyata.

---

## A. Yang Dipertahankan dari Web Saat Ini
- Identitas & konten portofolio: **Al Fikri** (`AF`), **Web Developer • Creative Coder**.
- Tiga kategori utama: **Tentang Saya**, **Portofolio**, **Kontak**, dan tautan **Unduh CV**.
- Suasana ruangan: **kantor kerja modern di lantai atas gedung (LT. 28)** menghadap skyline kota (tanpa elemen rumah/kamar tidur/kafe).

## B. Yang Harus Dirapikan / Dihapus dari Layar Awal
- Hapus navbar penuh 4 item di atas (`Tentang Saya`, `Portofolio`, `Kontak`, `Unduh CV`) → pindahkan semua ke dalam satu dropdown/drawer tombol **`Lihat area ≡`** di pojok kanan atas.
- Hapus tombol `Free Orbit` dan `Grafis: Tinggi` dari tampilan utama bawah (pindahkan ke dalam menu `Lihat area ≡` sebagai toggle opsional agar layar bersih).
- Hapus tampilan 3 pin biru bercahaya yang muncul bersamaan di awal.
- Hapus judul raksasa `Al Fikri.` yang menutupi jendela; ganti dengan blok tipografi editorial kecil & rapi di kiri bawah (`LT. 28`, headline ringkas, 1 tombol CTA **`Jelajahi ruang ↓`**) yang otomatis memudar saat mulai di-*scroll*.

---

## C. Fitur Wajib Agar Pengalaman Sama dengan Video

### 1. Intro Bertahap: Denah 2D → Extrude 3D → Warna Penuh
Buat state intro di atas canvas sebelum masuk ke mode tur scroll:
- **Tahap 1 (`01 DENAH`):** Tampilkan `./denah.png` tampak atas 2D rapi di layar penuh (dengan overlay SVG tipis garis jalur putus-putus emas `#C9A25B` dari pintu masuk melewati titik `01 → 02 → 03 → 04` jika belum menyatu di gambar). Badge kiri atas: `01` + judul `Ruang Kerja LT. 28`, kanan atas kode `A-28`, kiri bawah `DENAH LT. 28 · 1:50` + progress bar tipis.
- **Tahap 2 (`02 BANGUN`):** Kamera miring halus ke sudut **isometrik 3/4 (*cutaway*)** sementara dinding, rak, meja, dan furnitur **naik secara vertikal (*extrude*)** dari bidang denah sebagai model arsitektural putih/monokrom (`clay/wireframe`).
- **Tahap 3 (`03 WARNA`):** Terapkan **sapuan diagonal (*clipping plane / diagonal mask sweep*)** yang mengubah model putih polos menjadi ruangan kantor 3D berwarna penuh, bertekstur kayu *walnut*, pencahayaan hangat, dan pantulan kaca.
- **Tahap 4 (Masuk Ruangan):** Kamera meluncur mulus dari sudut isometrik turun ke ketinggian mata di dalam pintu kaca (`Waypoint 01`).
- Sediakan tombol **`Lewati →`** di pojok kanan bawah selama intro agar pengunjung bisa langsung lompat ke `Waypoint 01`.
- Hormati `prefers-reduced-motion` (langsung ke `Waypoint 01`).

### 2. HUD Minimalis Persis Gaya Video
- **Pojok kiri atas:** Logo tipis `AF` + subtitle kecil satu baris (`LT. 28 · RUANG KERJA`).
- **Pojok kanan atas:** Satu tombol *frosted pill* **`Lihat area ≡`** yang membuka panel ringkas berisi:
  - Lompat cepat: `01 Pintu Kaca`, `02 Area Diskusi`, `03 Meja Kerja`, `04 Tepi Jendela`
  - Tautan **`Unduh CV`**
  - Pilihan suasana cahaya: `Siang` / `Golden Hour` / `Malam Kota`
  - Toggle opsional `Mode Orbit Bebas` & `Kualitas Grafis`
- **Tepi kanan tengah:** Indikator titik vertikal (*progress dots*), titik aktif memanjang menjadi bentuk *pill* kecil vertikal.
- **Pojok kiri bawah:** Label langkah monospaced kecil bergaris tipis:
  - `01 ——— PINTU KACA`
  - `02 ——— AREA DISKUSI`
  - `03 ——— MEJA KERJA`
  - `04 ——— TEPI JENDELA`
- **Di `01` saja:** Headline pendek kiri bawah + 1 tombol *pill* **`Jelajahi ruang ↓`** (otomatis *scroll* halus ke titik `02`).

### 3. Scroll 3D Scene Tour (Kamera Mulus Tanpa Patah)
Gunakan **scroll halaman** (`wheel` / touch scroll) yang dipetakan ke kurva `CatmullRomCurve3` + *damping* lembut (tanpa *cut* kasar):
1. **`01` (`0.00`):** Sudut pintu kaca masuk, memperlihatkan seluruh ruang kantor + skyline kaca di belakang meja.
2. **`02` (`0.33`):** Kamera meluncur mendekati sudut diskusi & rak arsip (`Tentang Saya`).
3. **`03` (`0.68`):** Kamera mengarah menyamping ke meja kerja utama (`Portofolio` di monitor + `Terminal Interaktif` di laptop) dengan jendela skyline di belakangnya.
4. **`04` (`1.00`):** Kamera memutari sisi meja (jangan menembus monitor!) mendekat ke kaca sudut *floor-to-ceiling* menghadap kota (`Kontak` & suasana).

### 4. Hotspot Proximity (`+`) & Close-Up Focus Card
- **Gaya hotspot:** Bukan pin biru neon. Gunakan *pill* gelap/krem semi-transparan tipis berisi label singkat tepat di atas lingkaran tombol **`+`** berwarna emas kusam / *brushed brass* (`#C9A25B`).
- **Aturan muncul:** Hotspot hanya `opacity: 1` ketika kamera berada di waypoint terkait (maksimal 1–2 hotspot tampil bersamaan):
  - Di `02` → `Tentang Saya` (Rak / Area Diskusi)
  - Di `03` → `Portofolio` (Monitor Ultrawide) dan `Terminal Laptop` (Laptop di meja)
  - Di `04` → `Kontak` (Sudut Jendela / Diskusi)
- **Saat diklik:** Kamera melakukan *smooth zoom close-up* ke objek + aktifkan *soft blur* latar tipis (`backdrop-filter`/depth effect) dan tampilkan **1 kartu *glassmorphism* membulat** berisi:
  - Eyebrow kategori kecil
  - Judul tebal + tombol tutup bulat **`×`** di kanan atas
  - 2–3 baris info ringkas dengan ikon sederhana (contoh: daftar proyek, info profil, tautan Kontak / Unduh CV).
  - Menekan `×` atau `Esc` mengembalikan kamera ke waypoint sebelumnya.

### 5. Laptop Interaktif (Gaya Terminal `Room 07`)
- Saat pengguna mengklik hotspot **`Terminal Laptop`** di meja kerja, kamera zoom tepat menghadap layar laptop di dalam ruang 3D.
- Layar laptop bisa diketik langsung oleh pengguna (overlay HTML `matrix3d`/panel selaras layar):
  - Perintah dasar: `help`, `tentang`, `proyek`, `kontak`, `cv`, `tema [siang|golden_hour|malam]`, `clear`.
  - Tampilan teks terminal monospaced rapi bernuansa hijau-putih redup / *ice blue* (`#DCE8F5`).

---

## D. Penyesuaian Estetika & Pencahayaan
- Ganti wallpaper monitor gelombang biru neon dengan tampilan **dashboard/kode gelap arsitektural minimalis** yang tenang.
- Palet UI konsisten: arang `#14171C`, *slate* `#232830`, teks terang `#E5E7EB`, aksen tunggal emas kusam `#C9A25B` (hindari biru neon/ungu cyberpunk).
- Tambahkan efek pencahayaan hangat lampu meja di atas permukaan kayu *walnut* agar kontras lembut dengan langit luar kaca.
