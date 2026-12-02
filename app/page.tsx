'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { DEFAULT_ADMIN_HOME, getSafeAdminRedirectPath } from '@/shared/auth/admin-redirect';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = getSafeAdminRedirectPath(searchParams.get('next'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/admin/session')
      .then((res) => {
        if (!cancelled && res.ok) {
          router.replace(redirectPath);
        }
      })
      .catch(() => {
        // 세션 조회 실패 시 수동 로그인 폼 유지
      });
    return () => {
      cancelled = true;
    };
  }, [redirectPath, router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setError(null);
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, ...(otpCode ? { otpCode } : {}) }),
      });

      if (!res.ok) {
        if (otpCode) setOtpCode('');
        const body = await res.json().catch(() => null);
        throw new Error(body?.error || '로그인에 실패했습니다.');
      }

      router.replace(redirectPath);
    } catch (err: unknown) {
      if (err instanceof TypeError && err.message.includes('fetch')) {
        setError('네트워크 연결을 확인해주세요.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('로그인에 실패했습니다.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-white p-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-[28px] font-bold leading-[1.43] text-[#222222]">Sometime</h1>
          <p className="mt-2 text-base text-[#6a6a6a]">관리자 대시보드</p>
          {redirectPath !== DEFAULT_ADMIN_HOME && (
            <p className="mt-3 rounded-full bg-[#f7f7f7] px-3 py-1 text-sm text-[#3f3f3f]">
              로그인 후 요청한 관리자 화면으로 이동합니다.
            </p>
          )}
        </div>

        <div className="space-y-6 rounded-[14px] border border-[#dddddd] bg-white p-8 shadow-card">
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label htmlFor="admin-email" className="mb-1 block text-base text-[#3f3f3f]">
                이메일
              </label>
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="min-h-14 w-full rounded-lg border border-[#dddddd] px-4 py-3 text-[#222222] placeholder:text-[#6a6a6a] focus:border-[#222222] focus:outline-none"
                placeholder="관리자 이메일을 입력하세요"
                required
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="mb-1 block text-base text-[#3f3f3f]">
                비밀번호
              </label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="min-h-14 w-full rounded-lg border border-[#dddddd] px-4 py-3 text-[#222222] placeholder:text-[#6a6a6a] focus:border-[#222222] focus:outline-none"
                placeholder="비밀번호를 입력하세요"
                required
              />
            </div>

            <div>
              <label htmlFor="admin-otp" className="mb-1 block text-base text-[#3f3f3f]">
                인증 번호
              </label>
              <input
                id="admin-otp"
                name="otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="min-h-14 w-full rounded-lg border border-[#dddddd] px-4 py-3 text-[#222222] placeholder:text-[#6a6a6a] focus:border-[#222222] focus:outline-none"
                placeholder="1Password의 6자리 번호"
              />
              <p className="mt-1 text-sm text-[#6a6a6a]">인증 번호를 등록한 관리자만 입력합니다.</p>
            </div>

            {error && <div className="text-sm text-[#c13515]">{error}</div>}

            <button
              type="submit"
              className="min-h-12 w-full rounded-lg bg-[#ff385c] px-6 py-[14px] text-base font-medium text-white transition-colors hover:bg-[#e00b41] disabled:bg-[#ffd1da]"
              disabled={isLoading}
            >
              {isLoading ? '로그인 중...' : '관리자 로그인'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AdminLogin() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f7f7f7] px-4">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#dddddd] border-t-[#222222]" />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
