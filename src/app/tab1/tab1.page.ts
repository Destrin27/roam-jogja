import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController } from '@ionic/angular';
import { DataService } from '../data.service';
import { StempelService } from '../stempel.service';
import { RADIUS_STEMPEL } from '../geo';
import { SEED_WISATA } from '../seed-data';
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

  semua: Wisata[] = [];
  stamps: Record<string, number> = {};
  kategori = KATEGORI;
  filterKategori = 'semua';
  kataKunci = '';
  terpilih: Wisata | null = null;
  loading = true;
  sedangCap = false;
  radius = RADIUS_STEMPEL;
  jumlahSeed = SEED_WISATA.length;
  private berhenti?: () => void;
  private berhentiStempel?: () => void;

  ngOnInit() {
    this.berhenti = this.data.watchPoints(
      (list) => { this.semua = list; this.loading = false; },
      () => { this.loading = false; this.pesan('Data tidak bisa dimuat. Cek koneksi dan aturan database.'); }
    );
    this.berhentiStempel = this.stempel.watch((m) => (this.stamps = m));
  }

  ngOnDestroy() { this.berhenti?.(); this.berhentiStempel?.(); }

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

  rute(w: Wisata): string {
    const ll = parseKoordinat(w.coordinates);
    return ll ? `https://www.google.com/maps/dir/?api=1&destination=${ll[0]},${ll[1]}` : '#';
  }

  async cap(w: Wisata) {
    if (this.sedangCap) return;
    this.sedangCap = true;
    try {
      const r = await this.stempel.cap(w);
      await this.pesan(r.pesan);
    } catch {
      await this.pesan('Gagal mencatat kunjungan. Cek aturan database.');
    } finally {
      this.sedangCap = false;
    }
  }

  bukaPeta(w: Wisata) {
    this.terpilih = null;
    this.router.navigate(['/tabs/maps'], { queryParams: { fokus: w.key } });
  }

  ubah(w: Wisata) {
    this.terpilih = null;
    this.router.navigate(['/formwisata', w.key]);
  }

  async hapus(w: Wisata) {
    const alert = await this.alertCtrl.create({
      header: 'Hapus tempat?',
      message: `${w.name} akan dihapus dari database.`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Hapus',
          role: 'destructive',
          handler: async () => {
            try { await this.data.deletePoint(w.key!); this.terpilih = null; }
            catch { this.pesan('Gagal menghapus. Coba lagi.'); }
          },
        },
      ],
    });
    await alert.present();
  }

  async impor() {
    try {
      const n = await this.data.importDataAwal();
      this.pesan(n > 0 ? `${n} tempat ditambahkan.` : 'Semua data awal sudah ada.');
    } catch {
      this.pesan('Gagal mengimpor. Pastikan aturan database mengizinkan tulis untuk pengguna yang login.');
    }
  }

  private async pesan(message: string) {
    const t = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await t.present();
  }
}
