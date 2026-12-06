import { Component, inject } from '@angular/core';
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

  private navCtrl = inject(NavController);
  private authService = inject(AuthService);

  async login() {
    this.errorMessage = '';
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
    }
  }

  private tampilkanError(message: string) { this.errorMessage = message; }
}
