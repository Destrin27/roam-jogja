/// <reference types="leaflet.markercluster" />

import { ChangeDetectorRef, Component, NgZone, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import * as L from 'leaflet';
import 'leaflet.markercluster';
import { Subscription } from 'rxjs';
import { DataService, FotoTempat } from '../data.service';
import { formatJarak, jarakMeter } from '../geo';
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
  private zone = inject(NgZone);
  private changeDetector = inject(ChangeDetectorRef);

  kategori = KATEGORI;
  filter = 'semua';
  terpilih: Wisata | null = null;
  fotoTempat: FotoTempat[] = [];
  fotoLayarPenuh: FotoTempat | null = null;

  private map?: L.Map;
  private lapisan = L.markerClusterGroup({
    maxClusterRadius: 44,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
  });
  private lapisanPosisi = L.layerGroup();
  private lapisanRute = L.layerGroup();
  private markers = new Map<string, L.Marker>();
  private daftar: Wisata[] = [];
  placesFiltered: Wisata[] = [];
  private posisiPengguna: [number, number] | null = null;
  posisiStatus: 'idle' | 'loading' | 'ready' | 'error' = 'idle';
  detailClosing = false;
  private detailCloseTimer?: ReturnType<typeof setTimeout>;
  private detailClosePromise?: Promise<void>;
  private resolveDetailClose?: () => void;
  private fokusTertunda: string | null = null;
  private berhenti?: () => void;
  private berhentiStempel?: () => void;
  private berhentiFoto?: () => void;
  private berhentiRute?: Subscription;
  private stamps: Record<string, number> = {};
  private ruteKeys: string[] = [];
  private fitRuteTertunda = false;
  private petaAktif = false;

  // Halaman tab di-cache oleh Ionic, jadi peta hanya dibuat saat pertama kali masuk.
  ionViewDidEnter() {
    this.petaAktif = true;
    if (!this.map) {
      this.buatPeta();
      requestAnimationFrame(() => this.map?.invalidateSize());
      this.cariPosisi(false);
    }

    const fokus = this.route.snapshot.queryParamMap.get('fokus');
    if (fokus) this.fokusKe(fokus);
    if (!this.berhentiRute) {
      this.berhentiRute = this.route.queryParamMap.subscribe((params) => {
        this.jalankanDiAngular(() => this.setRute(params.get('rute')));
      });
    } else {
      this.setRute(this.route.snapshot.queryParamMap.get('rute'));
    }
  }

  ionViewWillLeave() {
    this.petaAktif = false;
    this.lapisanRute.clearLayers();
  }

  ngOnDestroy() {
    this.berhenti?.();
    this.berhentiStempel?.();
    this.berhentiFoto?.();
    this.berhentiRute?.unsubscribe();
    if (this.detailCloseTimer) clearTimeout(this.detailCloseTimer);
    this.resolveDetailClose?.();
    this.lapisanRute.clearLayers();
    this.lapisanRute.remove();
    this.map?.remove();
  }

  private buatPeta() {
    const batasDiy = L.latLngBounds([[-8.25, 109.85], [-7.45, 110.95]]);
    this.map = L.map('peta', {
      zoomControl: false,
      attributionControl: false,
      maxBounds: batasDiy,
      maxBoundsViscosity: 0.8,
      minZoom: 10,
      maxZoom: 20,
    }).setView([-7.7956, 110.3695], 14);

    const esriStreet = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '&copy; Esri, OSM',
        maxZoom: 19,
      }
    );
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; Esri, OSM',
      maxZoom: 19,
    });
    const esri = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: '&copy; Esri, OSM', maxZoom: 19 }
    );

    esriStreet.addTo(this.map);
    L.control.layers(
      { 'Peta jalan': esriStreet, OpenStreetMap: osm, 'Citra satelit': esri },
      undefined,
      { collapsed: true, position: 'topright' }
    ).addTo(this.map);
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(this.map);
    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    L.control.scale({ position: 'bottomleft', metric: true, imperial: false, maxWidth: 100 }).addTo(this.map);
    this.lapisan.addTo(this.map);
    this.lapisanPosisi.addTo(this.map);
    this.lapisanRute.addTo(this.map);
    this.map.on('click', () => this.jalankanDiAngular(() => this.tutupDetail()));

    this.berhenti = this.data.watchPoints((list) => {
      this.jalankanDiAngular(() => {
        this.daftar = list;
        if (this.terpilih) {
          const updated = list.find((w) => w.key === this.terpilih?.key);
          if (updated) this.terpilih = updated;
          else this.tutupDetail();
        }
        this.perbaruiDaftarFilter();
        this.gambar();
      });
    });
    this.berhentiStempel = this.stempel.watch((m) => {
      this.jalankanDiAngular(() => {
        this.stamps = m;
        this.gambar();
      });
    });
  }

  setFilter(id: string) {
    this.filter = id;
    if (this.terpilih && id !== 'semua' && this.terpilih.category !== id) this.tutupDetail();
    this.perbaruiDaftarFilter();
    this.gambar();
  }

  private perbaruiDaftarFilter() {
    this.placesFiltered = this.daftar.filter((w) =>
      (this.filter === 'semua' || w.category === this.filter) &&
      !!w.key &&
      !!parseKoordinat(w.coordinates)
    );
    console.log('[MapsPage] tempat hasil filter:', this.placesFiltered.length);
  }

  private jalankanDiAngular(action: () => void) {
    this.zone.run(() => {
      action();
      this.changeDetector.detectChanges();
    });
  }

  private gambar() {
    this.lapisan.clearLayers();
    this.markers.clear();
    for (const w of this.placesFiltered) {
      const ll = parseKoordinat(w.coordinates);
      if (!ll || !w.key) continue;
      const selected = this.terpilih?.key === w.key;
      const marker = L.marker(ll, {
        icon: buatPin(getKategori(w.category).warna, !!this.stamps[w.key], selected, w.category),
        title: w.name,
        bubblingMouseEvents: false,
      });
      marker.on('click', () => this.jalankanDiAngular(() => this.pilih(w)));
      marker.addTo(this.lapisan);
      this.markers.set(w.key, marker);
    }
    this.gambarRute();
    if (this.fokusTertunda) this.fokusKe(this.fokusTertunda);
  }

  private setRute(value: string | null) {
    this.ruteKeys = value ? value.split(',').map((key) => key.trim()).filter(Boolean) : [];
    this.fitRuteTertunda = this.ruteKeys.length > 0;
    this.gambarRute();
  }

  private gambarRute() {
    this.lapisanRute.clearLayers();
    if (!this.petaAktif || !this.map || this.ruteKeys.length === 0) {
      this.fitRuteTertunda = false;
      return;
    }

    const stops = this.ruteKeys
      .map((key) => this.daftar.find((place) => place.key === key))
      .filter((place): place is Wisata => !!place)
      .map((place) => ({ place, koordinat: parseKoordinat(place.coordinates) }))
      .filter((stop): stop is { place: Wisata; koordinat: [number, number] } => !!stop.koordinat);
    if (stops.length === 0) return;

    const coordinates = stops.map((stop) => stop.koordinat);
    if (coordinates.length > 1) {
      L.polyline(coordinates, {
        color: '#B5452E',
        weight: 4,
        opacity: 0.88,
        lineJoin: 'round',
      }).addTo(this.lapisanRute);
    }
    stops.forEach((stop, index) => {
      const number = index + 1;
      const icon = L.divIcon({
        className: '',
        html: `<span style="display:grid;width:30px;height:30px;place-items:center;border:2px solid #fff;border-radius:50%;background:#B5452E;color:#fff;font-size:13px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,.35)">${number}</span>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      L.marker(stop.koordinat, {
        icon,
        title: `Pemberhentian ${number}: ${stop.place.name}`,
        keyboard: true,
        bubblingMouseEvents: false,
      }).addTo(this.lapisanRute);
    });

    if (this.fitRuteTertunda) {
      this.map.fitBounds(L.latLngBounds(coordinates).pad(0.15), { maxZoom: 16 });
      this.fitRuteTertunda = false;
    }
  }

  kategoriMeta(category: string) {
    return getKategori(category);
  }

  sudahDikunjungi(w: Wisata): boolean {
    return !!(w.key && this.stamps[w.key]);
  }

  pilih(w: Wisata) {
    if (!w.key) return;
    if (this.detailClosePromise) return;
    if (this.terpilih?.key !== w.key) {
      this.berhentiFoto?.();
      this.fotoTempat = [];
      this.fotoLayarPenuh = null;
      this.berhentiFoto = this.data.watchPhotos(
        w.key,
        (photos) => this.jalankanDiAngular(() => { this.fotoTempat = photos; }),
        () => this.pesan('Foto tempat tidak dapat dimuat.')
      );
    }
    this.terpilih = w;
    this.perbaruiIkonPin();
    this.invalidateAfterDetailChange();
    const marker = this.markers.get(w.key);
    const map = this.map;
    if (marker && map) {
      marker.setZIndexOffset(1000);
      map.flyTo(marker.getLatLng(), Math.max(map.getZoom(), 16), { duration: 0.8 });
    }
  }

  private perbaruiIkonPin() {
    for (const [key, marker] of this.markers) {
      const w = this.daftar.find((place) => place.key === key);
      if (!w) continue;
      const selected = this.terpilih?.key === key;
      marker.setIcon(buatPin(getKategori(w.category).warna, !!this.stamps[key], selected, w.category));
      marker.setZIndexOffset(selected ? 1000 : 0);
    }
  }

  tutupDetail(): Promise<void> {
    if (this.detailClosePromise) return this.detailClosePromise;
    if (!this.terpilih) return Promise.resolve();

    this.detailClosing = true;
    this.detailClosePromise = new Promise((resolve) => {
      this.resolveDetailClose = resolve;
    });
    this.detailCloseTimer = setTimeout(() => {
      this.jalankanDiAngular(() => {
        this.terpilih = null;
        this.detailClosing = false;
        this.detailCloseTimer = undefined;
        this.berhentiFoto?.();
        this.berhentiFoto = undefined;
        this.fotoTempat = [];
        this.fotoLayarPenuh = null;
        this.perbaruiIkonPin();
        this.invalidateAfterDetailChange();
        this.resolveDetailClose?.();
        this.resolveDetailClose = undefined;
        this.detailClosePromise = undefined;
      });
    }, 200);
    return this.detailClosePromise;
  }

  lihatFoto(photo: FotoTempat) {
    this.fotoLayarPenuh = photo;
  }

  async tambahFoto(w: Wisata) {
    await this.tutupDetail();
    if (w.key) await this.router.navigate(['/formwisata', w.key]);
  }

  async ubah(w: Wisata) {
    await this.tutupDetail();
    if (w.key) await this.router.navigate(['/formwisata', w.key]);
  }

  bukaRute(w: Wisata, event: MouseEvent) {
    event.preventDefault();
    const url = this.rute(w);
    if (url === '#') return;
    window.open(url, '_blank', 'noopener,noreferrer');
    void this.tutupDetail();
  }

  private invalidateAfterDetailChange() {
    requestAnimationFrame(() => {
      const container = document.getElementById('peta')?.parentElement;
      const card = container?.querySelector<HTMLElement>('.detail-sheet');
      if (container && card && this.terpilih) {
        container.style.setProperty('--tinggi-kartu', `${card.getBoundingClientRect().height}px`);
      } else {
        container?.style.removeProperty('--tinggi-kartu');
      }
      this.map?.invalidateSize({ pan: false });
    });
  }

  jarakKe(w: Wisata): string | null {
    const tujuan = parseKoordinat(w.coordinates);
    if (!this.posisiPengguna || !tujuan) return null;
    return formatJarak(jarakMeter(this.posisiPengguna, tujuan));
  }

  jarakTampilan(w: Wisata): string {
    const jarak = this.jarakKe(w);
    if (jarak) return `Jarak ${jarak}`;
    if (this.posisiStatus === 'loading') return 'Mengambil lokasi...';
    if (this.posisiStatus === 'error') return 'Lokasi tidak tersedia';
    return 'Jarak —';
  }

  rute(w: Wisata): string {
    const ll = parseKoordinat(w.coordinates);
    return ll ? `https://www.google.com/maps/dir/?api=1&destination=${ll[0]},${ll[1]}` : '#';
  }

  private fokusKe(key: string) {
    if (this.filter !== 'semua') {
      this.fokusTertunda = key;
      this.filter = 'semua';
      this.perbaruiDaftarFilter();
      this.gambar();
      return;
    }
    const marker = this.markers.get(key);
    if (!marker) {
      this.fokusTertunda = key;
      return;
    }
    this.fokusTertunda = null;
    const w = this.daftar.find((place) => place.key === key);
    if (w) this.pilih(w);
  }

  async cap(w: Wisata) {
    try {
      const r = await this.stempel.cap(w);
      if (r.ok) await this.tutupDetail();
      await this.pesan(r.pesan);
    } catch {
      await this.pesan('Gagal mencatat kunjungan. Cek aturan database.');
    }
  }

  async konfirmasiBatal(w: Wisata) {
    const alert = await this.alertCtrl.create({
      message: `Batalkan kunjungan ke ${w.name}?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Ya, batalkan',
          role: 'destructive',
          handler: async () => {
            try {
              const r = await this.stempel.batal(w);
              await this.pesan(r.pesan);
            } catch {
              await this.pesan('Gagal membatalkan kunjungan. Coba lagi.');
            }
          },
        },
      ],
    });
    await alert.present();
  }

  async konfirmasiHapus(w: Wisata) {
    const alert = await this.alertCtrl.create({
      header: 'Hapus tempat?',
      message: `${w.name} akan dihapus dari database.`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        { text: 'Hapus', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') return;

    await this.tutupDetail();
    try {
      await this.data.deletePoint(w.key!);
      await this.pesan(`${w.name} dihapus.`);
    } catch {
      await this.pesan('Gagal menghapus. Coba lagi.');
    }
  }

  cariPosisi(fokus = true) {
    if (!navigator.geolocation) {
      this.posisiStatus = 'error';
      this.pesan('Perangkat ini tidak mendukung lokasi.');
      return;
    }
    this.posisiStatus = 'loading';
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        this.jalankanDiAngular(() => {
          const ll = L.latLng(pos.coords.latitude, pos.coords.longitude);
          this.posisiPengguna = [pos.coords.latitude, pos.coords.longitude];
          this.posisiStatus = 'ready';
          this.lapisanPosisi.clearLayers();
          const styles = getComputedStyle(document.documentElement);
          const primary = styles.getPropertyValue('--app-primary').trim();
          const surface = styles.getPropertyValue('--app-surface').trim();
          L.circle(ll, {
            radius: pos.coords.accuracy,
            color: primary,
            weight: 1,
            fillColor: primary,
            fillOpacity: 0.08,
          }).addTo(this.lapisanPosisi);
          L.circleMarker(ll, {
            radius: 7,
            color: surface,
            weight: 2,
            fillColor: primary,
            fillOpacity: 1,
            className: 'user-location-point',
          }).addTo(this.lapisanPosisi);
          if (fokus) this.map?.flyTo(ll, 16, { duration: 0.8 });
        });
      },
      () => {
        this.jalankanDiAngular(() => {
          this.posisiStatus = 'error';
        });
        this.pesan('Lokasi tidak bisa diakses. Cek izin lokasi di perangkat.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  private async pesan(message: string) {
    const toast = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await toast.present();
  }
}
