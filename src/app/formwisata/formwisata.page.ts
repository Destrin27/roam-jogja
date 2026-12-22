import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AlertController, NavController } from '@ionic/angular';
import { Unsubscribe } from 'firebase/database';
import { Subscription } from 'rxjs';
import * as L from 'leaflet';
import { DataService, FotoTempat } from '../data.service';
import { GeocodingService, LocationSearchResult } from '../geocoding.service';
import { buatPin } from '../pin';
import { compressCoverPhoto, compressPhoto } from '../photo-utils';
import { KATEGORI, Wisata, getKategori, parseKoordinat } from '../wisata.model';

interface FotoDraft {
  draftId: string;
  photoId?: string;
  data: string;
  caption: string;
}

@Component({
  selector: 'app-formwisata',
  templateUrl: './formwisata.page.html',
  styleUrls: ['./formwisata.page.scss'],
  standalone: false,
})
export class FormwisataPage implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private navCtrl = inject(NavController);
  private alertCtrl = inject(AlertController);
  private data = inject(DataService);
  private geocoding = inject(GeocodingService);
  private changeDetector = inject(ChangeDetectorRef);

  key = '';
  kategori = KATEGORI;
  form: Wisata = { name: '', coordinates: '', category: 'budaya', description: '', address: '', rating: 0 };
  formReady = false;
  isAdmin = false;
  defaultCollection = false;
  locationQuery = '';
  locationResults: LocationSearchResult[] = [];
  locationLoading = false;
  locationError = '';
  selectedLocationLabel = '';
  photos: FotoDraft[] = [];
  currentCover: string | null = null;
  coverNeedsSave = false;
  processingCover = false;
  processingPhotos = false;

  private map?: L.Map;
  private marker?: L.Marker;
  private locationTimer?: ReturnType<typeof setTimeout>;
  private locationController?: AbortController;
  private locationRequest = 0;
  private stopPhotos?: Unsubscribe;
  private stopAdminRole?: Subscription;
  private originalPhotoIds = new Set<string>();
  private originalCaptions = new Map<string, string>();
  private removedPhotoIds = new Set<string>();
  private nextDraftId = 0;

  get edit() { return !!this.key; }
  get latitude(): string { return parseKoordinat(this.form.coordinates)?.[0].toFixed(6) ?? ''; }
  get longitude(): string { return parseKoordinat(this.form.coordinates)?.[1].toFixed(6) ?? ''; }

  ngOnInit() {
    this.stopAdminRole = this.data.adminRole$.subscribe((isAdmin) => {
      this.isAdmin = isAdmin;
      if (!isAdmin) this.defaultCollection = false;
      this.changeDetector.markForCheck();
    });
  }

  async ionViewDidEnter() {
    this.batalkanPencarian();
    this.stopPhotos?.();
    this.stopPhotos = undefined;
    this.photos = [];
    this.currentCover = null;
    this.coverNeedsSave = false;
    this.processingCover = false;
    this.originalPhotoIds.clear();
    this.originalCaptions.clear();
    this.removedPhotoIds.clear();
    this.formReady = false;
    this.defaultCollection = false;
    this.locationQuery = '';
    this.locationResults = [];
    this.locationLoading = false;
    this.locationError = '';
    this.selectedLocationLabel = '';
    this.key = this.route.snapshot.paramMap.get('key') || '';
    let awal: [number, number] = [-7.7956, 110.3695]; // pusat Kota Yogyakarta

    if (this.key) {
      try {
        const p = await this.data.getPoint(this.key);
        if (!p || !(await this.data.canManagePointAsync(p))) {
          await this.pesan('Destinasi bawaan atau destinasi akun lain tidak dapat diubah.');
          await this.navCtrl.navigateBack(
            this.route.snapshot.queryParamMap.get('returnTo') === 'jelajah' ? '/tabs/tab1' : '/tabs/maps'
          );
          return;
        }
        this.form = { ...p, address: p.address ?? '', rating: p.rating ?? 0 };
        this.currentCover = p.cover ?? null;
        awal = parseKoordinat(p.coordinates) ?? awal;
      } catch {
        await this.pesan('Data tidak bisa dimuat.');
        return;
      }
      this.stopPhotos = this.data.watchPhotos(
        this.form,
        (photos) => this.muatFoto(photos),
        () => { void this.pesan('Foto tempat tidak dapat dimuat.'); }
      );
    } else {
      this.form = { name: '', coordinates: '', category: 'budaya', description: '', address: '', rating: 0 };
      this.setKoordinat(L.latLng(awal[0], awal[1]));
    }
    this.formReady = true;
    this.buatPeta(awal);
  }

  ngOnDestroy() {
    this.batalkanPencarian();
    this.stopPhotos?.();
    this.stopAdminRole?.unsubscribe();
    this.map?.remove();
  }

  cariLokasi(event: CustomEvent<{ value?: string | null }>) {
    const query = event.detail.value?.trim() ?? '';
    this.batalkanPencarian();
    const request = this.locationRequest;
    this.locationQuery = query;
    this.locationResults = [];
    this.locationError = '';
    this.locationLoading = false;
    this.selectedLocationLabel = '';
    this.form.address = '';
    this.changeDetector.markForCheck();
    if (query.length < 3) return;

    this.locationLoading = true;
    this.locationTimer = setTimeout(() => {
      this.locationTimer = undefined;
      void this.muatHasilLokasi(query, request);
    }, 550);
    this.changeDetector.markForCheck();
  }

  private async muatHasilLokasi(query: string, request: number) {
    const controller = new AbortController();
    this.locationController = controller;
    try {
      const results = await this.geocoding.search(query, controller.signal);
      if (request !== this.locationRequest) return;
      this.locationResults = results;
      if (results.length === 0) this.locationError = 'Lokasi tidak ditemukan. Coba nama atau alamat lain.';
    } catch (error) {
      if (controller.signal.aborted || request !== this.locationRequest) return;
      this.locationError = error instanceof Error ? error.message : 'Pencarian lokasi gagal. Coba lagi.';
    } finally {
      if (request === this.locationRequest) {
        this.locationLoading = false;
        this.locationController = undefined;
        this.changeDetector.markForCheck();
      }
    }
  }

  pilihLokasi(result: LocationSearchResult) {
    this.batalkanPencarian();
    this.locationQuery = result.name;
    this.locationResults = [];
    this.locationLoading = false;
    this.locationError = '';
    const [lat, lng] = result.coordinates;
    const point = L.latLng(lat, lng);
    this.marker?.setLatLng(point);
    this.setKoordinat(point, true);
    this.form.address = result.address;
    this.selectedLocationLabel = result.address ? `${result.name} · ${result.address}` : result.name;
    this.map?.flyTo(point, 17, { duration: 0.7 });
    this.changeDetector.markForCheck();
  }

  private batalkanPencarian() {
    this.locationRequest++;
    if (this.locationTimer) clearTimeout(this.locationTimer);
    this.locationTimer = undefined;
    this.locationController?.abort();
    this.locationController = undefined;
  }

  private muatFoto(records: FotoTempat[]) {
    const matchedPending = new Set<FotoDraft>();
    this.originalPhotoIds = new Set(records.map((photo) => photo.photoId));
    this.originalCaptions = new Map(records.map((photo) => [photo.photoId, photo.caption]));
    const loaded: FotoDraft[] = records
      .filter((photo) => !this.removedPhotoIds.has(photo.photoId))
      .map((photo) => {
        const existing = this.photos.find((item) => item.photoId === photo.photoId) ??
          this.photos.find((item) => !item.photoId && !matchedPending.has(item) && item.data === photo.data);
        if (existing && !existing.photoId) matchedPending.add(existing);
        return {
          draftId: existing?.draftId ?? photo.photoId,
          photoId: photo.photoId,
          data: photo.data,
          caption: existing?.caption ?? photo.caption,
        };
      });
    const pending = this.photos.filter((photo) => !photo.photoId && !matchedPending.has(photo));
    this.photos = loaded.concat(pending);
    this.changeDetector.markForCheck();
  }

  async pilihSampul(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.processingCover = true;
    try {
      this.currentCover = await compressCoverPhoto(file);
      this.coverNeedsSave = true;
    } catch (error) {
      await this.pesan(error instanceof Error ? error.message : 'Foto sampul gagal diproses.');
    } finally {
      this.processingCover = false;
      this.changeDetector.markForCheck();
    }
  }

  hapusSampul() {
    this.currentCover = null;
    this.coverNeedsSave = true;
  }

  async pilihFoto(event: Event) {
    const input = event.target as HTMLInputElement;
    const selected = Array.from(input.files ?? []);
    input.value = '';
    const available = Math.max(0, 6 - this.photos.length);
    if (selected.length > available) {
      await this.pesan('Maksimal 6 foto untuk setiap tempat.');
    }
    const errors: string[] = [];
    this.processingPhotos = true;
    try {
      for (const file of selected.slice(0, available)) {
        try {
          const data = await compressPhoto(file);
          const draftId = `draft-${Date.now()}-${this.nextDraftId++}`;
          this.photos = [...this.photos, { draftId, data, caption: '' }];
        } catch (error) {
          errors.push(`${file.name}: ${error instanceof Error ? error.message : 'gagal diproses.'}`);
        }
      }
    } finally {
      this.processingPhotos = false;
      this.changeDetector.markForCheck();
    }
    if (errors.length) await this.pesan(errors.join('\n'));
  }

  hapusFoto(photo: FotoDraft) {
    this.photos = this.photos.filter((item) => item.draftId !== photo.draftId);
    if (photo.photoId) this.removedPhotoIds.add(photo.photoId);
  }

  private async simpanFotoTempat(placeKey: string) {
    const presentIds = new Set(this.photos.map((photo) => photo.photoId).filter((id): id is string => !!id));
    for (const photoId of this.originalPhotoIds) {
      if (!presentIds.has(photoId)) {
        await this.data.deletePhoto(placeKey, photoId);
        this.originalPhotoIds.delete(photoId);
        this.removedPhotoIds.delete(photoId);
      }
    }

    for (const photo of this.photos) {
      if (photo.photoId) {
        const oldCaption = this.originalCaptions.get(photo.photoId);
        if (oldCaption !== photo.caption) {
          await this.data.updatePhotoCaption(placeKey, photo.photoId, photo.caption);
          this.originalCaptions.set(photo.photoId, photo.caption);
        }
      } else {
        const saved = await this.data.savePhoto(placeKey, photo.data, photo.caption);
        photo.photoId = saved.photoId;
        this.originalPhotoIds.add(saved.photoId);
        this.originalCaptions.set(saved.photoId, saved.caption);
      }
    }

    if (this.coverNeedsSave) {
      await this.data.setCover(placeKey, this.currentCover);
      this.coverNeedsSave = false;
    }
  }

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

  private setKoordinat(ll: L.LatLng, dariPencarian = false) {
    this.form.coordinates = `${ll.lat.toFixed(6)},${ll.lng.toFixed(6)}`;
    if (!dariPencarian) {
      this.selectedLocationLabel = '';
      this.form.address = '';
    }
    this.changeDetector.markForCheck();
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
      address: (this.form.address || '').trim(),
      rating: Number(this.form.rating) || 0,
    };
    try {
      if (this.key) {
        await this.data.updatePoint(this.key, payload);
      } else {
        const saved = this.defaultCollection
          ? await this.data.saveDefaultPoint(payload)
          : await this.data.savePoint(payload);
        if (!saved.key) throw new Error('ID tempat tidak dapat dibuat.');
        this.key = saved.key;
      }
      await this.simpanFotoTempat(this.key);
      const tujuan = this.route.snapshot.queryParamMap.get('returnTo') === 'jelajah'
        ? '/tabs/tab1'
        : '/tabs/maps';
      this.navCtrl.navigateBack(tujuan);
    } catch (error) {
      await this.pesan('Gagal menyimpan: ' + (error instanceof Error ? error.message : 'coba lagi'));
    }
  }

  private async pesan(message: string) {
    const a = await this.alertCtrl.create({ header: 'Perhatian', message, buttons: ['OK'] });
    await a.present();
  }
}
