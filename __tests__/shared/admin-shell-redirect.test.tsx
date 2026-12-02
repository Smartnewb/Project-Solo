import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AdminShell } from '@/shared/ui/admin/admin-shell';

const mockReplace = jest.fn();
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
  }),
  usePathname: () => '/admin/reports',
}));

jest.mock('@/shared/ui/admin/sidebar', () => ({
  AdminSidebar: () => <nav />,
}));

jest.mock('@/shared/ui/admin/admin-country-selector', () => ({
  AdminCountrySelectorModal: () => null,
}));

jest.mock('@/shared/ui/admin/command-search', () => ({
  CommandSearch: () => null,
}));

describe('AdminShell session expiration redirect', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    mockReplace.mockReset();
    mockPush.mockReset();
    window.history.replaceState({}, '', '/admin/reports?reportId=rep-123&tab=cross-border');
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('preserves current path and query in ?next= when /api/admin/session returns 401', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: 'Session expired' }),
    }) as unknown as typeof fetch;

    render(
      <AdminShell>
        <div>content</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith(
        `/?next=${encodeURIComponent('/admin/reports?reportId=rep-123&tab=cross-border')}`,
      );
    });
    expect(mockPush).not.toHaveBeenCalled();
  });
});
