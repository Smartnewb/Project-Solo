import {
  buildAdminLoginUrl,
  DEFAULT_ADMIN_HOME,
  getSafeAdminRedirectPath,
  resolveLegacyAdminPath,
} from '@/shared/auth/admin-redirect';

describe('admin-redirect', () => {
  describe('resolveLegacyAdminPath', () => {
    it('maps /support/<sessionId> to /admin/support-chat?session=<sessionId>', () => {
      expect(resolveLegacyAdminPath('/support/sess-123')).toBe(
        '/admin/support-chat?session=sess-123',
      );
      expect(resolveLegacyAdminPath('/support/sess-123/')).toBe(
        '/admin/support-chat?session=sess-123',
      );
    });

    it('preserves existing query params when mapping /support/<sessionId>', () => {
      expect(resolveLegacyAdminPath('/support/sess-123', '?country=jp')).toBe(
        '/admin/support-chat?country=jp&session=sess-123',
      );
    });

    it('maps /support root to /admin/support-chat', () => {
      expect(resolveLegacyAdminPath('/support')).toBe('/admin/support-chat');
      expect(resolveLegacyAdminPath('/support/', '?session=abc')).toBe(
        '/admin/support-chat?session=abc',
      );
    });

    it('maps removed /admin/dashboard path to DEFAULT_ADMIN_HOME (/admin/support-chat)', () => {
      expect(DEFAULT_ADMIN_HOME).toBe('/admin/support-chat');
      expect(resolveLegacyAdminPath('/admin/dashboard')).toBe('/admin/support-chat');
      expect(resolveLegacyAdminPath('/admin/dashboard/')).toBe('/admin/support-chat');
      expect(getSafeAdminRedirectPath('/admin/dashboard')).toBe('/admin/support-chat');
    });

    it('returns null for non-legacy paths', () => {
      expect(resolveLegacyAdminPath('/admin/reports')).toBeNull();
      expect(resolveLegacyAdminPath('/unknown')).toBeNull();
    });
  });

  describe('getSafeAdminRedirectPath', () => {
    it('allows valid /admin/* paths with query and hash', () => {
      expect(getSafeAdminRedirectPath('/admin/reports?reportId=r-1&tab=cross-border')).toBe(
        '/admin/reports?reportId=r-1&tab=cross-border',
      );
      expect(getSafeAdminRedirectPath('/admin/users/appearance?userId=u-1#top')).toBe(
        '/admin/users/appearance?userId=u-1#top',
      );
    });

    it('normalizes legacy /support/<id> paths passed in next', () => {
      expect(getSafeAdminRedirectPath('/support/sess-42')).toBe(
        '/admin/support-chat?session=sess-42',
      );
    });

    it('rejects open redirects and non-admin prefixes', () => {
      expect(getSafeAdminRedirectPath(null)).toBe(DEFAULT_ADMIN_HOME);
      expect(getSafeAdminRedirectPath('//evil.example/admin')).toBe(DEFAULT_ADMIN_HOME);
      expect(getSafeAdminRedirectPath('https://evil.example/admin')).toBe(DEFAULT_ADMIN_HOME);
      expect(getSafeAdminRedirectPath('/admin-evil')).toBe(DEFAULT_ADMIN_HOME);
      expect(getSafeAdminRedirectPath('/admin\\evil')).toBe(DEFAULT_ADMIN_HOME);
    });
  });

  describe('buildAdminLoginUrl', () => {
    it('preserves deep link path and query in ?next=', () => {
      expect(buildAdminLoginUrl('/admin/reports?reportId=r-9')).toBe(
        `/?next=${encodeURIComponent('/admin/reports?reportId=r-9')}`,
      );
    });

    it('maps legacy /support/<id> into ?next=', () => {
      expect(buildAdminLoginUrl('/support/sess-9')).toBe(
        `/?next=${encodeURIComponent('/admin/support-chat?session=sess-9')}`,
      );
    });

    it('returns bare / for home or invalid paths', () => {
      expect(buildAdminLoginUrl('/admin/support-chat')).toBe('/');
      expect(buildAdminLoginUrl('/admin/dashboard')).toBe('/');
      expect(buildAdminLoginUrl('/admin')).toBe('/');
      expect(buildAdminLoginUrl('')).toBe('/');
      expect(buildAdminLoginUrl('https://evil.example')).toBe('/');
    });
  });
});
