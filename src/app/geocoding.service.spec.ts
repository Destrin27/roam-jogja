import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GeocodingService } from './geocoding.service';

function photonResponse(features: unknown[]): Response {
  return {
    ok: true,
    status: 200,
    json: async () => ({ features }),
  } as Response;
}

describe('GeocodingService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not request empty or short searches', async () => {
    const service = new GeocodingService();

    await expect(service.search('')).resolves.toEqual([]);
    await expect(service.search('  ja ')).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('parses Photon GeoJSON and caches results for equivalent searches', async () => {
    fetchMock.mockResolvedValueOnce(photonResponse([{
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [110.3695, -7.7956] },
      properties: {
        name: 'Tugu Yogyakarta',
        street: 'Jalan Jenderal Sudirman',
        city: 'Yogyakarta',
        country: 'Indonesia',
      },
    }]));
    const service = new GeocodingService();

    const results = await service.search('  Tugu   Yogyakarta ');
    const cached = await service.search('tugu yogyakarta');
    const url = new URL(fetchMock.mock.calls[0][0] as string);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(url.searchParams.get('q')).toBe('Tugu Yogyakarta');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(url.searchParams.get('lang')).toBe('default');
    expect(results).toEqual(cached);
    expect(results[0]).toMatchObject({
      name: 'Tugu Yogyakarta',
      address: 'Jalan Jenderal Sudirman, Yogyakarta, Indonesia',
      coordinates: [-7.7956, 110.3695],
    });
  });

  it('reports provider throttling clearly', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 429,
    } as Response);

    await expect(new GeocodingService().search('Malioboro'))
      .rejects.toThrow('Layanan pencarian sedang sibuk');
  });

  it('aborts an outdated request when its caller cancels it', async () => {
    let requestSignal: AbortSignal | null = null;
    fetchMock.mockImplementation((_input: RequestInfo | URL, init?: RequestInit) => {
      requestSignal = init?.signal ?? null;
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener(
          'abort',
          () => reject(new DOMException('Aborted', 'AbortError')),
          { once: true }
        );
      });
    });
    const controller = new AbortController();
    const request = new GeocodingService().search('Malioboro', controller.signal);
    controller.abort();

    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    expect(requestSignal?.aborted).toBe(true);
  });
});
