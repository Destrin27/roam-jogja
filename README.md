# ROAM JOGJA – EXPLORE YOGYAKARTA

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
- [2. Deskripsi Produk dan Fitur](#2-deskripsi-produk-dan-fitur)
- [3. Komponen Pembangun Produk](#3-komponen-pembangun-produk)
- [4. Struktur Data dan Keamanan](#4-struktur-data-dan-keamanan)
- [5. Sumber Data dan Layanan Eksternal](#5-sumber-data-dan-layanan-eksternal)
- [6. Tangkapan Layar](#6-tangkapan-layar)
- [7. Identitas Pengembang](#7-identitas-pengembang)
- [8. Repository](#8-repository)
- [9. Website Aplikasi](#9-website-aplikasi)

## 1. Nama Produk

**Roam Jogja – Explore Yogyakarta**

## 2. Deskripsi Produk dan Fitur

Roam Jogja adalah aplikasi eksplorasi wisata Yogyakarta berbasis Ionic, Angular, dan Firebase. Pengguna dapat menemukan destinasi melalui daftar dan peta interaktif, mengelola destinasi pribadi, mencari koordinat dari nama tempat atau alamat, serta menyusun perjalanan beberapa hari dengan rute yang mengikuti jaringan jalan.

### A. Eksplorasi Destinasi Wisata

- Menjelajahi daftar dan peta destinasi dengan marker yang dikelompokkan ketika berdekatan.
- Mencari destinasi berdasarkan nama atau deskripsi dan memfilter berdasarkan kategori.
- Membuka detail destinasi, koordinat, status kunjungan, foto sampul, dan dokumentasi.

### B. Pengelolaan Destinasi Berdasarkan Akun

- Destinasi bawaan tersedia bagi semua pengguna yang telah login dan tidak dapat diubah atau dihapus melalui CRUD pengguna.
- Destinasi pribadi disimpan berdasarkan UID Firebase Authentication. Pengguna hanya dapat membaca dan mengelola destinasi miliknya sendiri.
- Foto dokumentasi mengikuti kepemilikan destinasi; foto sampul disimpan pada rekaman destinasi.
- Pembatasan akses ditegakkan oleh Firebase Realtime Database Security Rules, bukan hanya oleh antarmuka aplikasi.

### C. Pencarian Lokasi Destinasi

- Form tambah dan edit menyediakan pencarian nama tempat atau alamat melalui Photon.
- Pengguna dapat memilih hasil untuk memindahkan peta dan marker serta mengisi koordinat latitude dan longitude.
- Posisi tetap dapat disesuaikan dengan mengetuk peta atau menggeser marker sebelum disimpan.

### D. Rencana Perjalanan dengan Rute Mengikuti Jalan

- Menyusun destinasi sesuai urutan pilihan pengguna dan mengelompokkannya berdasarkan hari.
- Menampilkan rute setiap hari secara terpisah pada peta, beserta marker bernomor, jarak, dan estimasi waktu dari layanan routing jika tersedia.
- Rute dihitung per ruas menggunakan OSRM profil `driving`; ruas yang gagal ditampilkan sebagai gagal, bukan diganti garis lurus.
- Perubahan destinasi, urutan, atau hari memperbarui rute yang dihitung. Perjalanan kosong atau dengan satu destinasi tidak membuat rute jalan.
- Menyediakan pembuatan rencana otomatis berdasarkan kategori dan kedekatan koordinat; penyusunan otomatis ini tidak mengubah urutan rencana yang disusun pengguna.

### E. Navigasi dan Tampilan Maps

- Maps biasa menampilkan destinasi yang dapat diakses pengguna, mengikuti filter kategori yang aktif.
- Mode Rencana Perjalanan menampilkan marker bernomor dan rute untuk hari yang dipilih.
- Saat keluar dari mode rute, layer dan state rute dibersihkan serta posisi dan zoom Maps biasa dipulihkan tanpa perlu memuat ulang aplikasi.

### F. Fitur Lain

- **Foto destinasi:** memilih foto sampul dan hingga enam foto dokumentasi, termasuk keterangan foto.
- **Geolocation Stamp:** mencatat kunjungan saat pengguna berada dalam radius 150 meter dari destinasi. Mode demo dapat melewati pemeriksaan jarak.
- **Explorer Level:** menentukan tingkat Calon Pelancong, Pelancong, Penjelajah, atau Juru Kunci Jogja berdasarkan jumlah stempel.
- **Profil pengguna:** menyimpan nama, asal daerah, status, instansi (opsional), dan bio pada akun masing-masing.
- **Rencana contoh:** melihat dan menyalin destinasi contoh ke rencana perjalanan sendiri.
- **Navigasi eksternal:** membuka petunjuk arah destinasi melalui Google Maps.

## 3. Komponen Pembangun Produk

| Komponen | Teknologi dan versi di project | Fungsi |
|---|---|---|
| Antarmuka dan navigasi | [Ionic Framework](https://ionicframework.com/docs), `@ionic/angular` 9 | Komponen UI mobile, tab, modal, formulir, dan kontrol Ionic. |
| Aplikasi web | [Angular](https://angular.dev/) 22 dan [TypeScript](https://www.typescriptlang.org/docs/) 6 | Halaman, routing, komponen, layanan, model, dan logika aplikasi. |
| Tampilan | HTML template Angular dan SCSS | Struktur halaman serta tema dan tata letak. |
| Peta interaktif | [Leaflet](https://leafletjs.com/reference-1.9.4.html) 1.9 | Peta, marker, kontrol peta, posisi pengguna, dan geometri rute. |
| Pengelompokan marker | [Leaflet.markercluster](https://github.com/Leaflet/Leaflet.markercluster) 1.5 | Mengelompokkan marker destinasi yang berdekatan. |
| Autentikasi | [Firebase Authentication](https://firebase.google.com/docs/auth/web/start) 13 | Login Google, registrasi dan login email/kata sandi dengan verifikasi email, reset kata sandi, serta identitas UID. |
| Database | [Firebase Realtime Database](https://firebase.google.com/docs/database/web/read-and-write) 13 | Menyimpan dan menyinkronkan destinasi, foto, stempel, rencana, dan profil. |
| Keamanan database | [Realtime Database Security Rules](https://firebase.google.com/docs/database/security) | Membatasi akses data berdasarkan status login dan UID. |
| Geocoding | [Photon](https://github.com/komoot/photon) | Mencari koordinat berdasarkan nama tempat atau alamat. |
| Routing jalan | [OSRM Route API](https://project-osrm.org/docs/v5.24.0/api/#route-service), profil `driving` | Menghitung geometri, jarak, dan durasi setiap ruas perjalanan berdasarkan jaringan jalan. |
| Lokasi perangkat | [Geolocation API](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API) | Meminta izin posisi pengguna untuk lokasi peta, stempel kunjungan, dan penyusunan otomatis. |
| Peta dasar | OpenStreetMap dan Esri | Menyediakan peta jalan dan citra satelit sebagai layer Leaflet. |
| Ikon | [Ionicons](https://ionic.io/ionicons) 8 | Ikon navigasi, kategori, peta, dan aksi. |
| Font | [Google Fonts](https://fonts.google.com/) | Memuat Outfit, Abril Fatface, dan IBM Plex Mono. |

## 4. Struktur Data dan Keamanan

Data aplikasi disimpan pada Firebase Realtime Database. Struktur yang digunakan:

| Path | Isi dan akses |
|---|---|
| `points/default/{placeKey}` | Destinasi bawaan (nama, kategori, deskripsi, alamat, koordinat, dan foto sampul). Dapat dibaca akun terverifikasi dan hanya dapat ditulis admin. |
| `points/users/{uid}/{placeKey}` | Destinasi pribadi milik UID tersebut; akun terverifikasi hanya dapat membaca dan menulis miliknya. |
| `photos/default/{placeKey}/{photoId}` | Dokumentasi destinasi bawaan; baca untuk akun terverifikasi, tulis hanya untuk admin. |
| `photos/users/{uid}/{placeKey}/{photoId}` | Dokumentasi destinasi pribadi; baca dan tulis hanya untuk pemilik akun terverifikasi. |
| `points/.../{placeKey}/cover` | Foto sampul dalam rekaman destinasi yang bersangkutan; bukan path foto terpisah. |
| `stamps/{uid}/{placeKey}` | Waktu kunjungan destinasi milik pengguna. |
| `plans/{uid}` | Rencana perjalanan pengguna, berupa daftar hari dan `placeKeys` yang berurutan. |
| `profiles/{uid}` | Profil pengguna dan waktu pembaruan. |

Aturan akses berada di [`database.rules.json`](database.rules.json). UID Firebase Authentication menjadi identitas pemilik data, dan akses mensyaratkan token Firebase dengan `email_verified: true`. Path lama `points/{placeKey}` dan `photos/{placeKey}` diblokir oleh rules.

### Autentikasi dan provisioning admin

Aktifkan provider **Google** dan **Email/Password** di Firebase Console → Authentication → Sign-in method. Tambahkan `localhost` dan `roam-jogja.web.app` ke Authorized domains, serta konfigurasi template verifikasi email dan reset kata sandi. Pendaftaran email/password mengirim tautan verifikasi dan tidak memberikan akses aplikasi sebelum alamat email diverifikasi. Pengguna Google memakai identitas Firebase hasil sign-in Google; tidak ada password yang disimpan di Realtime Database.

Role `ADMIN` tidak ditentukan dari alamat email di aplikasi. Aplikasi hanya mempercayai custom claim Firebase Authentication `admin: true`; tanpa claim tersebut akun adalah `USER`. Rules di [`database.rules.json`](database.rules.json) mewajibkan claim tersebut untuk menulis data default. Untuk menetapkan satu-satunya admin, gunakan Admin SDK dari lingkungan tepercaya dengan kredensial Application Default Credentials yang memiliki hak mengelola Firebase Authentication:

1. Pastikan akun Google `destrinrahmadani@gmail.com` sudah pernah masuk dan alamatnya terverifikasi di Firebase Authentication.
2. Dari folder `admin-tools`, jalankan `npm install`, lalu atur `FIREBASE_PROJECT_ID` ke project Firebase yang benar.
3. Autentikasikan lingkungan tepercaya (misalnya `gcloud auth application-default login`) lalu jalankan `npm run provision-admin`.

Skrip memverifikasi email, status verifikasi, dan provider Google sebelum memberi claim; skrip juga menghapus claim `admin` dari akun lain tanpa mengubah custom claim mereka yang lain. Setelah claim diterbitkan, pengguna perlu masuk ulang atau memperbarui token ID agar perubahan role terbaca. Jangan menaruh kredensial Admin SDK di aplikasi web atau repository. Terapkan aturan database dengan `firebase deploy --only database`; perubahan frontend saja tidak mengubah rules yang sedang aktif di Firebase.

Foto sampul dan dokumentasi diproses di browser lalu disimpan sebagai string data URL di Realtime Database; aplikasi tidak menggunakan Firebase Storage. Rekaman dokumentasi foto menyimpan data, keterangan, UID pengunggah, dan waktu pembuatan.

### Data bawaan dan migrasi

Daftar awal destinasi berada di [`src/app/seed-data.ts`](src/app/seed-data.ts), dengan koordinat perkiraan. Jika `points/default` belum berisi data, aplikasi menampilkan daftar tersebut sebagai fallback tanpa menyalinnya ke database. Setelah administrator memprovisikan destinasi di `points/default`, data database menjadi sumber destinasi bawaan.

Data lama di `points/{placeKey}` tidak memiliki informasi pemilik, sehingga tidak dipindahkan atau dihapus otomatis. Sebelum menerapkan rules baru, administrator perlu mencadangkan database, mengklasifikasikan data, lalu memindahkan data yang sudah diverifikasi ke path default atau UID pemilik. Referensi lama pada `plans/{uid}` dan `stamps/{uid}` perlu disesuaikan ke key logis baru (`default:{placeKey}` atau `user:{uid}:{placeKey}`) agar tetap merujuk destinasi yang benar. Data legacy sebaiknya dipertahankan sampai hasil migrasi terverifikasi.

## 5. Sumber Data dan Layanan Eksternal

| Sumber | Penggunaan dan atribusi |
|---|---|
| Data destinasi | Nama, deskripsi, kategori, dan koordinat awal berasal dari `src/app/seed-data.ts`; koordinat seed ditandai sebagai perkiraan. Destinasi default selanjutnya dikelola administrator, sedangkan destinasi pribadi dimasukkan pengguna. Asal rujukan tekstual dan lisensi foto aset lokal belum dicatat dalam source. |
| OpenStreetMap | Tile peta jalan memakai template Leaflet `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`; datanya juga digunakan Photon dan OSRM. Atribusi yang diwajibkan adalah **© OpenStreetMap contributors**. Ikuti [ketentuan lisensi/atribusi](https://www.openstreetmap.org/copyright) dan [kebijakan tile](https://operations.osmfoundation.org/policies/tiles/). Layanan tile publik bersifat best-effort dan tidak untuk penggunaan berat atau pengunduhan massal. |
| Esri | Layer peta jalan dan citra satelit menggunakan [World Street Map](https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer) dan [World Imagery](https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer). Atribusi layer ditampilkan pada peta sebagai Esri; ikuti [ketentuan Esri](https://www.esri.com/en-us/legal/terms/master-agreement). |
| Photon | [Photon API](https://photon.komoot.io/) melakukan pencarian lokasi dengan data OpenStreetMap. Form memberi atribusi Photon dan OpenStreetMap. Endpoint publik dapat membatasi penggunaan berlebihan dan tidak menjamin ketersediaan; aplikasi menerapkan debounce, cache, dan batas jumlah hasil. Untuk trafik besar, gunakan instance sendiri atau provider yang sesuai. |
| OSRM | [OSRM Route API](https://project-osrm.org/docs/v5.24.0/api/#route-service) menghitung rute profil kendaraan `driving` berdasarkan jaringan jalan OpenStreetMap. Setiap ruas destinasi diminta secara terpisah; jarak dan durasi dijumlahkan dari ruas yang berhasil. Endpoint publik tidak memerlukan API key dan digunakan dengan praktik wajar; pertimbangkan instance atau layanan dengan SLA untuk penggunaan berskala besar. Peta memberi atribusi OSRM dan OpenStreetMap. |
| Geolokasi | Browser meminta izin pengguna melalui Geolocation API. Aplikasi menggunakan koordinat untuk fitur lokasi dan stempel; pengguna dapat menolak izin lokasi. |
| Google Maps | Tautan petunjuk arah membuka Google Maps di luar aplikasi menggunakan koordinat tujuan. |
| Google Fonts | Font Outfit, Abril Fatface, dan IBM Plex Mono dimuat dari Google Fonts. |

## 6. Tangkapan Layar

### Alur masuk dan jelajah

| Splash screen | Login | Jelajah |
|---|---|---|
| ![Tampilan splash screen Roam Jogja](docs/splash.png) | ![Halaman login Roam Jogja](docs/login.png) | ![Halaman utama Jelajah dan daftar destinasi](docs/jelajah.png) |

### Peta dan pengelolaan destinasi

| Peta wisata interaktif | Detail destinasi dan dokumentasi | Form tambah atau ubah destinasi |
|---|---|---|
| ![Peta wisata interaktif dengan marker destinasi](docs/peta.png) | ![Detail informasi destinasi dan galeri dokumentasi](docs/detail.png) | ![Form untuk menambah atau mengubah destinasi](docs/form.png) |

### Rencana perjalanan dan profil

| Rencana perjalanan | Profil penjelajah |
|---|---|
| ![Halaman perencanaan perjalanan wisata](docs/rencana.png) | ![Halaman profil penjelajah](docs/profil.png) |

### Rute perjalanan dan pencarian lokasi

| Rute perjalanan mengikuti jaringan jalan | Pencarian lokasi destinasi |
|---|---|
| ![Rute perjalanan mengikuti jaringan jalan](docs/rute-perjalanan.png) | ![Pencarian lokasi destinasi](docs/pencarian-lokasi.png) |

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

[https://github.com/Destrin27/roam-jogja](https://github.com/Destrin27/roam-jogja)

## 9. Website Aplikasi

[Roam Jogja – Explore Yogyakarta](https://roam-jogja.web.app)

Aplikasi dapat diakses secara online melalui browser menggunakan tautan tersebut.

---

Dokumentasi ini disusun untuk Produk Akhir Responsi Praktikum PGPBL 2026 Universitas Gadjah Mada.
