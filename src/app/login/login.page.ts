import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { NavController } from '@ionic/angular';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {
  email = '';
  password = '';
  memuat = false;
  errorMessage = '';
  successMessage = '';

  private navCtrl = inject(NavController);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);
  private changeDetector = inject(ChangeDetectorRef);

  ngOnInit() {
    if (this.route.snapshot.queryParamMap.has('registered')) {
      this.successMessage = 'Akun dibuat. Verifikasi email dari tautan yang kami kirim sebelum masuk.';
    }
    if (this.route.snapshot.queryParamMap.has('verifyEmail')) {
      this.errorMessage = 'Verifikasi email sebelum melanjutkan.';
    }
  }

  async login() {
    this.errorMessage = '';
    this.successMessage = '';
    if (!this.email || !this.password) {
      return this.tampilkanError('Isi email dan kata sandi dulu.');
    }
    this.memuat = true;
    try {
      await this.authService.login(this.email.trim(), this.password);
      this.navCtrl.navigateRoot('/tabs/tab1');
    } catch (e) {
      await this.tampilkanError(AuthService.pesan(e));
    } finally {
      this.memuat = false;
      this.changeDetector.markForCheck();
    }
  }

  async loginGoogle() {
    this.errorMessage = '';
    this.successMessage = '';
    this.memuat = true;
    try {
      await this.authService.loginWithGoogle();
      await this.navCtrl.navigateRoot('/tabs/tab1');
    } catch (error) {
      this.tampilkanError(AuthService.pesan(error));
    } finally {
      this.memuat = false;
      this.changeDetector.markForCheck();
    }
  }

  async lupaPassword() {
    this.errorMessage = '';
    this.successMessage = '';
    const email = this.email.trim();
    if (!email) {
      this.tampilkanError('Isi email akun terlebih dahulu.');
      return;
    }
    this.memuat = true;
    try {
      await this.authService.resetPassword(email);
      this.successMessage = 'Jika email terdaftar, tautan reset kata sandi akan dikirim.';
    } catch (error) {
      this.tampilkanError(AuthService.pesan(error));
    } finally {
      this.memuat = false;
      this.changeDetector.markForCheck();
    }
  }

  private tampilkanError(message: string) {
    this.errorMessage = message;
    this.changeDetector.markForCheck();
  }
}
