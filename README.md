 <div align="center">
  <img src="src/assets/logo-lencana.svg" alt="Logo Roam Jogja" width="160">
  <h1>ROAM JOGJA</h1>
  <p><strong>Explore Yogyakarta.</strong></p>
  <p>Jelajahi destinasi, temukan lokasinya, dan susun perjalanan di Kota Yogyakarta.</p>

  <img src="https://img.shields.io/badge/Ionic-9.0-3880FF?logo=ionic" alt="Ionic 9">
  <img src="https://img.shields.io/badge/Angular-22.3-DD0031?logo=angular" alt="Angular 22">
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript" alt="TypeScript 6">
  <img src="https://img.shields.io/badge/Leaflet-1.9-199900?logo=leaflet" alt="Leaflet 1.9">
</div>

---

## Daftar Isi

- [1. Nama Produk](#1-nama-produk)
- [2. Deskripsi Produk](#2-deskripsi-produk)
- [3. Komponen Pembangun Produk](#3-komponen-pembangun-produk)
- [4. Sumber Data](#4-sumber-data)
- [5. Tangkapan Layar Komponen Penting Produk](#5-tangkapan-layar-komponen-penting-produk)
- [6. Cara Menjalankan Aplikasi](#6-cara-menjalankan-aplikasi)
- [7. Identitas Pengembang](#7-identitas-pengembang)
- [8. Repository](#8-repository)

## 1. Nama Produk

**Roam Jogja – Explore Yogyakarta**

## 2. Deskripsi Produk

Informasi mengenai tempat wisata tersebar di berbagai media, sedangkan pengunjung tetap perlu mencocokkan deskripsi destinasi dengan lokasi geografisnya. Panduan konvensional seperti daftar cetak atau informasi yang terpisah dari peta juga kurang praktis untuk mencari tempat berdasarkan kategori, membandingkan lokasi, dan merencanakan urutan kunjungan.

Roam Jogja dikembangkan sebagai aplikasi eksplorasi destinasi wisata yang menghubungkan informasi tempat dengan koordinatnya melalui peta interaktif. Aplikasi menyediakan daftar destinasi, pencarian, filter kategori, tampilan detail, dan akses ke peta sehingga pengguna dapat mengenali lokasi dalam konteks geografisnya.

Cakupan data awal yang disertakan dalam source berpusat pada **Kota Yogyakarta**. Daftar tersebut mencakup tempat seperti Keraton Yogyakarta, Malioboro, Taman Sari, Kotagede, dan Gembira Loka. Koordinat pada data awal diberi catatan sebagai perkiraan di dalam source; pengguna dapat meninjau dan mengubah titiknya melalui formulir peta. Karena asal dan validasi data awal belum dicantumkan, informasi tersebut perlu diverifikasi sebelum digunakan sebagai rujukan perjalanan.

Aplikasi ditujukan bagi wisatawan yang ingin menjelajahi destinasi Kota Yogyakarta serta pengguna yang ingin mencatat dan mengatur perjalanan secara mandiri. Dibandingkan panduan konvensional yang statis, Roam Jogja menggabungkan pencarian, peta, informasi destinasi, dokumentasi foto, pencatatan kunjungan, dan rencana perjalanan dalam satu antarmuka. Data destinasi yang dibuat atau diperbarui pengguna dapat tersinkron melalui Firebase.

### Fitur utama

| Fitur | Fungsi yang tersedia |
|---|---|
| Registrasi dan login | Membuat akun dan masuk menggunakan email serta kata sandi melalui Firebase Authentication. |
| Jelajah destinasi | Menampilkan daftar destinasi, kategori, deskripsi, koordinat, status kunjungan, serta foto sampul bila tersedia. |
| Pencarian dan filter kategori | Mencari nama atau deskripsi destinasi dan menyaring daftar menurut kategori budaya, terbuka, belanja, kuliner, atau edukasi. |
| Peta wisata interaktif | Menampilkan penanda destinasi dengan pengelompokan marker, filter kategori, pilihan lapisan peta, kontrol lokasi pengguna, dan garis urutan rencana perjalanan. |
| Detail informasi destinasi | Menampilkan informasi tempat, koordinat, foto, status kunjungan, dan tautan rute ke Google Maps. |
| Foto sampul dan galeri | Memilih foto sampul dan hingga enam foto dokumentasi untuk setiap tempat; foto dapat diberi keterangan dan dikelola dari formulir tempat. |
| Tambah, ubah, dan hapus destinasi | Menyimpan tempat baru, mengubah informasi atau lokasinya, serta menghapus tempat melalui antarmuka aplikasi. Operasi ini tersedia bagi pengguna yang telah masuk. |
| Pencatatan kunjungan berbasis lokasi | Menggunakan Geolocation API untuk memeriksa jarak pengguna ke destinasi. Dalam mode normal, pencatatan memerlukan jarak paling jauh 150 meter; mode demo dapat melewati pemeriksaan jarak. |
| Level penjelajah | Menghitung label level dari jumlah stempel kunjungan, dengan tingkatan Calon Pelancong, Pelancong, Penjelajah, dan Juru Kunci Jogja. |
| Perencanaan perjalanan | Menyusun beberapa hari, menambah atau menghapus destinasi, mengubah urutan, melihat rencana pada peta, menyalin rencana contoh, serta membuat susunan otomatis berdasarkan kategori dan kedekatan koordinat. Estimasi jarak menggunakan jarak garis lurus, bukan jaringan jalan. |
| Profil penjelajah per akun | Setiap akun dapat mengisi dan mengubah nama, asal daerah, status, instansi (opsional), serta bio (maksimal 120 karakter). Profil disimpan secara terpisah berdasarkan UID akun. |

## 3. Komponen Pembangun Produk

### Teknologi aplikasi

| Komponen | Teknologi | Fungsi dalam aplikasi |
|---|---|---|
| Kerangka aplikasi | Ionic Framework (`@ionic/angular` 9) | Menyediakan komponen antarmuka bergaya aplikasi mobile, navigasi tab, modal, formulir, dan kontrol Ionic. |
| Kerangka frontend | Angular 22 dan TypeScript 6 | Mengelola halaman, routing, komponen, layanan, model data, serta logika interaksi aplikasi. |
| Struktur dan tampilan | HTML (template Angular) dan SCSS | HTML membentuk struktur halaman; SCSS mengatur tema, tata letak, dan gaya antarmuka. |
| Peta web | Leaflet 1.9 | Menampilkan peta, marker destinasi, lokasi pengguna, kontrol peta, dan garis urutan perjalanan. |
| Pengelompokan marker | Leaflet MarkerCluster 1.5 | Mengelompokkan marker destinasi yang berdekatan pada peta. |
| Autentikasi | Firebase Authentication 13 | Mendaftarkan pengguna dan mengautentikasi sesi menggunakan email dan kata sandi. |
| Penyimpanan data sinkron | Firebase Realtime Database 13 | Menyimpan dan menyinkronkan data destinasi, foto, stempel kunjungan, rencana, dan profil. |
| Lokasi perangkat | Geolocation API pada browser | Meminta posisi perangkat untuk menampilkan lokasi dan memeriksa jarak saat pengguna mencatat kunjungan atau membuat rencana otomatis. |
| Perhitungan jarak | Rumus Haversine | Menghitung jarak geodesik antara dua koordinat; digunakan untuk validasi radius kunjungan dan estimasi perjalanan. |
| Ikon | Ionicons 8 | Menyediakan ikon navigasi, kategori, peta, dan aksi antarmuka. |
| Font | Google Fonts: Outfit, Abril Fatface, IBM Plex Mono | Membentuk hierarki tipografi antarmuka: teks UI, aksen judul, dan tampilan angka/koordinat. |
| Peta dasar | OpenStreetMap dan Esri | Menyediakan lapisan peta jalan OpenStreetMap, peta jalan Esri, serta citra satelit Esri melalui layanan tile. |

### Arsitektur penyimpanan Firebase

Aplikasi menginisialisasi Firebase Authentication dan Realtime Database. Berdasarkan pemanggilan data di source dan aturan pada `database.rules.json`, struktur data yang digunakan adalah:

| Path Realtime Database | Isi dan relasi |
|---|---|
| `points/{placeKey}` | Destinasi wisata: nama, koordinat, kategori, deskripsi, rating opsional, serta foto sampul (`cover`) bila tersedia. |
| `photos/{placeKey}/{photoId}` | Dokumentasi destinasi: data gambar berbentuk string data URL, keterangan, UID pengunggah, dan waktu pembuatan. |
| `stamps/{uid}/{placeKey}` | Waktu kunjungan (milidetik) untuk destinasi yang telah dicatat oleh akun tersebut. |
| `plans/{uid}` | Rencana perjalanan milik akun, berupa daftar hari dan daftar `placeKeys` pada setiap hari. |
| `profiles/{uid}` | Profil personal akun: nama, asal, status, instansi, bio, serta waktu pembaruan. |

`points` dan `photos` dapat dibaca/ditulis oleh pengguna yang telah terautentikasi sesuai aturan proyek. `stamps`, `plans`, dan `profiles` dibatasi berdasarkan UID pengguna. Foto sampul dan dokumentasi diproses di browser lalu disimpan sebagai string data URL di Realtime Database; source yang diperiksa tidak mengunggah foto ke Firebase Storage.

## 4. Sumber Data

| Jenis Data | Sumber Data | Keterangan |
|---|---|---|
| Informasi nama dan deskripsi destinasi wisata | Data awal yang tertanam di `src/app/seed-data.ts`, serta data yang dapat ditambahkan atau diubah pengguna. | Source menyediakan daftar awal destinasi, tetapi tidak menyebutkan rujukan asal nama/deskripsi. |
| Koordinat geografis destinasi | Koordinat pada data awal di `src/app/seed-data.ts` dan titik yang dipilih pengguna pada peta saat mengelola destinasi. | Source menyatakan koordinat data awal bersifat perkiraan. Asal, metode pengukuran, dan hasil verifikasinya belum didokumentasikan. |
| Foto sampul dan dokumentasi wisata | Foto yang dipilih pengguna dari perangkat; foto sampul kategori juga tersedia sebagai aset lokal di `src/assets/img/`. | Asal dan lisensi aset gambar lokal tidak ditemukan dalam dokumentasi/source yang diperiksa. |
| Peta dasar | Tile OpenStreetMap (`tile.openstreetmap.org`) dan layanan Esri World Street Map serta World Imagery. | Atribusi yang relevan: **© OpenStreetMap contributors** dan **Tiles © Esri**. Ikuti ketentuan atribusi dan penggunaan dari masing-masing penyedia. |
| Ikon dan font | Ikon Ionicons; font Outfit, Abril Fatface, dan IBM Plex Mono dimuat dari Google Fonts. | Ikon mengikuti dependensi Ionicons di project; font eksternal dimuat melalui stylesheet Google Fonts. Periksa lisensi masing-masing aset sebelum distribusi. |

## 5. Tangkapan Layar Komponen Penting Produk

Folder `docs/` telah berisi tangkapan layar aplikasi yang dirujuk di bawah.

### Alur masuk dan jelajah

| Splash screen | Login | Jelajah |
|---|---|---|
| ![Tampilan splash screen Roam Jogja](docs/splash.png) | ![Halaman login Roam Jogja](docs/login.png) | ![Halaman utama Jelajah dan daftar destinasi](docs/jelajah.png) |

### Peta dan pengelolaan destinasi

| Peta wisata interaktif | Detail destinasi dan dokumentasi | Form tambah atau ubah destinasi |
|---|---|---|
| ![Peta wisata interaktif dengan marker destinasi](docs/peta.png) | ![Detail informasi destinasi dan galeri dokumentasi](docs/detail.png) | ![Form untuk menambah atau mengubah destinasi](docs/form.png) |

### Perencanaan dan profil

| Rencana perjalanan | Profil penjelajah |
|---|---|
| ![Halaman perencanaan perjalanan wisata](docs/rencana.png) | ![Halaman profil penjelajah](docs/profil.png) |

**Catatan sebelum repository dipublikasikan:** samarkan alamat email yang terlihat pada tangkapan layar login dan profil. Tangkapan layar detail saat ini menunjukkan galeri kosong; ganti `docs/detail.png` dengan tangkapan yang menampilkan dokumentasi foto jika bagian galeri ingin didemonstrasikan secara visual.

## 6. Cara Menjalankan Aplikasi

### Prasyarat

- Node.js dan npm dengan versi yang kompatibel dengan Angular 22.
- Ionic CLI.
- Akses ke konfigurasi Firebase milik project yang akan digunakan.

Pasang Ionic CLI bila belum tersedia:

```bash
npm install -g @ionic/cli
```

### Clone dan instalasi

Ganti alamat berikut dengan URL repository GitHub project:

```bash
git clone https://github.com/Destrin27/roam-jogja.git
cd roam-jogja
npm install
```

### Konfigurasi Firebase

1. Siapkan project Firebase dan aktifkan metode autentikasi **Email/Password**.
2. Siapkan Firebase Realtime Database dan sesuaikan aturan aksesnya dengan struktur data pada bagian [Arsitektur penyimpanan Firebase](#arsitektur-penyimpanan-firebase).
3. Isi konfigurasi aplikasi Firebase pada `src/environments/environment.ts` untuk pengembangan dan `src/environments/environment.prod.ts` untuk build produksi, menggunakan konfigurasi project Firebase milik Anda.
4. Jangan menaruh kredensial server atau rahasia administratif di repository. Jangan menggunakan konfigurasi pengembangan sebagai pengganti pengaturan produksi.

### Menjalankan server pengembangan

```bash
ionic serve
```

Perintah tersebut menjalankan aplikasi untuk diuji melalui browser. Akses fitur yang memerlukan lokasi dengan izin Geolocation aktif pada browser/perangkat.

## 7. Identitas Pengembang

| Informasi | Keterangan |
|---|---|
| Nama | Destrin Diantista Setya Rahmadani |
| NIM | 24/534996/SV/24127 |
| Program Studi | Sistem Informasi Geografis (Sarjana Terapan) |
| Instansi | Sekolah Vokasi, Universitas Gadjah Mada |
| Mata Kuliah | Pemrograman Geospasial Perangkat Bergerak (PGPBL) |
| Kegiatan | Produk Akhir Responsi Praktikum PGPBL 2026 |

## 8. Repository

**Tautan GitHub:** https://github.com/Destrin27/roam-jogja

---

Dokumentasi ini disusun untuk Produk Akhir Responsi Praktikum PGPBL 2026 Universitas Gadjah Mada.
