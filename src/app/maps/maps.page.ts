import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import * as L from 'leaflet';
import { DataService } from '../data.service';
import { buatPin } from '../pin';
import { StempelService } from '../stempel.service';
import { KATEGORI, Wisata, getKategori, parseKoordinat } from '../wisata.model';

@Component({
  selector: 'app-maps',
  templateUrl: './maps.page.html',
  styleUrls: ['./maps.page.scss'],
  standalone: false,
})
export class MapsPage implements OnDestroy {
  private data = inject(DataService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private stempel = inject(StempelService);

  kategori = KATEGORI;
  filter = 'semua';

  private map?: L.Map;
  private lapisan = L.layerGroup();
  private lapisanPosisi = L.layerGroup();
  private markers = new Map<string, L.Marker>();
  private daftar: Wisata[] = [];
  private fokusTertunda: string | null = null;
  private berhenti?: () => void;
  private berhentiStempel?: () => void;
  private stamps: Record<string, number> = {};

  // Halaman tab di-cache oleh Ionic, jadi peta dibuat sekali lalu ukurannya disegarkan tiap masuk
  ionViewDidEnter() {
    if (!this.map) this.buatPeta();
    setTimeout(() => this.map?.invalidateSize(), 150);

    const fokus = this.route.snapshot.queryParamMap.get('fokus');
    if (fokus) this.fokusKe(fokus);
  }

  ngOnDestroy() {
    this.berhenti?.();
    this.berhentiStempel?.();
    this.map?.remove();
  }

  private buatPeta() {
    this.map = L.map('peta', { zoomControl: false }).setView([-7.7956, 110.3695], 14);

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    });
    const esri = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Esri World Imagery' }
    );
    osm.addTo(this.map);
    L.control.layers({ 'Peta jalan': osm, 'Citra satelit': esri }).addTo(this.map);
    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    L.control.scale({ position: 'bottomright', metric: true, imperial: false, maxWidth: 100 }).addTo(this.map);
    this.lapisan.addTo(this.map);
    this.lapisanPosisi.addTo(this.map);

    this.berhenti = this.data.watchPoints((list) => {
      this.daftar = list;
      this.gambar();
    });
    this.berhentiStempel = this.stempel.watch((m) => {
      this.stamps = m;
      this.gambar();
    });
  }

  setFilter(id: string) {
    this.filter = id;
    this.gambar();
  }

  private gambar() {
    this.lapisan.clearLayers();
    this.markers.clear();
    for (const w of this.daftar) {
      if (this.filter !== 'semua' && w.category !== this.filter) continue;
      const ll = parseKoordinat(w.coordinates);
      if (!ll || !w.key) continue;
      const m = L.marker(ll, { icon: buatPin(getKategori(w.category).warna, !!this.stamps[w.key]), title: w.name });
      m.bindPopup(this.buatPopup(w, ll), { minWidth: 180 });
      m.addTo(this.lapisan);
      this.markers.set(w.key, m);
    }
    if (this.fokusTertunda) this.fokusKe(this.fokusTertunda);
  }

  // Popup dibuat dengan DOM + textContent (bukan string HTML) supaya aman dari isi data yang berbahaya
  private buatPopup(w: Wisata, ll: [number, number]): HTMLElement {
    const box = document.createElement('div');
    box.className = 'popup-wisata';

    const nama = document.createElement('strong');
    nama.textContent = w.name;
    const info = document.createElement('p');
    info.textContent = getKategori(w.category).label;
    const koordinat = document.createElement('p');
    koordinat.className = 'koordinat';
    koordinat.textContent = `${ll[0].toFixed(5)}, ${ll[1].toFixed(5)}`;

    const aksi = document.createElement('div');
    aksi.className = 'aksi';

    const rute = document.createElement('a');
    rute.textContent = 'Rute';
    rute.target = '_blank';
    rute.rel = 'noopener';
    rute.href = `https://www.google.com/maps/dir/?api=1&destination=${ll[0]},${ll[1]}`;

    const cap = document.createElement('button');
    cap.className = 'stempel';
    if (this.stamps[w.key!]) {
      cap.textContent = 'Sudah dikunjungi';
      cap.disabled = true;
    } else {
      cap.textContent = 'Catat kunjungan';
      cap.onclick = () => this.cap(w);
    }

    const ubah = document.createElement('button');
    ubah.textContent = 'Ubah';
    ubah.onclick = () => this.router.navigate(['/formwisata', w.key]);

    const hapus = document.createElement('button');
    hapus.textContent = 'Hapus';
    hapus.className = 'hapus';
    hapus.onclick = () => this.konfirmasiHapus(w);

    aksi.append(cap, rute, ubah, hapus);
    box.append(nama, info, koordinat, aksi);
    return box;
  }

  private fokusKe(key: string) {
    if (this.filter !== 'semua') { this.filter = 'semua'; this.gambar(); return; }
    const m = this.markers.get(key);
    if (!m) { this.fokusTertunda = key; return; } // data Firebase belum datang
    this.fokusTertunda = null;
    this.map?.flyTo(m.getLatLng(), 17);
    setTimeout(() => m.openPopup(), 600);
  }

  private async cap(w: Wisata) {
    try {
      const r = await this.stempel.cap(w);
      if (r.ok) this.map?.closePopup();
      await this.pesan(r.pesan);
    } catch {
      await this.pesan('Gagal mencatat kunjungan. Cek aturan database.');
    }
  }

  async konfirmasiHapus(w: Wisata) {
    const alert = await this.alertCtrl.create({
      header: 'Hapus tempat?',
      message: `${w.name} akan dihapus dari database.`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Hapus',
          role: 'destructive',
          handler: async () => {
            try { await this.data.deletePoint(w.key!); this.map?.closePopup(); }
            catch { this.pesan('Gagal menghapus. Coba lagi.'); }
          },
        },
      ],
    });
    await alert.present();
  }

  cariPosisi() {
    if (!navigator.geolocation) { this.pesan('Perangkat ini tidak mendukung lokasi.'); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
        this.lapisanPosisi.clearLayers();
        L.circle(ll, { radius: pos.coords.accuracy, color: '#20364d', weight: 1, fillOpacity: 0.12 }).addTo(this.lapisanPosisi);
        L.circleMarker(ll, { radius: 7, color: '#fff', weight: 2, fillColor: '#20364d', fillOpacity: 1 }).addTo(this.lapisanPosisi);
        this.map?.flyTo(ll, 16);
      },
      () => this.pesan('Lokasi tidak bisa diakses. Cek izin lokasi di perangkat.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  private async pesan(message: string) {
    const t = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await t.present();
  }
}
