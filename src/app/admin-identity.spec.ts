import { describe, expect, it } from 'vitest';
import { ADMIN_EMAIL, hasConfiguredAdminAccess } from './admin-identity';

describe('hasConfiguredAdminAccess', () => {
  const claims = {
    email: ADMIN_EMAIL,
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
  };

  it('grants access to the configured verified Google account without a custom admin claim', () => {
    expect(hasConfiguredAdminAccess(ADMIN_EMAIL, true, claims)).toBe(true);
    expect(hasConfiguredAdminAccess(` ${ADMIN_EMAIL.toUpperCase()} `, true, claims)).toBe(true);
  });

  it('rejects other emails, unverified emails, or non-Google sign-in', () => {
    expect(hasConfiguredAdminAccess('other@example.com', true, claims)).toBe(false);
    expect(hasConfiguredAdminAccess(ADMIN_EMAIL, false, claims)).toBe(false);
    expect(hasConfiguredAdminAccess(ADMIN_EMAIL, true, { ...claims, email: 'other@example.com' })).toBe(false);
    expect(hasConfiguredAdminAccess(ADMIN_EMAIL, true, {
      ...claims,
      firebase: { sign_in_provider: 'password' },
    })).toBe(false);
  });
});
