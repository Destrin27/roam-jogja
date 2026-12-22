import { ChangeDetectorRef, Component, NgZone, OnDestroy, OnInit, inject } from '@angular/core';
import { AlertController, NavController, ToastController } from '@ionic/angular';
import { onAuthStateChanged } from 'firebase/auth';
import type { User } from 'firebase/auth';
import { AuthService } from '../auth.service';
import { DataService, ProfilData, ProfilInput } from '../data.service';
import { auth } from '../firebase.service';
import { PengaturanService } from '../pengaturan.service';
import { StempelService } from '../stempel.service';
import { RADIUS_STEMPEL } from '../geo';
import { Wisata, pangkat } from '../wisata.model';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  standalone: false,
})
export class Tab3Page implements OnInit, OnDestroy {
  private authService = inject(AuthService);
  private navCtrl = inject(NavController);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);
  private data = inject(DataService);
  private stempel = inject(StempelService);
  private zone = inject(NgZone);
  private changeDetector = inject(ChangeDetectorRef);
  pengaturan = inject(PengaturanService);

  email = '-';
  accountUser: User | null = null;
  isAdmin = false;
  radius = RADIUS_STEMPEL;
  tempat: Wisata[] = [];
  stamps: Record<string, number> = {};
  profile: ProfilData | null = null;
  profileModalOpen = false;
  loadingProfile = false;
  savingProfile = false;
  statusPilihan = ['Mahasiswa', 'Pelajar', 'Pekerja', 'Wisatawan', 'Lainnya'];
  profileDraft = this.draftKosong();
  private accountUid: string | null = null;
  private berhenti?: () => void;
  private berhentiStempel?: () => void;
  private berhentiProfil?: () => void;
  private berhentiAuth?: () => void;
  private berhentiAdminRole?: Subscription;

  ngOnInit() {
    this.berhenti = this.data.watchPoints((l) => this.zone.run(() => { this.tempat = l; }));
    this.berhentiAdminRole = this.data.adminRole$.subscribe((isAdmin) => {
      this.isAdmin = isAdmin;
      this.changeDetector.markForCheck();
    });
    this.berhentiAuth = onAuthStateChanged(auth, (user) => {
      this.zone.run(() => this.gantiAkun(user));
    });
  }

  ngOnDestroy() {
    this.berhenti?.();
    this.berhentiStempel?.();
    this.berhentiProfil?.();
    this.berhentiAuth?.();
    this.berhentiAdminRole?.unsubscribe();
  }

  private draftKosong() {
    return { nama: '', asal: '', status: '', statusLainnya: '', instansi: '', bio: '' };
  }

  private gantiAkun(user: User | null) {
    const uid = user?.uid ?? null;
    this.accountUser = user;
    this.email = user?.email ?? '-';
    if (uid === this.accountUid) return;

    this.berhentiProfil?.();
    this.berhentiStempel?.();
    this.berhentiProfil = undefined;
    this.berhentiStempel = undefined;
    this.accountUid = uid;
    this.profile = null;
    this.stamps = {};
    this.profileModalOpen = false;
    this.savingProfile = false;
    this.profileDraft = this.draftKosong();
    this.loadingProfile = !!uid;

    if (!uid) {
      this.changeDetector.markForCheck();
      return;
    }

    const activeUid = uid;
    this.berhentiProfil = this.data.watchProfile(
      uid,
      (profile) => this.zone.run(() => {
        if (this.accountUid !== activeUid) return;
        this.profile = profile;
        this.loadingProfile = false;
        this.changeDetector.markForCheck();
      }),
      () => this.zone.run(() => {
        if (this.accountUid !== activeUid) return;
        this.loadingProfile = false;
        this.changeDetector.markForCheck();
        void this.pesan('Profil tidak dapat dimuat.');
      })
    );
    this.berhentiStempel = this.data.watchStamps(
      uid,
      (stamps) => this.zone.run(() => {
        if (this.accountUid !== activeUid) return;
        this.stamps = stamps;
        this.changeDetector.markForCheck();
      })
    );
    this.changeDetector.markForCheck();
  }

  bukaEditProfil() {
    const profile = this.profile;
    const statusUmum = this.statusPilihan.filter((status) => status !== 'Lainnya');
    const statusKustom = !!profile?.status && !statusUmum.includes(profile.status);
    this.profileDraft = {
      nama: profile?.nama ?? '',
      asal: profile?.asal ?? '',
      status: statusKustom ? 'Lainnya' : profile?.status ?? '',
      statusLainnya: statusKustom ? profile?.status ?? '' : '',
      instansi: profile?.instansi ?? '',
      bio: profile?.bio ?? '',
    };
    this.profileModalOpen = true;
  }

  batalEditProfil() {
    this.profileModalOpen = false;
    this.profileDraft = this.draftKosong();
  }

  async simpanProfil() {
    const uid = this.accountUid;
    if (!uid) {
      await this.pesan('Akun tidak tersedia. Masuk kembali untuk menyimpan profil.');
      return;
    }

    const status = this.profileDraft.status === 'Lainnya'
      ? this.profileDraft.statusLainnya.trim()
      : this.profileDraft.status;
    const profile: ProfilInput = {
      nama: this.profileDraft.nama.trim(),
      asal: this.profileDraft.asal.trim(),
      status,
      instansi: this.profileDraft.instansi.trim(),
      bio: this.profileDraft.bio.trim().slice(0, 120),
    };
    if (!profile.nama || !profile.asal || !profile.status) {
      await this.pesan('Nama lengkap, asal daerah, dan status wajib diisi.');
      return;
    }

    this.savingProfile = true;
    try {
      const saved = await this.data.saveProfile(uid, profile);
      if (this.accountUid !== uid) return;
      this.profile = saved;
      this.profileModalOpen = false;
      await this.pesan('Profil berhasil disimpan.');
    } catch {
      if (this.accountUid === uid) await this.pesan('Profil gagal disimpan. Coba lagi.');
    } finally {
      if (this.accountUid === uid) this.savingProfile = false;
    }
  }

  get jumlahDicap(): number { return this.tempat.filter((w) => w.key && this.stamps[w.key]).length; }
  get pangkat(): string { return pangkat(this.jumlahDicap, this.tempat.length); }

  async konfirmasiResetSemua() {
    const alert = await this.alertCtrl.create({
      message: 'Semua kunjungan akan dihapus. Lanjutkan?',
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Ya, reset',
          role: 'destructive',
          handler: async () => {
            try {
              await this.stempel.resetSemua();
              await this.pesan('Semua kunjungan direset.');
            } catch {
              await this.pesan('Gagal mereset kunjungan. Coba lagi.');
            }
          },
        },
      ],
    });
    await alert.present();
  }

  async keluar() {
    await this.authService.logout();
    await this.navCtrl.navigateRoot('/login');
  }

  private async pesan(message: string) {
    const toast = await this.toastCtrl.create({ message, duration: 3000, position: 'top' });
    await toast.present();
  }
}
