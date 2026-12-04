import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import AdminLogin from '@/app/page';
import AdminIndex from '@/app/admin/page';
import DashboardPage from '@/app/admin/dashboard/page';
import { NAV_CATEGORIES } from '@/shared/ui/admin/sidebar';

const mockPush = jest.fn();
const mockReplace = jest.fn();
const mockRedirect = jest.fn();
let mockNextParam: string | null = null;

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace }),
  useSearchParams: () => ({
    get: (key: string) => (key === 'next' ? mockNextParam : null),
  }),
  redirect: (url: string) => {
    mockRedirect(url);
    throw new Error(`NEXT_REDIRECT:${url}`);
  },
}));

describe('admin default landing redirect to /admin/support-chat', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    mockNextParam = null;
    global.fetch = jest.fn().mockImplementation((input: RequestInfo | URL) => {
      if (String(input).includes('/api/admin/session')) {
        return Promise.resolve({ ok: false, status: 401, json: async () => ({}) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ ok: true }) });
    }) as unknown as typeof fetch;
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('redirects /admin/dashboard directly to /admin/support-chat without rendering dashboard widgets', () => {
    expect(() => DashboardPage()).toThrow('NEXT_REDIRECT:/admin/support-chat');
    expect(mockRedirect).toHaveBeenCalledWith('/admin/support-chat');
  });

  it('redirects /admin to /admin/support-chat', async () => {
    render(<AdminIndex />);
    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/admin/support-chat');
    });
  });

  it('redirects login to /admin/support-chat by default', async () => {
    const user = userEvent.setup();
    render(<AdminLogin />);

    await user.type(screen.getByLabelText('이메일'), 'ops@example.com');
    await user.type(screen.getByLabelText('비밀번호'), 'secret-pass');
    await user.click(screen.getByRole('button', { name: '관리자 로그인' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/admin/support-chat');
    });
  });

  it('redirects login to /admin/support-chat when next=/admin/dashboard', async () => {
    const user = userEvent.setup();
    mockNextParam = '/admin/dashboard';
    render(<AdminLogin />);

    await user.type(screen.getByLabelText('이메일'), 'ops@example.com');
    await user.type(screen.getByLabelText('비밀번호'), 'secret-pass');
    await user.click(screen.getByRole('button', { name: '관리자 로그인' }));

    await waitFor(() => {
      expect(mockReplace).toHaveBeenCalledWith('/admin/support-chat');
    });
  });

  it('removes /admin/dashboard from sidebar navigation categories', () => {
    const allHrefs = NAV_CATEGORIES.flatMap((cat) =>
      cat.items.flatMap((item) => ('children' in item ? item.children.map((c) => c.href) : [item.href])),
    );
    expect(allHrefs).not.toContain('/admin/dashboard');
  });
});
