# Web Pribadi

Portofolio Three.js r174 untuk GitHub Pages. Tur dimulai di lantai 1, menghadap menara saat senja. Menu **Lihat area** dapat digunakan selama pemuatan 3D.

- Gulir atau usap untuk mendekati menara, mengikuti pemindaian lantai 28, melewati kaca, dan melihat bingkai di belakang kursi. Pilih **Lihat area → Di Balik Kaca** untuk melihat meja kerja, dinding kisi kayu dan perpustakaan dari luar jendela. Tombol **Masuk ke kantor** membawa pengunjung hingga bingkai. Lanjutkan menggulir untuk menjelajahi empat area dalam kantor. Tombol **Lihat area** memuat pintasan, pencarian Google, tiga suasana cahaya, mode orbit, kualitas grafis dan reset kamera.
- Pilih **Tentang Saya** di area diskusi. Di meja kerja, klik monitor untuk **Portofolio**, laptop untuk **Jejak & Momen**, atau ponsel di antara mouse dan lampu untuk **Kontak**. Tutup dengan × atau Esc.
- **Jejak & Momen** juga dapat dibuka dari **Lihat area**. Pilih kategori, lalu ketuk kartu untuk membuka foto utuh. Gulir, usap ke atas atau bawah, atau gunakan tombol panah untuk berganti foto. Kembali dengan tombol **Jejak & Momen** atau Esc. Pilih **Kembali ke Ruang Kerja** untuk melanjutkan tur.
- Terminal di menu **Lihat area** menerima `help`, `tentang`, `proyek`, `kontak`, `tema siang`, `tema golden_hour`, `tema malam`, dan `clear`. Perintah Inggris sebelumnya tetap tersedia.
- `approach.js` mengatur menara dan gerak kamera pembuka. `district.js` membangun jalan melingkar, pepohonan, dan gedung sekitar dengan geometri yang dipakai bersama. `room.js` menyusun ruangan, `static-room.js` menggabungkan objek per area dan mengatur pencahayaan mode Ringan, `shapes.js` membentuk geometri, `materials.js` membuat tekstur PBR dan pencahayaan lingkungan, dan `script.js` menangani tur dan antarmuka. Posisi utama, pencahayaan dan jalur kamera mengacu pada `ruangan.json`. Identitas mengikuti konten Alfikri di HTML. Panorama kota berada di luar kaca. Foto kantor lama hanya dipakai sebagai cadangan jika 3D gagal dimuat.

## Tampilan dan kinerja

Saat halaman dibuka, pengunjung melihat pratinjau menara dari lantai 1 dan indikator pemuatan. Browser memilih satu pratinjau berdasarkan orientasi layar. Tekstur dibuat bertahap sambil memuat Three.js dan satu panorama `assets/panorama.webp` untuk latar menara, pantulan kaca, dan pemandangan dari jendela kantor. Begitu tampilan 3D pertama siap, pratinjau menghilang tanpa jeda tambahan.

Suasana awal adalah Golden Hour. Pilih Siang atau Malam Kota di **Lihat area**. Klik kolom pencarian di monitor untuk menelusuri Google di tab baru. Pilih Portofolio untuk membuka galeri. Gunakan roda mouse, geser horizontal, atau tombol panah untuk pindah proyek.

| Mode | Rasio piksel maksimum | Pantulan | Bayangan |
| --- | --- | --- | --- |
| Ringan (awal) | 1 | Mengikuti sudut kamera | Peta cahaya dan bayangan kontak |
| Tinggi | 1,5 | PMREM 256 px per sisi | Kontak dan peta bayangan PCF lembut 1024 px |

Jendela menara, lobi, dan gedung sekitar berbagi tekstur `assets/fasad.webp`. Lampu jalan memakai gradasi yang dibuat sekali, dan pohon memakai dua bidang bersilang. Kamera mengikuti jalan menuju lobi dan naik ke lantai 28. Model bangunan di belakang jalur kamera dilewati saat pembuatan kawasan.

Dari jauh, jendela lantai 28 memakai hasil render ruangan 400 × 128 piksel. Saat kamera mendekat, tur beralih ke geometri 3D penuh. Peta cahaya `assets/penumbra.webp` menyimpan bayangan sekitar, cahaya lampu dan paparan matahari pada permukaan tetap. Jika posisi furnitur utama diubah, perbarui peta cahaya beserta proyeksi di `static-room.js` agar bayangan tetap sesuai.

Mode orbit tersedia setelah kamera mencapai Pintu Kaca. Untuk ponsel dan laptop RAM 4 GB, gunakan **Grafis → Ringan**. Resolusi menyesuaikan beban saat kamera bergerak dan kembali tajam setelah kamera berhenti. Kedua mode berhenti merender saat kamera diam. Pola parket memakai satu tekstur berulang 1024 × 1024. Tekstur bahan lain berukuran 512 × 512 dibuat sekali di browser, dengan data relief dan kekasaran dalam satu tekstur per bahan.

## GitHub Pages

Setelah PR digabung, buka **Settings → Pages → Deploy from a branch**. Pilih **main** dan **/ (root)**, lalu simpan. Tidak perlu build. Semua aset lokal menggunakan path relatif. Importmap memuat Three.js lewat jsDelivr dengan cadangan versi yang sama di `assets/three` (MIT). Jika WebGL tidak tersedia, profil, proyek dan kontak tetap dapat diakses dari menu.

## Personalisasi lewat GitHub Web

- Bingkai dinding menampilkan `./assets/potret.jpg` tanpa teks. Untuk mengganti foto, gunakan rasio 4:5 dan perbarui `meta.portraitImage` di `ruangan.json` jika nama berkas berubah. Foto dengan rasio lain dipotong dari tengah. Jika gambar belum tersedia, bingkai menampilkan ilustrasi senja.
- Ubah teks profil, alamat email dan tautan WhatsApp di `index.html`. Terminal mengambil data kontak dari halaman itu.
- Foto galeri ada di `assets/jejak/`. Judul, kategori, deskripsi, dan nama berkas ada di `jejak.js`. Setelah mengubah kartu, perbarui tampilan laptop `assets/jejak/layar.jpg` dengan tangkapan layar galeri berasio 16:10. Tur hanya memuat pratinjau ini sampai galeri dibuka.
- Tangkapan layar tiga proyek ada di `assets/portfolio/`. Untuk mengganti gambar, unggah berkas baru ke folder itu dan sesuaikan jalur relatif `image` di `gallery.js`. Pilih gambar di galeri untuk membukanya dalam ukuran penuh.
- Tombol **Unduh CV Resmi** di Tentang Saya dan Kontak memakai berkas yang sama. Ganti `assets/CV.pdf` saat memperbarui CV.

## Pemeriksaan

Di Codex Cloud jalankan `python3 -m http.server 3000` dari direktori proyek. Periksa alur maju dan mundur dari lantai 1 sampai ke kantor, empat hotspot, navigasi langsung, galeri dan pencarian, kedua mode grafis, tur dan orbit. Periksa filter Jejak & Momen dan transisi buka-tutup keempat foto. Di terminal coba `help`, `about`, `projects`, `contact`, lalu `clear`.
