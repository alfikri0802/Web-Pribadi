# Web Pribadi

Portofolio kantor 3D statis dengan Three.js r174. Navigasi atas langsung membuka isi. Klik objek untuk mendekat, gulir atau usap vertikal untuk berpindah, lalu gunakan Reset Kamera untuk kembali. Free Orbit membatasi sudut pandang karena tekstur ruangan diproyeksikan dari satu sudut ke geometri 3D.

## GitHub Pages

Setelah PR digabung, buka **Settings → Pages → Deploy from a branch**. Pilih **main** dan **/ (root)**, lalu simpan. Tidak perlu build. Semua aset lokal menggunakan path relatif. Importmap memuat Three.js lewat jsDelivr dengan cadangan versi yang sama di `assets/three` (MIT). Jika WebGL tidak tersedia, menu dan penanda tetap dapat digunakan.

## Personalisasi lewat GitHub Web

- Edit identitas, ringkasan, pengalaman, dan tautan GitHub di `index.html`. Sesuaikan juga profil terminal di `script.js`.
- Isi `email` dan `linkedin` di `script.js` dengan alamat publik dan URL profil lengkap. Tombol salin aktif setelah email terisi.
- Ganti `assets/CV.pdf` dengan CV final menggunakan nama berkas yang sama. Versi awal hanya memuat proyek ini.

## Pemeriksaan

Di Codex Cloud jalankan `python3 -m http.server 3000` dari direktori proyek. Periksa tiga hotspot, navigasi langsung, unduhan PDF, kedua mode grafis, tur dan orbit. Di terminal coba `help`, `about`, `projects`, `contact`, lalu `clear`.
