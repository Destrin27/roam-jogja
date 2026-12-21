// @vitest-environment jsdom

import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { Tab2Page } from './tab2.page';

describe('Tab2Page map navigation', () => {
  it('opens ordinary Maps before applying the selected itinerary day', async () => {
    const navigate = vi.fn().mockResolvedValue(true);
    const page = Object.assign(Object.create(Tab2Page.prototype) as Tab2Page, {
      router: { navigate },
    });

    await page.lihatPeta({ placeKeys: ['place-a', 'place-b'] }, 1);

    expect(navigate).toHaveBeenNthCalledWith(1, ['/tabs/maps']);
    expect(navigate).toHaveBeenNthCalledWith(2, ['/tabs/maps'], {
      queryParams: { ruteHari: 1, rute: null },
    });
  });
});
