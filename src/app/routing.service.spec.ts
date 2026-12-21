import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RoutingService } from './routing.service';

function osrmResponse(
  code: string,
  routes: Array<{ distance: number; duration: number; geometry: { coordinates: number[][] } }>
): Response {
  return {
    ok: true,
    status: 200,
    json: async () => ({ code, routes }),
  } as Response;
}

describe('RoutingService', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('routes each consecutive pair in order and totals road distance and duration', async () => {
    fetchMock
      .mockResolvedValueOnce(osrmResponse('Ok', [{
        distance: 1200,
        duration: 180,
        geometry: { coordinates: [[110.36, -7.81], [110.361, -7.811]] },
      }]))
      .mockResolvedValueOnce(osrmResponse('Ok', [{
        distance: 800,
        duration: 120,
        geometry: { coordinates: [[110.361, -7.811], [110.362, -7.812]] },
      }]));

    const route = await new RoutingService().calculate([
      { key: 'a', name: 'A', coordinates: '-7.805300,110.364200' },
      { key: 'b', name: 'B', coordinates: '-7.810000,110.359400' },
      { key: 'c', name: 'C', coordinates: '-7.812000,110.362000' },
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toContain(
      '110.364200,-7.805300;110.359400,-7.810000?overview=full&geometries=geojson'
    );
    expect(route.legs.map((leg) => [leg.from.key, leg.to.key])).toEqual([['a', 'b'], ['b', 'c']]);
    expect(route.legs[0].geometry).toEqual([[-7.81, 110.36], [-7.811, 110.361]]);
    expect(route.distanceMeters).toBe(2000);
    expect(route.durationSeconds).toBe(300);
  });

  it('reports an unroutable leg without replacing it with a straight line', async () => {
    fetchMock
      .mockResolvedValueOnce(osrmResponse('Ok', [{
        distance: 1000,
        duration: 150,
        geometry: { coordinates: [[110.36, -7.81], [110.361, -7.811]] },
      }]))
      .mockResolvedValueOnce(osrmResponse('NoRoute', []));

    const route = await new RoutingService().calculate([
      { key: 'a', name: 'A', coordinates: '-7.805300,110.364200' },
      { key: 'b', name: 'B', coordinates: '-7.810000,110.359400' },
      { key: 'c', name: 'C', coordinates: '-7.812000,110.362000' },
    ]);

    expect(route.successfulLegs).toBe(1);
    expect(route.failedLegs).toBe(1);
    expect(route.legs[1].geometry).toEqual([]);
    expect(route.legs[1].error).toContain('Tidak ditemukan jalur');
    expect(route.distanceMeters).toBe(1000);
  });

  it('does not request a route for zero or one stop', async () => {
    const service = new RoutingService();
    const stop = { key: 'a', name: 'A', coordinates: '-7.805300,110.364200' };

    await expect(service.calculate([])).resolves.toMatchObject({ legs: [], failedLegs: 0 });
    await expect(service.calculate([stop])).resolves.toMatchObject({ legs: [], failedLegs: 0 });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
