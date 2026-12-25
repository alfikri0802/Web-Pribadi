# AGENTS.md — Web Pribadi (High-Rise Office 3D)

## Tujuan Proyek
Website biodata dan portofolio pribadi dengan konsep **ruangan kantor di gedung tinggi yang tampak nyata**, terinspirasi dari Room 07 oleh MengTo.

## Stack & Aturan Hosting
- **Wajib siap GitHub Pages** (bisa juga dipindah ke Vercel nanti tanpa ubah kode).
- Gunakan **HTML, CSS, dan Vanilla JavaScript (ES Modules)** murni yang dipisah ke `index.html`, `style.css`, dan `script.js`.
- Jika memakai **Three.js**, muat lewat **CDN (`importmap`)** tanpa build step yang membebani pengguna.
- Gunakan **path relatif** (`./assets/...`, `./style.css`, `./script.js`).
- Pemilik proyek bekerja 100% lewat **GitHub Web & Codex Cloud** tanpa terminal lokal.

## Struktur Ruangan & Hotspot
1. **Meja kecil dekat jendela (CV)** → klik membuka panel/modal **Tentang Saya**.
2. **Monitor & kursi ergonomis (tengah)** → klik kamera mendekat ke layar, membuka **Portofolio** dengan tampilan terminal interaktif yang mendukung perintah: `help`, `about`, `projects`, `contact`, `clear`.
3. **Rak buku (belakang/kanan kursi)** → klik membuka panel/modal **Kontak**.
- Sediakan **menu navigasi teks sederhana** di pojok layar agar pengunjung tetap bisa loncat ke Tentang Saya, Portofolio, dan Kontak tanpa harus memutar kamera.
- Jangan buat bagian Artikel/Blog dulu (cukup siapkan struktur rapi jika nanti ditambahkan).

## Pengalaman Kamera & Visual
- Nuansa: ruangan kantor gedung tinggi modern (kaca besar menghadap kota saat senja, meja kayu hangat, lampu meja lembut, kursi ergonomis hitam, rak buku rapi).
- Gunakan prinsip tur kamera halus (**Scroll Tour / pindah sudut halus + Free Orbit opsional**) dengan *click picking* yang akurat agar klik objek tidak tembus ke benda di belakangnya.
- Jika tersedia file aset di `./assets/` (gambar ruangan/panorama atau `.glb`), prioritaskan aset tersebut.

## Aturan Performa (Wajib)
- Harus tetap lancar di laptop spesifikasi rendah (RAM 4 GB, GPU terintegrasi) dan HP.
- Batasi `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))`.
- **Matikan efek berat (DoF/blur lensa & post-processing berat) secara default.**
- Sediakan tombol **Grafis: Ringan / Tinggi** jika ada efek tambahan.
- Pastikan layout responsif dan bisa dipakai dengan mouse maupun sentuhan layar (touch).

## Cara Kerja Codex
- Buat perubahan seminimal dan serapi mungkin per Pull Request.
- Sebelum selesai, pastikan tidak ada path absolut yang rusak di GitHub Pages dan tidak ada error JavaScript.
- Tulis deskripsi Pull Request dalam bahasa Indonesia singkat dan jelas.
