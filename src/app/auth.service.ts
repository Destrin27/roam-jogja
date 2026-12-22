import { Injectable } from '@angular/core';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { auth } from './firebase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  async login(email: string, password: string) {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    await this.requireVerifiedEmail(credential.user);
    return credential;
  }

  async loginWithGoogle() {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const credential = await signInWithPopup(auth, provider);
    await this.requireVerifiedEmail(credential.user);
    return credential;
  }

  async register(email: string, password: string) {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await sendEmailVerification(credential.user);
    } catch (error) {
      await signOut(auth);
      throw error;
    }
    await signOut(auth);
    return credential.user;
  }

  resetPassword(email: string) {
    return sendPasswordResetEmail(auth, email);
  }

  logout() {
    return signOut(auth);
  }

  get currentUser(): User | null {
    return auth.currentUser;
  }

  // Firebase butuh waktu sebentar untuk memulihkan sesi login, jadi tunggu dulu
  waitForUser(): Promise<User | null> {
    return new Promise((resolve) => {
      let stop: () => void = () => {};
      stop = onAuthStateChanged(auth, (u) => {
        stop();
        resolve(u);
      });
    });
  }

  private async requireVerifiedEmail(user: User): Promise<void> {
    if (user.emailVerified) return;
    try {
      await sendEmailVerification(user);
    } finally {
      await signOut(auth);
    }
    throw new Error('Email belum terverifikasi. Tautan verifikasi telah dikirim.');
  }

  // Pesan error Firebase -> bahasa Indonesia
  static pesan(error: unknown): string {
    const e = error as { code?: string };
    switch (e?.code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email atau kata sandi salah.';
      case 'auth/invalid-email':
        return 'Format email tidak valid.';
      case 'auth/email-already-in-use':
        return 'Email ini sudah terdaftar. Coba masuk.';
      case 'auth/weak-password':
        return 'Kata sandi minimal 6 karakter.';
      case 'auth/network-request-failed':
        return 'Tidak ada koneksi internet.';
      case 'auth/operation-not-allowed':
        return 'Login Google belum diaktifkan di Firebase Authentication.';
      case 'auth/unauthorized-domain':
        return 'Domain aplikasi belum diizinkan di Firebase Authentication.';
      case 'auth/popup-blocked':
        return 'Popup Google diblokir browser. Izinkan popup lalu coba lagi.';
      case 'auth/popup-closed-by-user':
        return 'Proses login Google dibatalkan.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan. Coba lagi beberapa saat.';
      default:
        return error instanceof Error ? error.message : 'Terjadi kesalahan. Coba lagi.';
    }
  }
}
