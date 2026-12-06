import { Injectable } from '@angular/core';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import { auth } from './firebase.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  login(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
  }

  register(email: string, password: string) {
    return createUserWithEmailAndPassword(auth, email, password);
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
      const stop = onAuthStateChanged(auth, (u) => {
        stop();
        resolve(u);
      });
    });
  }

  // Pesan error Firebase -> bahasa Indonesia
  static pesan(e: any): string {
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
      default:
        return 'Terjadi kesalahan. Coba lagi.';
    }
  }
}
