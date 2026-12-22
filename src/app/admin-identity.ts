export const ADMIN_EMAIL = 'destrinrahmadani@gmail.com';

export function hasConfiguredAdminAccess(
  email: string | null,
  emailVerified: boolean,
  claims: Record<string, unknown>
): boolean {
  const normalizedEmail = email?.trim().toLowerCase();
  const tokenEmail = claims['email'];
  const firebaseClaim = claims['firebase'];
  const signInProvider =
    typeof firebaseClaim === 'object' &&
    firebaseClaim !== null &&
    'sign_in_provider' in firebaseClaim
      ? firebaseClaim.sign_in_provider
      : undefined;

  return normalizedEmail === ADMIN_EMAIL &&
    emailVerified &&
    typeof tokenEmail === 'string' &&
    tokenEmail.trim().toLowerCase() === ADMIN_EMAIL &&
    claims['email_verified'] === true &&
    signInProvider === 'google.com';
}
