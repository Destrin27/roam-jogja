import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';
import { parseKoordinat } from './wisata.model';

export interface RouteStop {
  key: string;
  name: string;
  coordinates: string;
}

export interface RouteLeg {
  from: RouteStop;
  to: RouteStop;
  geometry: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
  error?: string;
}

export interface RoadRoute {
  legs: RouteLeg[];
  distanceMeters: number;
  durationSeconds: number;
  successfulLegs: number;
  failedLegs: number;
}

interface RouteGeometry {
  geometry: [number, number][];
  distanceMeters: number;
  durationSeconds: number;
}

interface OsrmResponse {
  code?: string;
  message?: string;
  routes?: Array<{
    distance?: number;
    duration?: number;
    geometry?: { coordinates?: number[][] };
  }>;
}

@Injectable({ providedIn: 'root' })
export class RoutingService {
  private readonly cacheMs = 10 * 60 * 1000;
  private cache = new Map<string, { value: RouteGeometry; expiresAt: number }>();
  private pending = new Map<string, Promise<RouteGeometry>>();

  async calculate(stops: RouteStop[]): Promise<RoadRoute> {
    const legs = await Promise.all(stops.slice(0, -1).map(async (from, index): Promise<RouteLeg> => {
      const to = stops[index + 1];
      const fromCoordinates = parseKoordinat(from.coordinates);
      const toCoordinates = parseKoordinat(to.coordinates);
      if (!fromCoordinates || !toCoordinates) {
        return this.failedLeg(from, to, 'Koordinat destinasi tidak valid.');
      }

      try {
        const route = await this.geometry(fromCoordinates, toCoordinates);
        return { from, to, ...route };
      } catch (error) {
        return this.failedLeg(
          from,
          to,
          error instanceof Error ? error.message : 'Layanan routing gagal menghitung ruas ini.'
        );
      }
    }));

    const successfulLegs = legs.filter((leg) => !leg.error);
    return {
      legs,
      distanceMeters: successfulLegs.reduce((sum, leg) => sum + leg.distanceMeters, 0),
      durationSeconds: successfulLegs.reduce((sum, leg) => sum + leg.durationSeconds, 0),
      successfulLegs: successfulLegs.length,
      failedLegs: legs.length - successfulLegs.length,
    };
  }

  private failedLeg(from: RouteStop, to: RouteStop, error: string): RouteLeg {
    return {
      from,
      to,
      geometry: [],
      distanceMeters: 0,
      durationSeconds: 0,
      error,
    };
  }

  private async geometry(
    from: [number, number],
    to: [number, number]
  ): Promise<RouteGeometry> {
    const coordinates = [from, to]
      .map(([latitude, longitude]) => `${longitude.toFixed(6)},${latitude.toFixed(6)}`);
    const key = coordinates.join(';');
    const cached = this.cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;
    if (cached) this.cache.delete(key);

    const pending = this.pending.get(key);
    if (pending) return pending;

    const request = this.fetchGeometry(coordinates)
      .then((value) => {
        this.cache.set(key, { value, expiresAt: Date.now() + this.cacheMs });
        return value;
      })
      .finally(() => this.pending.delete(key));
    this.pending.set(key, request);
    return request;
  }

  private async fetchGeometry(coordinates: string[]): Promise<RouteGeometry> {
    const url = `${environment.routingBaseUrl}/${coordinates.join(';')}?overview=full&geometries=geojson&steps=false`;
    let response: Response;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      response = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
    } catch {
      if (controller.signal.aborted) {
        throw new Error('Layanan routing melewati batas waktu. Coba lagi.');
      }
      throw new Error('Layanan routing tidak dapat diakses. Periksa koneksi internet.');
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      throw new Error(`Layanan routing merespons HTTP ${response.status}.`);
    }

    let result: OsrmResponse;
    try {
      result = await response.json() as OsrmResponse;
    } catch {
      throw new Error('Respons layanan routing tidak dapat dibaca.');
    }
    if (result.code === 'NoRoute') {
      throw new Error('Tidak ditemukan jalur jalan untuk ruas ini.');
    }
    if (result.code !== 'Ok') {
      throw new Error(result.message || 'Layanan routing gagal menghitung ruas ini.');
    }

    const route = result.routes?.[0];
    const coordinatesGeoJson = route?.geometry?.coordinates;
    if (
      typeof route?.distance !== 'number' ||
      typeof route.duration !== 'number' ||
      !Array.isArray(coordinatesGeoJson) ||
      coordinatesGeoJson.length === 0
    ) {
      throw new Error('Layanan routing tidak mengembalikan geometri yang valid.');
    }

    const geometry: [number, number][] = [];
    for (const coordinate of coordinatesGeoJson) {
      const [longitude, latitude] = coordinate;
      if (
        typeof longitude !== 'number' || typeof latitude !== 'number' ||
        !Number.isFinite(longitude) || !Number.isFinite(latitude)
      ) {
        throw new Error('Geometri dari layanan routing tidak valid.');
      }
      geometry.push([latitude, longitude]);
    }

    return {
      geometry,
      distanceMeters: route.distance,
      durationSeconds: route.duration,
    };
  }
}
