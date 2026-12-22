import { ChangeDetectorRef, Component, inject } from '@angular/core';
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
  successMessage = '';

  private authService = inject(AuthService);
  private changeDetector = inject(ChangeDetectorRef);

  async register() {
    this.errorMessage = '';
    this.successMessage = '';
    if (!this.email || !this.password) {
      return this.tampilkanError('Email dan kata sandi wajib diisi.');
    }
    if (this.password !== this.confirmPassword) {
      return this.tampilkanError('Kata sandi dan konfirmasinya belum sama.');
    }
    this.memuat = true;
    try {
      await this.authService.register(this.email.trim(), this.password);
      this.password = '';
      this.confirmPassword = '';
      this.successMessage = 'Akun berhasil dibuat. Buka tautan verifikasi di email sebelum masuk.';
    } catch (e) {
      await this.tampilkanError(AuthService.pesan(e));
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
