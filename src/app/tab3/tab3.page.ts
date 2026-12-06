import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { NavController } from '@ionic/angular';
import { AuthService } from '../auth.service';
import { DataService } from '../data.service';
import { PengaturanService } from '../pengaturan.service';
import { StempelService } from '../stempel.service';
import { RADIUS_STEMPEL } from '../geo';
import { Wisata, pangkat } from '../wisata.model';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false,
})
export class Tab3Page implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private navCtrl = inject(NavController);
  private data = inject(DataService);
  private stempel = inject(StempelService);
  pengaturan = inject(PengaturanService);

  email = this.authService.currentUser?.email ?? '-';
  radius = RADIUS_STEMPEL;
  tempat: Wisata[] = [];
  stamps: Record<string, number> = {};
  private berhenti?: () => void;
  private berhentiStempel?: () => void;

  ngOnInit() {
    this.berhenti = this.data.watchPoints((l) => (this.tempat = l));
    this.berhentiStempel = this.stempel.watch((m) => (this.stamps = m));
  }

  ngOnDestroy() { this.berhenti?.(); this.berhentiStempel?.(); }

  get jumlahDicap(): number { return this.tempat.filter((w) => w.key && this.stamps[w.key]).length; }
  get pangkat(): string { return pangkat(this.jumlahDicap, this.tempat.length); }

  async keluar() {
    await this.authService.logout();
    this.navCtrl.navigateRoot('/login');
  }
}
