import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';

export interface LocationSearchResult {
  name: string;
  address: string;
  coordinates: [number, number];
}

interface PhotonProperties {
  name?: unknown;
  housenumber?: unknown;
  street?: unknown;
  locality?: unknown;
  district?: unknown;
  city?: unknown;
  county?: unknown;
  state?: unknown;
  postcode?: unknown;
  country?: unknown;
}

interface PhotonFeature {
  geometry?: { coordinates?: unknown };
  properties?: PhotonProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

@Injectable({ providedIn: 'root' })
export class GeocodingService {
  private readonly cacheMs = 5 * 60 * 1000;
  private cache = new Map<string, { results: LocationSearchResult[]; expiresAt: number }>();

  async search(query: string, signal?: AbortSignal): Promise<LocationSearchResult[]> {
    const normalized = query.trim().replace(/\s+/g, ' ');
    if (normalized.length < 3) return [];

    const cacheKey = normalized.toLocaleLowerCase();
    const cached = this.cache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.results;
    if (cached) this.cache.delete(cacheKey);
    if (signal?.aborted) throw new DOMException('Pencarian dibatalkan.', 'AbortError');

    const url = new URL(environment.geocodingBaseUrl);
    url.searchParams.set('q', normalized);
    url.searchParams.set('limit', '5');
    url.searchParams.set('lang', 'default');
    url.searchParams.set('lat', '-7.7956');
    url.searchParams.set('lon', '110.3695');

    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort', abort, { once: true });
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10000);

    let response: Response;
    try {
      try {
        response = await fetch(url.toString(), {
          headers: { Accept: 'application/geo+json, application/json' },
          signal: controller.signal,
        });
      } catch {
        if (signal?.aborted) throw new DOMException('Pencarian dibatalkan.', 'AbortError');
        if (timedOut) throw new Error('Pencarian lokasi melewati batas waktu. Coba lagi.');
        throw new Error('Layanan pencarian lokasi tidak dapat diakses. Periksa koneksi internet.');
      }

      if (response.status === 429) {
        throw new Error('Layanan pencarian sedang sibuk. Tunggu sebentar lalu coba lagi.');
      }
      if (!response.ok) {
        throw new Error(`Layanan pencarian lokasi merespons HTTP ${response.status}.`);
      }

      let data: PhotonResponse;
      try {
        data = await response.json() as PhotonResponse;
      } catch {
        if (signal?.aborted) throw new DOMException('Pencarian dibatalkan.', 'AbortError');
        if (timedOut) throw new Error('Pencarian lokasi melewati batas waktu. Coba lagi.');
        throw new Error('Respons pencarian lokasi tidak dapat dibaca.');
      }

      const results = (Array.isArray(data.features) ? data.features : [])
        .map((feature) => this.parseFeature(feature))
        .filter((result): result is LocationSearchResult => result !== null)
        .slice(0, 5);
      this.cache.set(cacheKey, { results, expiresAt: Date.now() + this.cacheMs });
      if (this.cache.size > 50) {
        const oldest = this.cache.keys().next().value;
        if (oldest) this.cache.delete(oldest);
      }
      return results;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  }

  private parseFeature(feature: PhotonFeature): LocationSearchResult | null {
    const coordinates = feature.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) return null;
    const [longitude, latitude] = coordinates;
    if (
      typeof longitude !== 'number' || typeof latitude !== 'number' ||
      !Number.isFinite(longitude) || !Number.isFinite(latitude) ||
      longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90
    ) {
      return null;
    }

    const properties = feature.properties ?? {};
    const name = this.text(properties.name) ??
      this.text(properties.street) ??
      this.text(properties.city) ??
      this.text(properties.locality) ??
      this.text(properties.country);
    if (!name) return null;

    const addressParts = [
      this.text(properties.housenumber),
      this.text(properties.street),
      this.text(properties.locality) ?? this.text(properties.district) ??
        this.text(properties.city) ?? this.text(properties.county),
      this.text(properties.state),
      this.text(properties.postcode),
      this.text(properties.country),
    ].filter((part): part is string => !!part && part.toLocaleLowerCase() !== name.toLocaleLowerCase());

    return {
      name,
      address: [...new Set(addressParts)].join(', '),
      coordinates: [latitude, longitude],
    };
  }

  private text(value: unknown): string | null {
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  }
}
