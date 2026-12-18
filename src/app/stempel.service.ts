import { Injectable, inject } from '@angular/core';
import { Unsubscribe } from 'firebase/database';
import { AuthService } from './auth.service';
import { DataService } from './data.service';
import { PengaturanService } from './pengaturan.service';
import { RADIUS_STEMPEL, formatJarak, jarakMeter } from './geo';
import { Wisata, parseKoordinat } from './wisata.model';

@Injectable({ providedIn: 'root' })
export class StempelService {
  private data = inject(DataService);
  private auth = inject(AuthService);
  private pengaturan = inject(PengaturanService);

  // key tempat -> waktu cap (ms)
  watch(cb: (m: Record<string, number>) => void, onError?: (e: Error) => void): Unsubscribe | undefined {
    const uid = this.auth.currentUser?.uid;
    return uid ? this.data.watchStamps(uid, cb, onError) : undefined;
  }

  private posisi(): Promise<[number, number]> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) { reject(new Error('tidak didukung')); return; }
      navigator.geolocation.getCurrentPosition(
        (p) => resolve([p.coords.latitude, p.coords.longitude]),
        reject,
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  // Catat kunjungan: hanya berhasil jika pengguna berada dalam radius tempat (kecuali mode demo)
  async cap(w: Wisata): Promise<{ ok: boolean; pesan: string }> {
    const uid = this.auth.currentUser?.uid;
    const tujuan = parseKoordinat(w.coordinates);
    if (!uid || !w.key || !tujuan) return { ok: false, pesan: 'Data tempat tidak valid.' };

    if (!this.pengaturan.modeDemo) {
      let sekarang: [number, number];
      try {
        sekarang = await this.posisi();
      } catch {
        return { ok: false, pesan: 'Lokasi tidak bisa diakses. Aktifkan izin lokasi di perangkat.' };
      }
      const jarak = jarakMeter(sekarang, tujuan);
      if (jarak > RADIUS_STEMPEL) {
        return { ok: false, pesan: `Kamu masih ${formatJarak(jarak)} dari ${w.name}. Dekati sampai radius ${RADIUS_STEMPEL} m.` };
      }
    }
    await this.data.capStempel(uid, w.key);
    return { ok: true, pesan: `Stempel ${w.name} didapat!` };
  }

  async batal(w: Wisata): Promise<{ ok: boolean; pesan: string }> {
    const uid = this.auth.currentUser?.uid;
    if (!uid || !w.key) return { ok: false, pesan: 'Data tempat tidak valid.' };

    await this.data.hapusStempel(uid, w.key);
    return { ok: true, pesan: `Kunjungan ke ${w.name} dibatalkan.` };
  }

  resetSemua(): Promise<void> {
    const uid = this.auth.currentUser?.uid;
    if (!uid) throw new Error('Pengguna belum login.');
    return this.data.resetStempel(uid);
  }
}
