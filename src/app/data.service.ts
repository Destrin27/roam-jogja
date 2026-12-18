import { Injectable } from '@angular/core';
import { ref, push, onValue, remove, get, update, set, Unsubscribe } from 'firebase/database';
import { auth, database } from './firebase.service';
import { Wisata } from './wisata.model';
import { SEED_WISATA } from './seed-data';

export interface PlanHari {
  placeKeys: string[];
}

export interface PlanData {
  days: PlanHari[];
}

export interface ProfilData {
  nama: string;
  asal: string;
  status: string;
  instansi: string;
  bio: string;
  updatedAt: number;
}

export type ProfilInput = Omit<ProfilData, 'updatedAt'>;

export interface FotoData {
  data: string;
  caption: string;
  uid: string;
  createdAt: number;
}

export interface FotoTempat extends FotoData {
  photoId: string;
}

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
    const pointRef = push(this.pointsRef);
    return set(pointRef, this.bersihkan(point)).then(() => pointRef);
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
    return update(ref(database), {
      [`points/${key}`]: null,
      [`photos/${key}`]: null,
    });
  }

  watchPhotos(placeKey: string, onData: (photos: FotoTempat[]) => void, onError?: (e: Error) => void): Unsubscribe {
    return onValue(
      ref(database, `photos/${placeKey}`),
      (snap) => {
        const values = (snap.val() || {}) as Record<string, FotoData>;
        const photos = Object.entries(values)
          .map(([photoId, photo]) => ({ ...photo, photoId }))
          .sort((a, b) => a.createdAt - b.createdAt);
        onData(photos);
      },
      (err) => onError?.(err)
    );
  }

  async savePhoto(placeKey: string, data: string, caption: string): Promise<FotoTempat> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Pengguna belum login.');
    if (data.length >= 400000) throw new Error('Ukuran data foto melewati batas.');

    const photoRef = push(ref(database, `photos/${placeKey}`));
    if (!photoRef.key) throw new Error('ID foto tidak dapat dibuat.');
    const photo: FotoData = { data, caption: caption.trim(), uid, createdAt: Date.now() };
    await set(photoRef, photo);
    return { ...photo, photoId: photoRef.key };
  }

  updatePhotoCaption(placeKey: string, photoId: string, caption: string) {
    return update(ref(database, `photos/${placeKey}/${photoId}`), { caption: caption.trim() });
  }

  deletePhoto(placeKey: string, photoId: string) {
    return remove(ref(database, `photos/${placeKey}/${photoId}`));
  }

  setCover(placeKey: string, cover: string | null) {
    const coverRef = ref(database, `points/${placeKey}/cover`);
    return cover ? set(coverRef, cover) : remove(coverRef);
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

  hapusStempel(uid: string, key: string) {
    return remove(ref(database, `stamps/${uid}/${key}`));
  }

  resetStempel(uid: string) {
    return remove(ref(database, `stamps/${uid}`));
  }

  watchPlan(uid: string, cb: (plan: PlanData) => void, onError?: (e: Error) => void): Unsubscribe {
    return onValue(
      ref(database, `plans/${uid}`),
      (snap) => {
        const value = snap.val() as Partial<PlanData> | null;
        const days = Array.isArray(value?.days)
          ? value.days.map((day) => ({
              placeKeys: Array.isArray(day?.placeKeys)
                ? day.placeKeys.filter((key): key is string => typeof key === 'string')
                : [],
            }))
          : [];
        cb({ days });
      },
      (err) => onError?.(err)
    );
  }

  savePlan(uid: string, plan: PlanData) {
    return set(ref(database, `plans/${uid}`), plan);
  }

  watchProfile(uid: string, cb: (profile: ProfilData | null) => void, onError?: (e: Error) => void): Unsubscribe {
    return onValue(
      ref(database, `profiles/${uid}`),
      (snap) => cb(snap.exists() ? snap.val() as ProfilData : null),
      (err) => onError?.(err)
    );
  }

  saveProfile(uid: string, data: ProfilInput) {
    const profile: ProfilData = { ...data, updatedAt: Date.now() };
    return set(ref(database, `profiles/${uid}`), profile).then(() => profile);
  }
}
