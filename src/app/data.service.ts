import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { getIdTokenResult, onIdTokenChanged } from 'firebase/auth';
import { ref, push, onValue, remove, get, update, set, runTransaction, Unsubscribe } from 'firebase/database';
import { hasConfiguredAdminAccess } from './admin-identity';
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
  private adminUid: string | null = null;
  private adminRole = new BehaviorSubject(false);
  readonly adminRole$ = this.adminRole.asObservable();

  constructor() {
    onIdTokenChanged(auth, (user) => {
      this.adminUid = null;
      this.adminRole.next(false);
      if (!user?.emailVerified) return;

      const uid = user.uid;
      void getIdTokenResult(user).then(
        (token) => {
          if (auth.currentUser?.uid !== uid) return;
          this.adminUid = hasConfiguredAdminAccess(user.email, user.emailVerified, token.claims) ? uid : null;
          this.adminRole.next(this.adminUid !== null);
        },
        (error: unknown) => {
          if (auth.currentUser?.uid !== uid) return;
          this.adminUid = null;
          this.adminRole.next(false);
          console.error('Klaim admin Firebase tidak dapat diverifikasi.', error);
        }
      );
    });
  }

  private verifiedUser() {
    const user = auth.currentUser;
    if (!user || !user.emailVerified) {
      throw new Error('Masuk dengan akun yang emailnya sudah diverifikasi.');
    }
    return user;
  }

  private verifyUid(uid: string): void {
    if (this.verifiedUser().uid !== uid) {
      throw new Error('Data hanya dapat diakses oleh akun pemiliknya.');
    }
  }

  private bersihkan(p: Wisata) {
    return {
      name: p.name,
      coordinates: p.coordinates,
      category: p.category,
      description: p.description ?? '',
      address: p.address ?? '',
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

  private async verifikasiAdmin(): Promise<string> {
    const user = this.verifiedUser();
    const token = await getIdTokenResult(user, true);
    if (!hasConfiguredAdminAccess(user.email, user.emailVerified, token.claims)) {
      throw new Error('Akses admin tidak diizinkan.');
    }
    this.adminUid = user.uid;
    this.adminRole.next(true);
    return user.uid;
  }

  private async pastikanSeedDefaultTersimpan(): Promise<void> {
    const nilaiSeed = Object.fromEntries(
      this.seedDefault().map((place) => {
        const location = this.lokasi(place.key!);
        if (!location) throw new Error('Kunci destinasi bawaan tidak valid.');
        return [location.placeKey, this.bersihkan(place)];
      })
    );
    await runTransaction(ref(database, 'points/default'), (current) => current ?? nilaiSeed, {
      applyLocally: false,
    });
    await set(ref(database, 'points/defaultMeta/initialized'), true);
  }

  canManagePoint(place: Wisata): boolean {
    const user = auth.currentUser;
    const uid = user?.emailVerified ? user.uid : undefined;
    const location = place.key ? this.lokasi(place.key) : null;
    if (!uid || !location) return false;
    return location.source === 'user' ? location.uid === uid : this.adminUid === uid;
  }

  async canManagePointAsync(place: Wisata): Promise<boolean> {
    const user = auth.currentUser;
    if (!user?.emailVerified) return false;
    const location = place.key ? this.lokasi(place.key) : null;
    if (!location) return false;
    const uid = user.uid;
    if (location.source === 'user') return location.uid === uid;
    const token = await getIdTokenResult(user, true);
    const isAdmin = hasConfiguredAdminAccess(user.email, user.emailVerified, token.claims);
    if (auth.currentUser?.uid === uid) {
      this.adminUid = isAdmin ? uid : null;
      this.adminRole.next(isAdmin);
    }
    return isAdmin;
  }

  private ownedLocation(key: string): LokasiTempat {
    const location = this.lokasi(key);
    const user = this.verifiedUser();
    if (!location || location.source !== 'user' || location.uid !== user.uid) {
      throw new Error('Destinasi bukan milik akun yang sedang login.');
    }
    return location;
  }

  private async managedLocation(key: string): Promise<LokasiTempat> {
    const location = this.lokasi(key);
    if (!location) throw new Error('Kunci destinasi tidak valid.');
    if (location.source === 'user') return this.ownedLocation(key);
    await this.verifikasiAdmin();
    return location;
  }

  // CREATE
  async savePoint(point: Wisata): Promise<{ key: string }> {
    const uid = this.verifiedUser().uid;
    const pointRef = push(ref(database, `points/users/${uid}`));
    if (!pointRef.key) throw new Error('ID tempat tidak dapat dibuat.');
    await set(pointRef, this.bersihkan(point));
    return { key: this.identitas('user', pointRef.key, uid) };
  }

  async saveDefaultPoint(point: Wisata): Promise<{ key: string }> {
    await this.verifikasiAdmin();
    await this.pastikanSeedDefaultTersimpan();
    const pointRef = push(ref(database, 'points/default'));
    if (!pointRef.key) throw new Error('ID tempat tidak dapat dibuat.');
    await set(pointRef, this.bersihkan(point));
    return { key: this.identitas('default', pointRef.key) };
  }

  // READ (satu data)
  async getPoint(key: string): Promise<Wisata | null> {
    const user = this.verifiedUser();
    const location = this.lokasi(key);
    if (!location) return null;
    if (location.source === 'user' && location.uid !== user.uid) return null;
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
    const initialized = await get(ref(database, 'points/defaultMeta/initialized'));
    if (initialized.val() === true) return null;
    return this.seedDefault().find((place) => place.key === key) ?? null;
  }

  // READ (realtime): callback dipanggil setiap data di Firebase berubah
  watchPoints(onData: (list: Wisata[]) => void, onError?: (e: Error) => void): Unsubscribe {
    let uid: string;
    try {
      uid = this.verifiedUser().uid;
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Akun tidak dapat diverifikasi.'));
      return () => undefined;
    }

    let defaults: Wisata[] | null = null;
    let personal: Wisata[] | null = null;
    let defaultsInitialized: boolean | null = null;
    const emit = () => {
      if (!defaults || !personal || defaultsInitialized === null) return;
      const defaultPlaces = defaults.length || defaultsInitialized ? defaults : this.seedDefault();
      const combined = defaultPlaces.concat(personal);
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
    const stopDefaultMetadata = onValue(
      ref(database, 'points/defaultMeta/initialized'),
      (snap) => {
        defaultsInitialized = snap.val() === true;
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
      stopDefaultMetadata();
      stopPersonal();
    };
  }

  // UPDATE
  async updatePoint(key: string, point: Wisata) {
    const location = await this.managedLocation(key);
    if (location.source === 'default') await this.pastikanSeedDefaultTersimpan();
    return update(ref(database, this.pathPoint(location)), this.bersihkan(point));
  }

  // DELETE
  async deletePoint(key: string) {
    const location = await this.managedLocation(key);
    if (location.source === 'default') await this.pastikanSeedDefaultTersimpan();
    return update(ref(database), {
      [this.pathPoint(location)]: null,
      [this.pathFoto(location)]: null,
    });
  }

  watchPhotos(place: Wisata, onData: (photos: FotoTempat[]) => void, onError?: (e: Error) => void): Unsubscribe {
    const location = place.key ? this.lokasi(place.key) : null;
    const user = auth.currentUser;
    if (!user?.emailVerified || !location || (location.source === 'user' && location.uid !== user.uid)) {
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
    const uid = this.verifiedUser().uid;
    if (data.length >= 400000) throw new Error('Ukuran data foto melewati batas.');
    const location = await this.managedLocation(placeKey);
    const photoRef = push(ref(database, this.pathFoto(location)));
    if (!photoRef.key) throw new Error('ID foto tidak dapat dibuat.');
    const photo: FotoData = { data, caption: caption.trim(), uid, createdAt: Date.now() };
    await set(photoRef, photo);
    return { ...photo, photoId: photoRef.key };
  }

  async updatePhotoCaption(placeKey: string, photoId: string, caption: string) {
    const location = await this.managedLocation(placeKey);
    return update(ref(database, `${this.pathFoto(location)}/${photoId}`), { caption: caption.trim() });
  }

  async deletePhoto(placeKey: string, photoId: string) {
    const location = await this.managedLocation(placeKey);
    return remove(ref(database, `${this.pathFoto(location)}/${photoId}`));
  }

  async setCover(placeKey: string, cover: string | null) {
    const location = await this.managedLocation(placeKey);
    const coverRef = ref(database, `${this.pathPoint(location)}/cover`);
    return cover ? set(coverRef, cover) : remove(coverRef);
  }

  // ---- STEMPEL (disimpan per pengguna: stamps/{uid}/{keyTempat} = waktu cap) ----
  watchStamps(uid: string, onData: (m: Record<string, number>) => void, onError?: (e: Error) => void): Unsubscribe {
    try {
      this.verifyUid(uid);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Akun tidak dapat diverifikasi.'));
      return () => undefined;
    }
    return onValue(
      ref(database, `stamps/${uid}`),
      (snap) => onData((snap.val() || {}) as Record<string, number>),
      (err) => onError?.(err)
    );
  }

  capStempel(uid: string, key: string) {
    this.verifyUid(uid);
    return set(ref(database, `stamps/${uid}/${key}`), Date.now());
  }

  hapusStempel(uid: string, key: string) {
    this.verifyUid(uid);
    return remove(ref(database, `stamps/${uid}/${key}`));
  }

  resetStempel(uid: string) {
    this.verifyUid(uid);
    return remove(ref(database, `stamps/${uid}`));
  }

  watchPlan(uid: string, cb: (plan: PlanData) => void, onError?: (e: Error) => void): Unsubscribe {
    try {
      this.verifyUid(uid);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Akun tidak dapat diverifikasi.'));
      return () => undefined;
    }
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
    this.verifyUid(uid);
    return set(ref(database, `plans/${uid}`), plan);
  }

  watchProfile(uid: string, cb: (profile: ProfilData | null) => void, onError?: (e: Error) => void): Unsubscribe {
    try {
      this.verifyUid(uid);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error('Akun tidak dapat diverifikasi.'));
      return () => undefined;
    }
    return onValue(
      ref(database, `profiles/${uid}`),
      (snap) => cb(snap.exists() ? snap.val() as ProfilData : null),
      (err) => onError?.(err)
    );
  }

  saveProfile(uid: string, data: ProfilInput) {
    this.verifyUid(uid);
    const profile: ProfilData = { ...data, updatedAt: Date.now() };
    return set(ref(database, `profiles/${uid}`), profile).then(() => profile);
  }
}
