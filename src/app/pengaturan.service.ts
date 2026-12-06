import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class PengaturanService {
  private _demo = this.baca();

  // Mode demo: stempel bisa dicap tanpa harus berada di lokasi (untuk presentasi)
  get modeDemo(): boolean { return this._demo; }
  set modeDemo(v: boolean) {
    this._demo = v;
    try { localStorage.setItem('modeDemo', v ? '1' : '0'); } catch { /* abaikan */ }
  }

  private baca(): boolean {
    try { return localStorage.getItem('modeDemo') === '1'; } catch { return false; }
  }
}
