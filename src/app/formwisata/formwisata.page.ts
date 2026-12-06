import { Component, OnDestroy, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertController, NavController } from '@ionic/angular';
import * as L from 'leaflet';
import { DataService } from '../data.service';
import { buatPin } from '../pin';
import { KATEGORI, Wisata, getKategori, parseKoordinat } from '../wisata.model';

@Component({
  selector: 'app-formwisata',
  templateUrl: './formwisata.page.html',
  styleUrls: ['./formwisata.page.scss'],
  standalone: false,
})
export class FormwisataPage implements OnDestroy {
  private route = inject(ActivatedRoute);
  private navCtrl = inject(NavController);
  private alertCtrl = inject(AlertController);
  private data = inject(DataService);

  key = '';
  kategori = KATEGORI;
  form: Wisata = { name: '', coordinates: '', category: 'budaya', description: '', rating: 0 };

  private map?: L.Map;
  private marker?: L.Marker;

  get edit() { return !!this.key; }

  async ionViewDidEnter() {
    this.key = this.route.snapshot.paramMap.get('key') || '';
    let awal: [number, number] = [-7.7956, 110.3695]; // pusat Kota Yogyakarta

    if (this.key) {
      try {
        const p = await this.data.getPoint(this.key);
        if (p) {
          this.form = { ...p, rating: p.rating ?? 0 };
          awal = parseKoordinat(p.coordinates) ?? awal;
        }
      } catch {
        await this.pesan('Data tidak bisa dimuat.');
      }
    } else {
      this.setKoordinat(L.latLng(awal[0], awal[1]));
    }
    this.buatPeta(awal);
  }

  ngOnDestroy() { this.map?.remove(); }

  private buatPeta(awal: [number, number]) {
    this.map = L.map('petaform').setView(awal, 16);
    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    });
    const esri = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Esri World Imagery' }
    );
    osm.addTo(this.map);
    L.control.layers({ 'Peta jalan': osm, 'Citra satelit': esri }).addTo(this.map);

    this.marker = L.marker(awal, { draggable: true, icon: buatPin(getKategori(this.form.category).warna) }).addTo(this.map);
    this.marker.on('dragend', () => this.setKoordinat(this.marker!.getLatLng()));
    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.marker!.setLatLng(e.latlng);
      this.setKoordinat(e.latlng);
    });
    setTimeout(() => this.map?.invalidateSize(), 200);
  }

  private setKoordinat(ll: L.LatLng) {
    this.form.coordinates = `${ll.lat.toFixed(6)},${ll.lng.toFixed(6)}`;
  }

  ubahWarnaPin() {
    this.marker?.setIcon(buatPin(getKategori(this.form.category).warna));
  }

  async simpan() {
    const nama = this.form.name.trim();
    if (!nama) { await this.pesan('Nama tempat wajib diisi.'); return; }
    if (!parseKoordinat(this.form.coordinates)) { await this.pesan('Pilih lokasi di peta dulu.'); return; }

    const payload: Wisata = {
      name: nama,
      coordinates: this.form.coordinates,
      category: this.form.category,
      description: (this.form.description || '').trim(),
      rating: Number(this.form.rating) || 0,
    };
    try {
      if (this.key) await this.data.updatePoint(this.key, payload);
      else await this.data.savePoint(payload);
      this.navCtrl.navigateBack('/tabs/maps');
    } catch (e: any) {
      await this.pesan('Gagal menyimpan: ' + (e?.message ?? 'coba lagi'));
    }
  }

  private async pesan(message: string) {
    const a = await this.alertCtrl.create({ header: 'Perhatian', message, buttons: ['OK'] });
    await a.present();
  }
}
