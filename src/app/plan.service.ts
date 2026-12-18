import { Injectable, inject } from '@angular/core';
import { Unsubscribe } from 'firebase/database';
import { AuthService } from './auth.service';
import { DataService, PlanData, PlanHari } from './data.service';
import { jarakMeter } from './geo';
import { Wisata, parseKoordinat } from './wisata.model';

export interface RingkasanHari {
  jumlahTempat: number;
  totalJarak: number;
  estimasiMenit: number;
  jumlahDikunjungi: number;
}

@Injectable({ providedIn: 'root' })
export class PlanService {
  private auth = inject(AuthService);
  private data = inject(DataService);
  private plan: PlanData = { days: [] };
  private uid?: string;
  private stop?: Unsubscribe;
  private onChange?: (plan: PlanData) => void;
  private antrean: Promise<void> = Promise.resolve();

  watch(cb: (plan: PlanData) => void, onError?: (error: Error) => void): Unsubscribe | undefined {
    this.stop?.();
    const uid = this.auth.currentUser?.uid;
    if (!uid) {
      onError?.(new Error('Pengguna belum login.'));
      return undefined;
    }

    this.uid = uid;
    this.plan = { days: [] };
    this.onChange = cb;
    this.stop = this.data.watchPlan(
      uid,
      (plan) => {
        this.plan = this.salin(plan);
        cb(this.salin(plan));
      },
      onError
    );
    return this.stop;
  }

  tambahTempat(hari: number, key: string): Promise<void> {
    return this.mutasi((plan) => {
      const day = this.hariValid(plan, hari);
      if (!key || day.placeKeys.includes(key)) return plan;
      day.placeKeys.push(key);
      return plan;
    });
  }

  hapusTempat(hari: number, key: string): Promise<void> {
    return this.mutasi((plan) => {
      const day = this.hariValid(plan, hari);
      day.placeKeys = day.placeKeys.filter((placeKey) => placeKey !== key);
      return plan;
    });
  }

  urutkan(hari: number, dariIndex: number, keIndex: number): Promise<void> {
    return this.mutasi((plan) => {
      const day = this.hariValid(plan, hari);
      if (
        dariIndex < 0 || dariIndex >= day.placeKeys.length ||
        keIndex < 0 || keIndex >= day.placeKeys.length
      ) {
        throw new Error('Urutan tempat tidak valid.');
      }
      const [key] = day.placeKeys.splice(dariIndex, 1);
      day.placeKeys.splice(keIndex, 0, key);
      return plan;
    });
  }

  tambahHari(placeKeys: string[] = []): Promise<void> {
    return this.mutasi((plan) => ({ days: [...plan.days, { placeKeys: [...placeKeys] }] }));
  }

  hapusHari(index: number): Promise<void> {
    return this.mutasi((plan) => {
      if (index < 0 || index >= plan.days.length) throw new Error('Hari tidak valid.');
      return { days: plan.days.filter((_, dayIndex) => dayIndex !== index) };
    });
  }

  aturRencana(days: PlanHari[]): Promise<void> {
    return this.mutasi(() => ({ days: days.map((day) => ({ placeKeys: [...day.placeKeys] })) }));
  }

  ringkasanHari(
    hari: PlanHari,
    tempat: Wisata[],
    stamps: Record<string, number>
  ): RingkasanHari {
    const byKey = new Map(tempat.map((place) => [place.key, place]));
    const places = hari.placeKeys.map((key) => byKey.get(key)).filter((place): place is Wisata => !!place);
    let totalJarak = 0;
    let sebelumnya: [number, number] | null = null;

    for (const place of places) {
      const coordinates = parseKoordinat(place.coordinates);
      if (!coordinates) continue;
      if (sebelumnya) totalJarak += jarakMeter(sebelumnya, coordinates);
      sebelumnya = coordinates;
    }

    return {
      jumlahTempat: places.length,
      totalJarak,
      estimasiMenit: Math.round(totalJarak / 4000 * 60),
      jumlahDikunjungi: places.filter((place) => !!place.key && !!stamps[place.key]).length,
    };
  }

  private mutasi(update: (plan: PlanData) => PlanData): Promise<void> {
    const operation = this.antrean.catch(() => undefined).then(async () => {
      const uid = this.uid ?? this.auth.currentUser?.uid;
      if (!uid) throw new Error('Pengguna belum login.');

      const next = update(this.salin(this.plan));
      await this.data.savePlan(uid, next);
      this.plan = this.salin(next);
      this.onChange?.(this.salin(next));
    });
    this.antrean = operation;
    return operation;
  }

  private hariValid(plan: PlanData, index: number): PlanHari {
    const day = plan.days[index];
    if (!day) throw new Error('Hari tidak valid.');
    return day;
  }

  private salin(plan: PlanData): PlanData {
    return { days: plan.days.map((day) => ({ placeKeys: [...day.placeKeys] })) };
  }
}
