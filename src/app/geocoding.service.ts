
import { Injectable } from '@angular/core';
import { environment } from '../environments/environment';

export interface LocationSearchResult {
  name: string;
  address: string;
  coordinates: [number, number];
}

interface GeoapifyFeature {
  properties?: {
    name?: string;
    address_line1?: string;
    address_line2?: string;
    formatted?: string;
    housenumber?: string;
    street?: string;
    suburb?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    country?: string;
    lat?: number;
    lon?: number;
  };
  geometry?: {
    coordinates?: [number, number];
  };
}

interface GeoapifyResponse {
  features?: GeoapifyFeature[];
}

@Injectable({
  providedIn: 'root',
})
export class GeocodingService {
  private readonly cacheMs = 5 * 60 * 1000;

  private cache = new Map<
    string,
    { results: LocationSearchResult[]; expiresAt: number }
  >();

  async search(
    query: string,
    signal?: AbortSignal
  ): Promise<LocationSearchResult[]> {
    const normalized = query.trim().replace(/\s+/g, ' ');

    if (normalized.length < 3) {
      return [];
    }

    const cacheKey = normalized.toLocaleLowerCase();
    const cached = this.cache.get(cacheKey);

    if (cached && cached.expiresAt > Date.now()) {
      return cached.results;
    }

    if (cached) {
      this.cache.delete(cacheKey);
    }

    if (signal?.aborted) {
      throw new DOMException('Pencarian dibatalkan.', 'AbortError');
    }

    const url = new URL(environment.geocodingBaseUrl);

    url.searchParams.set('text', normalized);
    url.searchParams.set('apiKey', environment.geocodingApiKey);
    url.searchParams.set('format', 'geojson');
    url.searchParams.set('limit', '5');
    url.searchParams.set('filter', 'countrycode:id');
    url.searchParams.set('bias', 'proximity:110.3695,-7.7956');

    const controller = new AbortController();

    const abort = () => controller.abort();

    signal?.addEventListener('abort', abort, { once: true });

    let timedOut = false;

    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10000);

    try {
      let response: Response;

      try {
        response = await fetch(url.toString(), {
          method: 'GET',
          headers: {
            Accept: 'application/json',
          },
          signal: controller.signal,
        });
      } catch {
        if (signal?.aborted) {
          throw new DOMException(
            'Pencarian dibatalkan.',
            'AbortError'
          );
        }

        if (timedOut) {
          throw new Error(
            'Pencarian lokasi melewati batas waktu. Coba lagi.'
          );
        }

        throw new Error(
          'Layanan pencarian lokasi tidak dapat diakses. Periksa koneksi internet.'
        );
      }

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          'API Key Geoapify tidak valid atau akses domain belum diizinkan.'
        );
      }

      if (response.status === 429) {
        throw new Error(
          'Batas penggunaan pencarian tercapai. Coba lagi nanti.'
        );
      }

      if (!response.ok) {
        throw new Error(
          `Pencarian lokasi gagal. HTTP ${response.status}.`
        );
      }

      const data = await response.json() as GeoapifyResponse;

      const results = (Array.isArray(data.features)
        ? data.features
        : [])
        .map((feature) => this.parseFeature(feature))
        .filter(
          (result): result is LocationSearchResult => result !== null
        )
        .slice(0, 5);

      this.cache.set(cacheKey, {
        results,
        expiresAt: Date.now() + this.cacheMs,
      });

      if (this.cache.size > 50) {
        const oldest = this.cache.keys().next().value;

        if (oldest) {
          this.cache.delete(oldest);
        }
      }

      return results;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener('abort', abort);
    }
  }

  private parseFeature(
    feature: GeoapifyFeature
  ): LocationSearchResult | null {
    const properties = feature.properties ?? {};

    const coordinates = feature.geometry?.coordinates;

    let longitude: number | undefined;
    let latitude: number | undefined;

    if (
      Array.isArray(coordinates) &&
      coordinates.length >= 2
    ) {
      longitude = coordinates[0];
      latitude = coordinates[1];
    } else {
      longitude = properties.lon;
      latitude = properties.lat;
    }

    if (
      typeof longitude !== 'number' ||
      typeof latitude !== 'number' ||
      !Number.isFinite(longitude) ||
      !Number.isFinite(latitude) ||
      longitude < -180 ||
      longitude > 180 ||
      latitude < -90 ||
      latitude > 90
    ) {
      return null;
    }

    const name =
      properties.name ||
      properties.address_line1 ||
      properties.street ||
      properties.city ||
      properties.country;

    if (!name) {
      return null;
    }

    const address =
      properties.formatted ||
      [
        properties.address_line1,
        properties.address_line2,
        properties.suburb,
        properties.district,
        properties.city,
        properties.county,
        properties.state,
        properties.postcode,
        properties.country,
      ]
        .filter(Boolean)
        .filter((part, index, array) =>
          array.indexOf(part) === index
        )
        .join(', ');

    return {
      name,
      address: address || name,
      coordinates: [latitude, longitude],
    };
  }
}
