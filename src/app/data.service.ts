import { Injectable } from '@angular/core';
import { ref, push, onValue, remove, get, update, set, Unsubscribe } from 'firebase/database';
import { database } from './firebase.service';
import { Wisata } from './wisata.model';
import { SEED_WISATA } from './seed-data';

@Injectable({ providedIn: 'root' })
export class DataService {
  private pointsRef = ref(database, 'points');

  // Firebase menolak nilai undefined, jadi semua field dipastikan terisi
  private bersihkan(p: Wisata) {
    return {
      name: p.name,
      coordinates: p.coordinates,
      category: p.category,
      description: p.description ?? '',
      rating: p.rating ?? 0,
    };
  }

  // CREATE
  savePoint(point: Wisata) {
    return push(this.pointsRef, this.bersihkan(point));
  }

  // READ (satu data)
  async getPoint(key: string): Promise<Wisata | null> {
    const snap = await get(ref(database, `points/${key}`));
    return snap.exists() ? { ...(snap.val() as Wisata), key } : null;
  }

  // READ (realtime): callback dipanggil setiap data di Firebase berubah
  watchPoints(onData: (list: Wisata[]) => void, onError?: (e: Error) => void): Unsubscribe {
    return onValue(
      this.pointsRef,
      (snap) => {
        const val = (snap.val() || {}) as Record<string, Wisata>;
        const list = Object.entries(val)
          .map(([key, v]) => ({ ...v, key }))
          .sort((a, b) => a.name.localeCompare(b.name));
        onData(list);
      },
      (err) => onError?.(err)
    );
  }

  // UPDATE
  updatePoint(key: string, point: Wisata) {
    return update(ref(database, `points/${key}`), this.bersihkan(point));
  }

  // DELETE
  deletePoint(key: string) {
    return remove(ref(database, `points/${key}`));
  }

  // Isi database dengan data awal (tidak menduplikasi nama yang sudah ada)
  async importDataAwal(): Promise<number> {
    const snap = await get(this.pointsRef);
    const ada = new Set((Object.values(snap.val() || {}) as Wisata[]).map((w) => w.name));
    let n = 0;
    for (const w of SEED_WISATA) {
      if (!ada.has(w.name)) {
        await push(this.pointsRef, this.bersihkan(w));
        n++;
      }
    }
    return n;
  }

  // ---- STEMPEL (disimpan per pengguna: stamps/{uid}/{keyTempat} = waktu cap) ----
  watchStamps(uid: string, onData: (m: Record<string, number>) => void, onError?: (e: Error) => void): Unsubscribe {
    return onValue(
      ref(database, `stamps/${uid}`),
      (snap) => onData((snap.val() || {}) as Record<string, number>),
      (err) => onError?.(err)
    );
  }

  capStempel(uid: string, key: string) {
    return set(ref(database, `stamps/${uid}/${key}`), Date.now());
  }
}
