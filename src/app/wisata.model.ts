export type KategoriId = 'budaya' | 'terbuka' | 'belanja' | 'kuliner' | 'edukasi';

export interface Wisata {
  key?: string;
  source?: 'default' | 'user';
  ownerUid?: string;
  name: string;
  coordinates: string; // format "lat,lng", sama seperti di modul praktikum
  category: KategoriId;
  description: string;
  address?: string;
  rating?: number; // 0 = belum dinilai
  cover?: string;
}

export interface KategoriMeta {
  id: KategoriId;
  label: string;
  warna: string;
  ikon: string;
}

export const KATEGORI: KategoriMeta[] = [
  { id: 'budaya',  label: 'Budaya',  warna: '#B5452E', ikon: 'library-outline' },
  { id: 'terbuka', label: 'Terbuka', warna: '#3E8E5A', ikon: 'leaf-outline' },
  { id: 'belanja', label: 'Belanja', warna: '#D99A0B', ikon: 'bag-handle-outline' },
  { id: 'kuliner',  label: 'Kuliner',  warna: '#8A4F7D', ikon: 'restaurant-outline' },
  { id: 'edukasi',  label: 'Edukasi',  warna: '#2F7BA8', ikon: 'school-outline' },
];

export function getKategori(id: string): KategoriMeta {
  return KATEGORI.find((k) => k.id === id) ?? KATEGORI[0];
}

// "lat,lng" -> [lat, lng], atau null kalau formatnya tidak valid
export function parseKoordinat(teks: string): [number, number] | null {
  const bagian = (teks || '').split(',').map((s) => parseFloat(s.trim()));
  if (bagian.length !== 2 || bagian.some((n) => Number.isNaN(n))) return null;
  const [lat, lng] = bagian;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lat, lng];
}

// Pangkat pemegang paspor berdasarkan jumlah stempel
export function pangkat(dicap: number, total: number): string {
  if (total > 0 && dicap >= total) return 'Juru Kunci Jogja';
  if (total > 0 && dicap / total >= 0.5) return 'Penjelajah';
  if (dicap >= 1) return 'Pelancong';
  return 'Calon Pelancong';
}
