import { Router } from '@angular/router';
import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { AlertController, ToastController } from '@ionic/angular';
import type { ItemReorderEventDetail } from '@ionic/angular';
import { Unsubscribe } from 'firebase/database';
import { DataService, PlanData, PlanHari } from '../data.service';
import { formatJarak, jarakMeter } from '../geo';
import { PlanService } from '../plan.service';
import { RoadRoute, RoutingService } from '../routing.service';
import { StempelService } from '../stempel.service';
import { KATEGORI, KategoriId, Wisata, parseKoordinat } from '../wisata.model';

interface RouteSummaryState {
  status: 'loading' | 'ready' | 'partial' | 'error' | 'empty' | 'single';
  route?: RoadRoute;
  message?: string;
}

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  standalone: false,
})
export class Tab2Page implements OnInit, OnDestroy {
  private data = inject(DataService);
  private planService = inject(PlanService);
  private routing = inject(RoutingService);
  private stempel = inject(StempelService);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private router = inject(Router);
  private changeDetector = inject(ChangeDetectorRef);

  mode: 'mine' | 'sample' = 'mine';
  plan: PlanData = { days: [] };
  tempat: Wisata[] = [];
  stamps: Record<string, number> = {};
  kategori = KATEGORI;
  loading = true;
  modalTempatTerbuka = false;
  modalOtomatisTerbuka = false;
  hariDipilih = -1;
  kataKunciTempat = '';
  filterKategori = 'semua';
  jumlahHariOtomatis = 3;
  kategoriOtomatis: KategoriId[] = KATEGORI.map((category) => category.id);
  sedangOtomatis = false;
  routeStates: RouteSummaryState[] = [];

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

  private berhentiTempat?: Unsubscribe;
  private berhentiRencana?: Unsubscribe;
  private berhentiStempel?: Unsubscribe;
  private tempatSiap = false;
  private rencanaSiap = false;
  private routeGeneration = 0;

  ngOnInit() {
    this.berhentiTempat = this.data.watchPoints(
      (list) => {
        this.tempat = list;
        this.tempatSiap = true;
        this.perbaruiLoading();
        this.perbaruiRuteHari();
      },
      () => {
        this.tempatSiap = true;
        this.perbaruiLoading();
        this.perbaruiRuteHari();
        void this.pesan('Tempat tidak bisa dimuat. Cek koneksi.');
      }
    );
    this.berhentiRencana = this.planService.watch(
      (plan) => {
        this.plan = plan;
        this.rencanaSiap = true;
        this.perbaruiLoading();
        this.perbaruiRuteHari();
      },
      () => {
        this.rencanaSiap = true;
        this.routeGeneration++;
        this.routeStates = this.plan.days.map(() => ({
          status: 'error',
          message: 'Rencana tidak dapat dimuat untuk menghitung rute.',
        }));
        this.perbaruiLoading();
        this.changeDetector.markForCheck();
        void this.pesan('Rencana tidak bisa dimuat. Cek koneksi dan aturan database.');
      }
    );
    this.berhentiStempel = this.stempel.watch(
      (stamps) => { this.stamps = stamps; },
      () => { void this.pesan('Status kunjungan tidak bisa dimuat.'); }
    );
  }

  ngOnDestroy() {
    this.berhentiTempat?.();
    this.berhentiRencana?.();
    this.berhentiStempel?.();
  }

  private perbaruiLoading() {
    this.loading = !(this.tempatSiap && this.rencanaSiap);
  }

  private perbaruiRuteHari() {
    if (!this.tempatSiap || !this.rencanaSiap) return;
    const generation = ++this.routeGeneration;
    const days = this.plan.days.map((day) => day.placeKeys.map((key, index) => {
      const place = this.tempatDenganKey(key);
      return {
        key,
        name: place?.name ?? `Destinasi ${index + 1} tidak tersedia`,
        coordinates: place?.coordinates ?? '',
      };
    }));

    this.routeStates = days.map((stops) => {
      if (stops.length === 0) return { status: 'empty' };
      if (stops.length === 1) {
        return stops[0].coordinates
          ? { status: 'single' }
          : { status: 'error', message: 'Koordinat destinasi tidak tersedia.' };
      }
      return { status: 'loading' };
    });
    this.changeDetector.markForCheck();

    days.forEach((stops, index) => {
      if (stops.length < 2) return;
      void this.routing.calculate(stops).then((route) => {
        if (generation !== this.routeGeneration) return;
        this.routeStates[index] = {
          status: route.failedLegs === 0 ? 'ready' : route.successfulLegs > 0 ? 'partial' : 'error',
          route,
        };
        this.changeDetector.markForCheck();
      }).catch((error: unknown) => {
        if (generation !== this.routeGeneration) return;
        this.routeStates[index] = {
          status: 'error',
          message: error instanceof Error ? error.message : 'Rute tidak dapat dihitung.',
        };
        this.changeDetector.markForCheck();
      });
    });
  }

  routeState(index: number): RouteSummaryState {
    return this.routeStates[index] ?? { status: 'empty' };
  }

  estimasiRute(route: RoadRoute): string {
    return this.waktuTampilan(Math.ceil(route.durationSeconds / 60));
  }

  ringkasan(hari: PlanHari) {
    return this.planService.ringkasanHari(hari, this.tempat, this.stamps);
  }

  jarakTampilan(jarak: number): string {
    return formatJarak(jarak);
  }

  waktuTampilan(menit: number): string {
    if (menit < 60) return `${menit} menit berkendara`;
    const jam = Math.floor(menit / 60);
    const sisa = menit % 60;
    return sisa ? `${jam} j ${sisa} m berkendara` : `${jam} jam berkendara`;
  }

  tempatDenganKey(key: string): Wisata | undefined {
    return this.tempat.find((place) => place.key === key);
  }

  fotoRencana(place: Wisata): string {
    return place.cover || `/assets/img/${place.category}.jpg`;
  }

  fotoContoh(name: string): string {
    const place = this.tempat.find((item) => this.namaNormal(item.name) === this.namaNormal(name));
    return place?.cover || `/assets/img/${place?.category ?? 'budaya'}.jpg`;
  }

  get tempatTersaring(): Wisata[] {
    const query = this.kataKunciTempat.trim().toLowerCase();
    return this.tempat.filter((place) =>
      (this.filterKategori === 'semua' || place.category === this.filterKategori) &&
      (!query || place.name.toLowerCase().includes(query) || (place.description || '').toLowerCase().includes(query))
    );
  }

  sudahDiHari(key: string): boolean {
    return this.plan.days[this.hariDipilih]?.placeKeys.includes(key) ?? false;
  }

  async tambahkanTempat(key: string) {
    try {
      await this.planService.tambahTempat(this.hariDipilih, key);
      await this.pesan('Tempat ditambahkan ke hari ini.');
    } catch {
      await this.pesan('Tempat gagal ditambahkan ke rencana. Coba lagi.');
    }
  }

  async tambahHari() {
    try {
      await this.planService.tambahHari();
    } catch {
      await this.pesan('Hari baru gagal disimpan. Coba lagi.');
    }
  }

  async hapusHari(index: number) {
    const alert = await this.alertCtrl.create({
      message: `Hapus Hari ${index + 1} beserta semua tempatnya?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Hapus hari',
          role: 'destructive',
          handler: async () => {
            try {
              await this.planService.hapusHari(index);
            } catch {
              await this.pesan('Hari gagal dihapus. Coba lagi.');
            }
          },
        },
      ],
    });
    await alert.present();
  }

  async hapusTempat(hari: number, key: string) {
    try {
      await this.planService.hapusTempat(hari, key);
    } catch {
      await this.pesan('Tempat gagal dihapus dari rencana. Coba lagi.');
    }
  }

  async lihatPeta(hari: PlanHari, index: number) {
    if (index < 0 || hari.placeKeys.length === 0) {
      await this.pesan('Tambahkan setidaknya satu destinasi untuk membuka peta rencana.');
      return;
    }
    try {
      const openedMap = await this.router.navigate(['/tabs/maps']);
      if (!openedMap) {
        await this.pesan('Peta tidak dapat dibuka. Coba lagi.');
        return;
      }
      const openedRoute = await this.router.navigate(['/tabs/maps'], {
        queryParams: { ruteHari: index, rute: null },
      });
      if (!openedRoute) await this.pesan('Rute hari ini tidak dapat dibuka. Coba lagi.');
    } catch {
      await this.pesan('Peta tidak dapat dibuka. Coba lagi.');
    }
  }

  async urutkanTempat(event: CustomEvent<ItemReorderEventDetail>, hari: number) {
    const { from, to, complete } = event.detail;
    if (to < 0) {
      complete(false);
      return;
    }
    try {
      await this.planService.urutkan(hari, from, to);
      complete();
    } catch {
      complete(false);
      await this.pesan('Urutan tempat gagal disimpan. Coba lagi.');
    }
  }

  bukaTambahTempat(hari: number) {
    this.hariDipilih = hari;
    this.kataKunciTempat = '';
    this.filterKategori = 'semua';
    this.modalTempatTerbuka = true;
  }

  async salinContoh(index: number) {
    const contoh = this.rencana[index];
    if (!contoh) return;
    const keys = contoh.tempat
      .map((sample) => this.tempat.find((place) => this.namaNormal(place.name) === this.namaNormal(sample.nama))?.key)
      .filter((key): key is string => !!key);
    if (keys.length === 0) {
      await this.pesan('Tidak ada tempat pada contoh ini yang ditemukan di daftar lokasi.');
      return;
    }
    const uniqueKeys = [...new Set(keys)];
    try {
      await this.planService.tambahHari(uniqueKeys);
      await this.pesan(`${uniqueKeys.length} tempat disalin ke rencana baru.`);
      this.mode = 'mine';
    } catch {
      await this.pesan('Contoh rencana gagal disalin. Coba lagi.');
    }
  }

  bukaBuatOtomatis() {
    this.modalOtomatisTerbuka = true;
  }

  toggleKategoriOtomatis(category: KategoriId) {
    this.kategoriOtomatis = this.kategoriOtomatis.includes(category)
      ? this.kategoriOtomatis.filter((id) => id !== category)
      : [...this.kategoriOtomatis, category];
  }

  async buatRencanaOtomatis() {
    if (this.kategoriOtomatis.length === 0) {
      await this.pesan('Pilih setidaknya satu kategori.');
      return;
    }

    this.modalOtomatisTerbuka = false;
    if (this.plan.days.length === 0) {
      await this.susunRencanaOtomatis();
      return;
    }

    const alert = await this.alertCtrl.create({
      message: 'Rencana saat ini akan ditimpa. Lanjutkan?',
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Ya, timpa',
          role: 'destructive',
          handler: async () => this.susunRencanaOtomatis(),
        },
      ],
    });
    await alert.present();
  }

  private async susunRencanaOtomatis() {
    this.sedangOtomatis = true;
    const categories = new Set(this.kategoriOtomatis);
    const candidates = this.tempat.filter(
      (place) => !!place.key && categories.has(place.category) && !!parseKoordinat(place.coordinates)
    );
    if (candidates.length === 0) {
      this.sedangOtomatis = false;
      await this.pesan('Tidak ada tempat yang cocok dengan kategori pilihan.');
      return;
    }

    try {
      const position = await this.posisiPengguna();
      const ordered = this.nearestNeighbor(candidates, position);
      const jumlahHari = Math.min(Math.max(1, this.jumlahHariOtomatis), 3);
      const days: PlanHari[] = [];
      let cursor = 0;
      const dasarPerHari = Math.floor(ordered.length / jumlahHari);
      const sisa = ordered.length % jumlahHari;

      for (let index = 0; index < jumlahHari; index++) {
        const jumlah = dasarPerHari + (index < sisa ? 1 : 0);
        const group = ordered.slice(cursor, cursor + jumlah);
        cursor += jumlah;
        const start = index === 0 ? position : null;
        const route = this.nearestNeighbor(group, start);
        const placeKeys = route.map((place) => place.key).filter((key): key is string => !!key);
        days.push({ placeKeys });
      }

      await this.planService.aturRencana(days);
      this.mode = 'mine';
      await this.pesan('Rencana otomatis berhasil dibuat.');
    } catch {
      await this.pesan('Rencana otomatis gagal disimpan. Coba lagi.');
    } finally {
      this.sedangOtomatis = false;
    }
  }

  private nearestNeighbor(
    places: Wisata[],
    start: [number, number] | null
  ): Wisata[] {
    const remaining = [...places];
    const ordered: Wisata[] = [];
    let current = start ?? (remaining[0] ? parseKoordinat(remaining[0].coordinates) : null);

    while (remaining.length > 0) {
      let closestIndex = 0;
      let closestDistance = Number.POSITIVE_INFINITY;
      if (current) {
        const from = current;
        remaining.forEach((place, index) => {
          const point = parseKoordinat(place.coordinates);
          if (!point) return;
          const distance = jarakMeter(from, point);
          if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = index;
          }
        });
      }
      const [next] = remaining.splice(closestIndex, 1);
      ordered.push(next);
      current = parseKoordinat(next.coordinates) ?? current;
    }

    return ordered;
  }

  private posisiPengguna(): Promise<[number, number] | null> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (position) => resolve([position.coords.latitude, position.coords.longitude]),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  private namaNormal(name: string): string {
    return name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
  }

  private async pesan(message: string) {
    const toast = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await toast.present();
  }
}
