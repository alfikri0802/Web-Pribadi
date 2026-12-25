# Web Pribadi

Portofolio Three.js r174 untuk GitHub Pages. Denah naik menjadi model arsitektur yang diwarnai sebelum kamera masuk lewat pintu. **Lewati** atau pengaturan pengurangan gerak langsung membuka area pertama.

- Gulir atau usap untuk menjelajah empat area. Tombol **Lihat area** memuat pintasan, Unduh CV, tiga suasana cahaya, mode orbit, kualitas grafis dan reset kamera.
- Pilih **Tentang Saya** di area diskusi, **Portofolio** atau **Terminal Laptop** di meja kerja, dan **Kontak** di rak buku atau jendela. Tutup dengan × atau Esc.
- Terminal menerima `help`, `tentang`, `proyek`, `kontak`, `cv`, `tema siang`, `tema golden_hour`, `tema malam`, dan `clear`. Perintah Inggris sebelumnya tetap tersedia.
- `room.js` menyusun ruangan, `shapes.js` membentuk geometri, `materials.js` membuat tekstur PBR dan pencahayaan lingkungan, dan `script.js` menangani tur dan antarmuka. Posisi utama, pencahayaan dan jalur kamera mengacu pada `ruangan.json`. Identitas mengikuti konten Al Fikri di HTML. Panorama kota berada di luar kaca. Foto kantor lama hanya dipakai sebagai cadangan jika 3D gagal dimuat.

## Tampilan dan kinerja

Suasana awal adalah Golden Hour. Pilih Siang atau Malam Kota di **Lihat area**. Klik monitor untuk mengetik perintah pada layar proyek, atau laptop untuk membuka bantuan terminal. Tautan Portofolio di menu tetap langsung membuka deskripsi proyek.

| Mode | Rasio piksel maksimum | Pantulan lingkungan PMREM | Bayangan |
| --- | --- | --- | --- |
| Ringan (awal) | 1 | 64 px per sisi | Bayangan kontak |
| Tinggi | 1,5 | 256 px per sisi | Kontak dan peta bayangan PCF lembut 1024 px |

Mode Ringan menurunkan resolusi sementara saat pergerakan kamera terasa berat. Render berhenti ketika kamera diam. Tekstur bahan 512 × 512 dibuat sekali di browser, dengan data relief dan kekasaran dalam satu tekstur per bahan.

## GitHub Pages

Setelah PR digabung, buka **Settings → Pages → Deploy from a branch**. Pilih **main** dan **/ (root)**, lalu simpan. Tidak perlu build. Semua aset lokal menggunakan path relatif. Importmap memuat Three.js lewat jsDelivr dengan cadangan versi yang sama di `assets/three` (MIT). Jika WebGL tidak tersedia, konten CV, proyek dan kontak tetap dapat diakses dari menu.

## Personalisasi lewat GitHub Web

- Edit identitas, ringkasan, pengalaman, dan tautan GitHub di `index.html`. Sesuaikan juga profil terminal di `script.js`.
- Isi `email` dan `linkedin` di `script.js` dengan alamat publik dan URL profil lengkap. Tombol salin aktif setelah email terisi.
- Ganti `assets/CV.pdf` dengan CV final menggunakan nama berkas yang sama. Versi awal hanya memuat proyek ini.

## Pemeriksaan

Di Codex Cloud jalankan `python3 -m http.server 3000` dari direktori proyek. Periksa empat hotspot, navigasi langsung, unduhan PDF, kedua mode grafis, tur dan orbit. Di terminal coba `help`, `about`, `projects`, `contact`, lalu `clear`.
