import { ChangeDetectorRef, Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { Subscription } from 'rxjs';
import { DataService, FotoTempat } from '../data.service';
import { StempelService } from '../stempel.service';
import { RADIUS_STEMPEL } from '../geo';
import { KATEGORI, Wisata, getKategori, pangkat, parseKoordinat } from '../wisata.model';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  standalone: false,
})
export class Tab1Page implements OnInit, OnDestroy {
  private data = inject(DataService);
  private stempel = inject(StempelService);
  private router = inject(Router);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private changeDetector = inject(ChangeDetectorRef);

  semua: Wisata[] = [];
  stamps: Record<string, number> = {};
  kategori = KATEGORI;
  filterKategori = 'semua';
  kataKunci = '';
  terpilih: Wisata | null = null;
  detailOpen = false;
  fotoTempat: FotoTempat[] = [];
  fotoLayarPenuh: FotoTempat | null = null;
  loading = true;
  sedangCap = false;
  radius = RADIUS_STEMPEL;
  private berhenti?: () => void;
  private berhentiStempel?: () => void;
  private berhentiFoto?: () => void;
  private berhentiAdminRole?: Subscription;
  private detailDismissPromise?: Promise<void>;
  private resolveDetailDismiss?: () => void;

  ngOnInit() {
    this.berhentiAdminRole = this.data.adminRole$.subscribe(() => this.changeDetector.markForCheck());
    this.berhenti = this.data.watchPoints(
      (list) => {
        this.semua = list;
        this.loading = false;
        this.changeDetector.markForCheck();
      },
      () => {
        this.loading = false;
        this.changeDetector.markForCheck();
        this.pesan('Data tidak bisa dimuat. Cek koneksi dan aturan database.');
      }
    );
    this.berhentiStempel = this.stempel.watch((m) => {
      this.stamps = m;
      this.changeDetector.markForCheck();
    });
  }

  ngOnDestroy() {
    this.berhenti?.();
    this.berhentiStempel?.();
    this.berhentiFoto?.();
    this.berhentiAdminRole?.unsubscribe();
  }

  bukaDetail(w: Wisata) {
    this.berhentiFoto?.();
    this.berhentiFoto = undefined;
    this.fotoTempat = [];
    this.terpilih = w;
    this.detailOpen = true;
    if (w.key) {
      this.berhentiFoto = this.data.watchPhotos(
        w,
        (photos) => {
          this.fotoTempat = photos;
          this.changeDetector.markForCheck();
        },
        () => { void this.pesan('Foto tempat tidak dapat dimuat.'); }
      );
    }
  }

  tutupDetail() {
    this.detailOpen = false;
    this.terpilih = null;
    this.berhentiFoto?.();
    this.berhentiFoto = undefined;
    this.fotoTempat = [];
    this.fotoLayarPenuh = null;
    this.resolveDetailDismiss?.();
    this.resolveDetailDismiss = undefined;
    this.detailDismissPromise = undefined;
  }

  private tutupDetailDanTunggu(): Promise<void> {
    if (this.detailDismissPromise) return this.detailDismissPromise;
    if (!this.detailOpen) return Promise.resolve();

    this.detailDismissPromise = new Promise((resolve) => {
      this.resolveDetailDismiss = resolve;
    });
    this.detailOpen = false;
    this.changeDetector.markForCheck();
    return this.detailDismissPromise;
  }

  lihatFoto(photo: FotoTempat) {
    this.fotoLayarPenuh = photo;
  }

  get hasil(): Wisata[] {
    const q = this.kataKunci.trim().toLowerCase();
    return this.semua.filter(
      (w) =>
        (this.filterKategori === 'semua' || w.category === this.filterKategori) &&
        (!q || w.name.toLowerCase().includes(q) || (w.description || '').toLowerCase().includes(q))
    );
  }

  sudah(w: Wisata): boolean { return !!(w.key && this.stamps[w.key]); }
  get jumlahDicap(): number { return this.semua.filter((w) => this.sudah(w)).length; }
  get persen(): number { return this.semua.length ? Math.round((this.jumlahDicap / this.semua.length) * 100) : 0; }
  get pangkat(): string { return pangkat(this.jumlahDicap, this.semua.length); }

  tanggal(w: Wisata): string {
    const t = w.key ? this.stamps[w.key] : 0;
    return t ? new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  }

  warna(k: string) { return getKategori(k).warna; }
  ikon(k: string) { return getKategori(k).ikon; }
  label(k: string) { return getKategori(k).label; }
  canManage(w: Wisata): boolean { return this.data.canManagePoint(w); }

  rute(w: Wisata): string {
    const ll = parseKoordinat(w.coordinates);
    return ll ? `https://www.google.com/maps/dir/?api=1&destination=${ll[0]},${ll[1]}` : '#';
  }

  async cap(w: Wisata) {
    if (this.sedangCap) return;
    this.sedangCap = true;
    try {
      const r = await this.stempel.cap(w);
      if (r.ok) await this.tutupDetailDanTunggu();
      await this.pesan(r.pesan);
    } catch {
      await this.pesan('Gagal mencatat kunjungan. Cek aturan database.');
    } finally {
      this.sedangCap = false;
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

  async bukaPeta(w: Wisata) {
    await this.tutupDetailDanTunggu();
    await this.router.navigate(['/tabs/maps'], { queryParams: { fokus: w.key } });
  }

  async ubah(w: Wisata) {
    if (!this.data.canManagePoint(w)) return;
    await this.tutupDetailDanTunggu();
    await this.router.navigate(['/formwisata', w.key], { queryParams: { returnTo: 'jelajah' } });
  }

  async tambahFoto(w: Wisata) {
    if (!this.data.canManagePoint(w)) return;
    await this.tutupDetailDanTunggu();
    await this.router.navigate(['/formwisata', w.key], { queryParams: { returnTo: 'jelajah' } });
  }

  bukaRute(w: Wisata, event: MouseEvent) {
    event.preventDefault();
    const url = this.rute(w);
    if (url === '#') return;
    window.open(url, '_blank', 'noopener,noreferrer');
    void this.tutupDetailDanTunggu();
  }

  async hapus(w: Wisata) {
    if (!this.data.canManagePoint(w)) return;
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

    await this.tutupDetailDanTunggu();
    try {
      await this.data.deletePoint(w.key!);
      await this.pesan(`${w.name} dihapus.`);
    } catch {
      await this.pesan('Gagal menghapus. Coba lagi.');
    }
  }

  private async pesan(message: string) {
    const t = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await t.present();
  }
}
