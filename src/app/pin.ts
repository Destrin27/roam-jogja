import * as L from 'leaflet';

// dicap: undefined = pin biasa, false = belum dicap (agak pudar), true = sudah dicap (ada centang)
export function buatPin(warna: string, dicap?: boolean): L.DivIcon {
  const isi = dicap
    ? `<circle cx="15" cy="15" r="9" fill="#fff"/><path d="M10.5 15.5l3 3 6-6.5" fill="none" stroke="${warna}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
    : `<circle cx="15" cy="15" r="5.5" fill="#fff"/>`;
  const opasitas = dicap === false ? 0.6 : 1;
  return L.divIcon({
    className: 'pin-wrap',
    html: `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true" style="opacity:${opasitas}">
      <path d="M15 0C6.7 0 0 6.7 0 15c0 11 15 25 15 25s15-14 15-25C30 6.7 23.3 0 15 0z" fill="${warna}" stroke="#fff" stroke-width="2"/>${isi}</svg>`,
    iconSize: [30, 40],
    iconAnchor: [15, 40],
    popupAnchor: [0, -36],
  });
}
