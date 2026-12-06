import { Component, inject } from '@angular/core';
import { NavController } from '@ionic/angular';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-register',
  templateUrl: './register.page.html',
  styleUrls: ['./register.page.scss'],
  standalone: false,
})
export class RegisterPage {
  email = '';
  password = '';
  confirmPassword = '';
  memuat = false;
  errorMessage = '';

  private navCtrl = inject(NavController);
  private authService = inject(AuthService);

  async register() {
    this.errorMessage = '';
    if (!this.email || !this.password) {
      return this.tampilkanError('Email dan kata sandi wajib diisi.');
    }
    if (this.password !== this.confirmPassword) {
      return this.tampilkanError('Kata sandi dan konfirmasinya belum sama.');
    }
    this.memuat = true;
    try {
      await this.authService.register(this.email.trim(), this.password);
      // Firebase langsung login setelah daftar, jadi masuk saja ke aplikasi
      this.navCtrl.navigateRoot('/tabs/tab1');
    } catch (e) {
      await this.tampilkanError(AuthService.pesan(e));
    } finally {
      this.memuat = false;
    }
  }

  private tampilkanError(message: string) { this.errorMessage = message; }
}
