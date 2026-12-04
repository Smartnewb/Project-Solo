import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL || 'admin@test.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD || 'admin1234';

async function loginAsAdmin(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.fill('input[type="email"], input[name="email"]', ADMIN_EMAIL);
  await page.fill('input[type="password"], input[name="password"]', ADMIN_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL('**/admin/support-chat', { timeout: 15000 });
}

test.describe('Admin Default Landing & Sidebar E2E', () => {
  test.beforeEach(async ({ page }) => {
    await loginAsAdmin(page);
  });

  test('/admin/dashboard 직접 접근 시 /admin/support-chat으로 리다이렉트된다', async ({ page }) => {
    await page.goto('/admin/dashboard');
    await page.waitForURL('**/admin/support-chat', { timeout: 15000 });
    expect(page.url()).toContain('/admin/support-chat');
  });

  test('사이드바에 /admin/dashboard 메뉴가 없고 고객상담 링크가 표시된다', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    await expect(page.locator('a[href="/admin/dashboard"]')).toHaveCount(0);
    await expect(page.locator('a[href="/admin/support-chat"]').first()).toBeVisible({ timeout: 10000 });
  });

  test('사이드바에서 사용자 관리 페이지로 이동', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // 사이드바에서 사용자 관리 링크 클릭
    await page.click('a[href="/admin/users/appearance"]');
    await page.waitForURL('**/admin/users/appearance', { timeout: 15000 });
    await page.waitForLoadState('networkidle');

    expect(page.url()).toContain('/admin/users/appearance');
  });

  test('사이드바에서 배너 관리 페이지로 이동', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    await page.click('a[href="/admin/banners"]');
    await page.waitForURL('**/admin/banners', { timeout: 15000 });
    await page.waitForLoadState('networkidle');

    expect(page.url()).toContain('/admin/banners');
  });

  test('사이드바에서 매칭 관리 페이지로 이동', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    await page.click('a[href="/admin/matching-management"]');
    await page.waitForURL('**/admin/matching-management', { timeout: 15000 });
    await page.waitForLoadState('networkidle');

    expect(page.url()).toContain('/admin/matching-management');
  });

  test('에러 발생 시에도 페이지가 크래시하지 않는다', async ({ page }) => {
    await page.waitForLoadState('networkidle');

    // 페이지가 빈 화면이 아닌지 확인 (에러 바운더리 없이 완전히 흰 화면이면 실패)
    const bodyText = await page.locator('body').innerText();
    expect(bodyText.trim().length).toBeGreaterThan(0);
  });
});
