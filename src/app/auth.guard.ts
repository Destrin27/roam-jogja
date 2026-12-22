import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

// Halaman di balik guard hanya bisa dibuka setelah login
export const authGuard: CanActivateFn = async () => {
  const authService = inject(AuthService); // inject() harus sebelum await
  const router = inject(Router);
  const user = await authService.waitForUser();
  if (user?.emailVerified) return true;
  return router.createUrlTree(['/login'], {
    queryParams: user ? { verifyEmail: '1' } : undefined,
  });
};
