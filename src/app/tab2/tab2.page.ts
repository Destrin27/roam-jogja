import { Component } from '@angular/core';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false,
})
export class Tab2Page {
  // Usulan rute 3 hari (konten statis, boleh kamu ubah sesuai versimu sendiri)
  rencana = [
    {
      hari: 'Hari 1', judul: 'Poros pusat kota',
      tempat: [
        { nama: 'Tugu Yogyakarta', catatan: 'Mulai dari utara, lalu jalan kaki ke selatan.' },
        { nama: 'Jalan Malioboro', catatan: 'Belanja oleh-oleh dan jajan.' },
        { nama: 'Pasar Beringharjo', catatan: 'Cari batik dan jajanan pasar.' },
        { nama: 'Museum Benteng Vredeburg', catatan: 'Sejarah masa kolonial.' },
        { nama: 'Titik Nol Kilometer', catatan: 'Duduk santai di akhir hari.' },
      ],
    },
    {
      hari: 'Hari 2', judul: 'Keraton dan sekitarnya',
      tempat: [
        { nama: 'Keraton Yogyakarta', catatan: 'Pusat tradisi dan budaya Jawa.' },
        { nama: 'Museum Sonobudoyo', catatan: 'Koleksi wayang, keris, dan topeng.' },
        { nama: 'Taman Sari', catatan: 'Kolam pemandian dan lorong bawah tanah.' },
        { nama: 'Alun-Alun Kidul', catatan: 'Sore hari, coba masangin.' },
      ],
    },
    {
      hari: 'Hari 3', judul: 'Belajar dan jajan',
      tempat: [
        { nama: 'Taman Pintar', catatan: 'Peraga sains yang bisa dicoba langsung.' },
        { nama: 'Kebun Binatang Gembira Loka', catatan: 'Cocok untuk keluarga.' },
        { nama: 'Kotagede', catatan: 'Kota lama dan kerajinan perak.' },
        { nama: 'Prawirotaman', catatan: 'Makan malam di kafe atau restoran.' },
      ],
    },
  ];
}
