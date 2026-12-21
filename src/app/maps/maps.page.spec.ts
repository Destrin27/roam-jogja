// @vitest-environment jsdom

import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { MapsPage } from './maps.page';

describe('MapsPage route mode', () => {
  it('clears route state and its layer when leaving the cached page', () => {
    const clearLayers = vi.fn();
    const markForCheck = vi.fn();
    const setView = vi.fn();
    const page = Object.assign(Object.create(MapsPage.prototype) as MapsPage, {
      petaAktif: true,
      routeGeneration: 4,
      routeFingerprint: '[day-2]',
      ruteKeys: ['place-a', 'place-b'],
      lapisanRute: { clearLayers },
      changeDetector: { markForCheck },
      map: { setView },
      normalMapView: { center: { lat: -7.8, lng: 110.3 }, zoom: 14 },
      routeDayIndex: 1,
      routeStops: [
        { key: 'place-a', name: 'Tempat A', coordinates: '-7.8,110.3' },
        { key: 'place-b', name: 'Tempat B', coordinates: '-7.9,110.4' },
      ],
      routeStatus: 'ready',
      routeResult: {
        legs: [],
        distanceMeters: 1000,
        durationSeconds: 300,
        successfulLegs: 1,
        failedLegs: 0,
      },
      routeErrorMessage: 'Rute lama',
    });

    page.ionViewWillLeave();

    expect(page.routeDayIndex).toBeNull();
    expect(page.routeStops).toEqual([]);
    expect(page.routeStatus).toBe('idle');
    expect(page.routeResult).toBeUndefined();
    expect(page.routeErrorMessage).toBeUndefined();
    expect(clearLayers).toHaveBeenCalledOnce();
    expect(setView).toHaveBeenCalledWith(
      { lat: -7.8, lng: 110.3 },
      14,
      { animate: false }
    );
    expect(markForCheck).toHaveBeenCalledOnce();
  });

  it('returns to ordinary Maps by removing route query parameters in place', async () => {
    const route = {};
    const navigate = vi.fn().mockResolvedValue(true);
    const page = Object.assign(Object.create(MapsPage.prototype) as MapsPage, {
      router: { navigate },
      route,
      routeDayIndex: 1,
      ruteKeys: ['place-a'],
    });

    await page.kembaliKePetaBiasa();

    expect(navigate).toHaveBeenCalledWith([], {
      relativeTo: route,
      queryParams: { rute: null, ruteHari: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  });

  it('replaces the route history entry when another day is selected', async () => {
    const route = {};
    const navigate = vi.fn().mockResolvedValue(true);
    const page = Object.assign(Object.create(MapsPage.prototype) as MapsPage, {
      router: { navigate },
      route,
      rencana: { days: [{ placeKeys: ['day-1'] }, { placeKeys: ['day-2'] }] },
    });

    await page.pilihHariRute(1);

    expect(navigate).toHaveBeenCalledWith([], {
      relativeTo: route,
      queryParams: { ruteHari: 1, rute: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  });
});
