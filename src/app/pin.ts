import * as L from 'leaflet';
import { KategoriId } from './wisata.model';

const IKON_KATEGORI: Record<KategoriId, string> = {
  budaya: '<path d="M1.5 2h4v10h-4zM7.5 2h4v10h-4zM1 13.5h11" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  terbuka: '<path d="M2 12c0-6.5 4.2-10 10-10 0 6.7-2.6 10-9 10m0 0 6-6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  belanja: '<path d="M2 5h10l-1 8H3L2 5zm2.2 0a2.8 2.8 0 0 1 5.6 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  kuliner: '<path d="M3 1v4m3-4v4M2 5h5v1a2.5 2.5 0 0 1-2 2.4V13M10 1v12m0-12c2 1.4 2.5 3.8 2.5 6H10" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  edukasi: '<path d="m1 4 6-3 6 3-6 3-6-3zm2 2.2v3.2c2.4 2.2 5.6 2.2 8 0V6.2M13 4v5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function buatPin(
  warna: string,
  dikunjungi = false,
  terpilih = false,
  kategori: KategoriId = 'budaya'
): L.DivIcon {
  const simbol = `<g transform="translate(10 8)" style="color:${warna}">${IKON_KATEGORI[kategori]}</g>`;
  const centang = dikunjungi
    ? '<circle cx="27" cy="6" r="5.2" fill="var(--app-primary)" stroke="var(--app-surface)" stroke-width="1.5"/><path d="m24.7 6 1.5 1.5 3-3.2" fill="none" stroke="var(--app-white)" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>'
    : '';
  const opasitas = dikunjungi ? 1 : 0.72;

  return L.divIcon({
    className: terpilih ? 'pin-wrap pin-selected' : 'pin-wrap',
    html: `<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true" style="opacity:${opasitas}">
      <path d="M17 0C7.6 0 0 7.6 0 17c0 11.9 17 27 17 27s17-15.1 17-27C34 7.6 26.4 0 17 0z" fill="${warna}" stroke="var(--app-surface)" stroke-width="1.6"/>
      <circle cx="17" cy="15" r="9.4" fill="var(--app-surface)"/>${simbol}${centang}</svg>`,
    iconSize: [34, 44],
    iconAnchor: [17, 44],
    popupAnchor: [0, -40],
  });
}
