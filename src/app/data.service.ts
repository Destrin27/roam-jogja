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

interface LokasiTempat {
  source: 'default' | 'user';
  uid?: string;
  placeKey: string;
}

@Injectable({ providedIn: 'root' })
export class DataService {
  private bersihkan(p: Wisata) {
    return {
      name: p.name,
      coordinates: p.coordinates,
      category: p.category,
      description: p.description ?? '',
      rating: p.rating ?? 0,
    };
  }

  private identitas(source: 'default' | 'user', placeKey: string, uid?: string): string {
    return source === 'default'
      ? `default:${placeKey}`
      : `user:${encodeURIComponent(uid!)}:${placeKey}`;
  }

  private lokasi(key: string): LokasiTempat | null {
    if (key.startsWith('default:')) {
      const placeKey = key.slice('default:'.length);
      return placeKey ? { source: 'default', placeKey } : null;
    }
    if (key.startsWith('user:')) {
      const remainder = key.slice('user:'.length);
      const separator = remainder.indexOf(':');
      if (separator <= 0 || !remainder.slice(separator + 1)) return null;
      try {
        return {
          source: 'user',
          uid: decodeURIComponent(remainder.slice(0, separator)),
          placeKey: remainder.slice(separator + 1),
        };
      } catch {
        return null;
      }
    }
    return null;
  }

  private pathPoint(location: LokasiTempat): string {
    return location.source === 'default'
      ? `points/default/${location.placeKey}`
      : `points/users/${location.uid}/${location.placeKey}`;
  }

  private pathFoto(location: LokasiTempat): string {
    return location.source === 'default'
      ? `photos/default/${location.placeKey}`
      : `photos/users/${location.uid}/${location.placeKey}`;
  }

  private dariSnapshot(value: Record<string, Wisata>, source: 'default' | 'user', uid?: string): Wisata[] {
    return Object.entries(value).map(([placeKey, place]) => ({
      ...place,
      key: this.identitas(source, placeKey, uid),
      source,
      ...(uid ? { ownerUid: uid } : {}),
    }));
  }

  private seedDefault(): Wisata[] {
    return SEED_WISATA.map((place) => {
      const slug = place.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const placeKey = `seed-${slug}`;
      return { ...place, key: this.identitas('default', placeKey), source: 'default' };
    });
  }

  canManagePoint(place: Wisata): boolean {
    const uid = auth.currentUser?.uid;
    return place.source === 'user' && !!uid && place.ownerUid === uid;
  }

  private ownedLocation(key: string): LokasiTempat {
    const location = this.lokasi(key);
    if (!location || location.source !== 'user' || !auth.currentUser?.uid ||
        location.uid !== auth.currentUser.uid) {
      throw new Error('Destinasi bukan milik akun yang sedang login.');
    }
    return location;
  }

  // CREATE
  async savePoint(point: Wisata): Promise<{ key: string }> {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error('Pengguna belum login.');
    const pointRef = push(ref(database, `points/users/${uid}`));
    if (!pointRef.key) throw new Error('ID tempat tidak dapat dibuat.');
    await set(pointRef, this.bersihkan(point));
    return { key: this.identitas('user', pointRef.key, uid) };
  }

  // READ (satu data)
  async getPoint(key: string): Promise<Wisata | null> {
    const location = this.lokasi(key);
    if (!location) return null;
    if (location.source === 'user' && location.uid !== auth.currentUser?.uid) return null;
    const snap = await get(ref(database, this.pathPoint(location)));
    if (snap.exists()) {
      return {
        ...(snap.val() as Wisata),
        key,
        source: location.source,
        ...(location.uid ? { ownerUid: location.uid } : {}),
      };
    }
    if (location.source !== 'default') return null;

    const defaults = await get(ref(database, 'points/default'));
    if (defaults.exists()) return null;
    return this.seedDefault().find((place) => place.key === key) ?? null;
  }

  // READ (realtime): callback dipanggil setiap data di Firebase berubah
  watchPoints(onData: (list: Wisata[]) => void, onError?: (e: Error) => void): Unsubscribe {
    const uid = auth.currentUser?.uid;
    if (!uid) {
      onError?.(new Error('Pengguna belum login.'));
      return () => undefined;
    }

    let defaults: Wisata[] | null = null;
    let personal: Wisata[] | null = null;
    const emit = () => {
      if (!defaults || !personal) return;
      const combined = (defaults.length ? defaults : this.seedDefault()).concat(personal);
      onData(combined.sort((a, b) => a.name.localeCompare(b.name)));
    };
    const stopDefaults = onValue(
      ref(database, 'points/default'),
      (snap) => {
        const values = (snap.val() || {}) as Record<string, Wisata>;
        defaults = this.dariSnapshot(values, 'default');
        emit();
      },
      (error) => onError?.(error)
    );
    const stopPersonal = onValue(
      ref(database, `points/users/${uid}`),
      (snap) => {
        const values = (snap.val() || {}) as Record<string, Wisata>;
        personal = this.dariSnapshot(values, 'user', uid);
        emit();
      },
      (error) => onError?.(error)
    );
    return () => {
      stopDefaults();
      stopPersonal();
    };
  }

  // UPDATE
  updatePoint(key: string, point: Wisata) {
    const location = this.ownedLocation(key);
    return update(ref(database, this.pathPoint(location)), this.bersihkan(point));
  }

  // DELETE
  deletePoint(key: string) {
    const location = this.ownedLocation(key);
    return update(ref(database), {
      [this.pathPoint(location)]: null,
      [this.pathFoto(location)]: null,
    });
  }

  watchPhotos(place: Wisata, onData: (photos: FotoTempat[]) => void, onError?: (e: Error) => void): Unsubscribe {
    const location = place.key ? this.lokasi(place.key) : null;
    if (!location || (location.source === 'user' && location.uid !== auth.currentUser?.uid)) {
      onError?.(new Error('Foto destinasi tidak dapat diakses.'));
      return () => undefined;
    }
    return onValue(
      ref(database, this.pathFoto(location)),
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
    const location = this.ownedLocation(placeKey);
    const photoRef = push(ref(database, this.pathFoto(location)));
    if (!photoRef.key) throw new Error('ID foto tidak dapat dibuat.');
    const photo: FotoData = { data, caption: caption.trim(), uid, createdAt: Date.now() };
    await set(photoRef, photo);
    return { ...photo, photoId: photoRef.key };
  }

  updatePhotoCaption(placeKey: string, photoId: string, caption: string) {
    const location = this.ownedLocation(placeKey);
    return update(ref(database, `${this.pathFoto(location)}/${photoId}`), { caption: caption.trim() });
  }

  deletePhoto(placeKey: string, photoId: string) {
    const location = this.ownedLocation(placeKey);
    return remove(ref(database, `${this.pathFoto(location)}/${photoId}`));
  }

  setCover(placeKey: string, cover: string | null) {
    const location = this.ownedLocation(placeKey);
    const coverRef = ref(database, `${this.pathPoint(location)}/cover`);
    return cover ? set(coverRef, cover) : remove(coverRef);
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
