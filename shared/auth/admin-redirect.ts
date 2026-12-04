export const DEFAULT_ADMIN_HOME = '/admin/support-chat';

/**
 * 슬랙 등 외부 알림·북마크에 남아 있는 구 어드민 경로(/support/<id>, /admin/dashboard 등)를
 * 현재 App Router 경로(/admin/...)로 변환한다.
 */
export function resolveLegacyAdminPath(pathname: string, search = ''): string | null {
  if (pathname === '/admin/dashboard' || pathname === '/admin/dashboard/') {
    return DEFAULT_ADMIN_HOME;
  }

  if (pathname === '/support' || pathname === '/support/') {
    return `/admin/support-chat${search}`;
  }

  const supportMatch = /^\/support\/([^/]+)\/?$/.exec(pathname);
  if (supportMatch) {
    let sessionId = supportMatch[1];
    try {
      sessionId = decodeURIComponent(sessionId);
    } catch {
      // keep raw segment if malformed percent-encoding
    }
    const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
    if (sessionId) {
      params.set('session', sessionId);
    }
    const qs = params.toString();
    return qs ? `/admin/support-chat?${qs}` : '/admin/support-chat';
  }

  return null;
}

/**
 * 로그인 후 이동할 안전한 어드민 경로만 허용한다(오픈 리다이렉트 방지).
 */
export function getSafeAdminRedirectPath(
  value: string | null | undefined,
  fallback: string = DEFAULT_ADMIN_HOME,
): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (trimmed.startsWith('//') || trimmed.includes('\\')) return fallback;
  if (/[\r\n\t]/.test(trimmed)) return fallback;

  const queryIndex = trimmed.indexOf('?');
  const hashIndex = trimmed.indexOf('#');
  const splitIndex =
    queryIndex === -1
      ? hashIndex
      : hashIndex === -1
        ? queryIndex
        : Math.min(queryIndex, hashIndex);

  const pathname = splitIndex === -1 ? trimmed : trimmed.slice(0, splitIndex);
  const suffix = splitIndex === -1 ? '' : trimmed.slice(splitIndex);
  const search =
    queryIndex === -1
      ? ''
      : hashIndex !== -1 && hashIndex > queryIndex
        ? trimmed.slice(queryIndex, hashIndex)
        : trimmed.slice(queryIndex);
  const hash = hashIndex === -1 ? '' : trimmed.slice(hashIndex);

  const legacyResolved = resolveLegacyAdminPath(pathname, search);
  if (legacyResolved) {
    return `${legacyResolved}${hash}`;
  }

  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) {
    return fallback;
  }

  return `${pathname}${suffix}`;
}

/**
 * 세션 만료·미인증 상태에서 로그인 화면으로 보낼 때 현재 어드민 경로를 `next`로 보존한다.
 */
export function buildAdminLoginUrl(currentPathWithSearch: string | null | undefined): string {
  const safePath = getSafeAdminRedirectPath(currentPathWithSearch, '');
  if (!safePath || safePath === '/admin' || safePath === DEFAULT_ADMIN_HOME) {
    return '/';
  }
  return `/?next=${encodeURIComponent(safePath)}`;
}
