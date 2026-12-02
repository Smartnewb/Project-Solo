jest.mock('@/shared/lib/http/admin-fetch', () => ({
  adminDelete: jest.fn(),
  adminGet: jest.fn(),
  adminPost: jest.fn(),
  adminPatch: jest.fn(),
  adminRequest: jest.fn(),
}));

import { userAppearance } from '@/app/services/admin/users';
import { adminDelete, adminGet, adminPost, adminPatch } from '@/shared/lib/http/admin-fetch';

describe('userAppearance service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not require a response body when updating appearance grade', async () => {
    (adminPatch as jest.Mock).mockResolvedValue(undefined);

    await expect(userAppearance.setUserAppearanceGrade('123', 'A')).resolves.toBeUndefined();

    expect(adminPatch).toHaveBeenCalledWith('/admin/v2/users/123/appearance', {
      rank: 'A',
    });
  });

  it('requests approved appearance users in newest signup order when sort is provided', async () => {
    (adminGet as jest.Mock).mockResolvedValue({ data: [], meta: { total: 0 } });

    await userAppearance.getUsersWithAppearanceGrade({
      page: 1,
      limit: 10,
      userStatus: 'approved',
      sort: 'newest',
    });

    const requestedUrl = (adminGet as jest.Mock).mock.calls[0][0] as string;
    const query = new URLSearchParams(requestedUrl.split('?')[1]);

    expect(requestedUrl.split('?')[0]).toBe('/admin/v2/users');
    expect(query.get('page')).toBe('1');
    expect(query.get('limit')).toBe('10');
    expect(query.get('userStatus')).toBe('approved');
    expect(query.get('sort')).toBe('newest');
    expect(query.get('filter')).toBe('all');
  });

  it('requests appearance users in recent activity order when selected', async () => {
    (adminGet as jest.Mock).mockResolvedValue({ data: [], meta: { total: 0 } });

    await userAppearance.getUsersWithAppearanceGrade({
      page: 1,
      limit: 10,
      sort: 'lastActive',
    });

    const requestedUrl = (adminGet as jest.Mock).mock.calls[0][0] as string;
    const query = new URLSearchParams(requestedUrl.split('?')[1]);

    expect(query.get('sort')).toBe('lastActive');
  });

  it('normalizes approval mode fields from appearance user list responses', async () => {
    (adminGet as jest.Mock).mockResolvedValue({
      data: [
        {
          userId: 'user-1',
          rank: 'UNKNOWN',
          blind_matching_approved_at: '2026-05-01T00:00:00.000Z',
          approved_photo_count: 0,
          has_approved_photo: false,
          approval_mode: 'BLIND_APPROVED',
          images: [],
        },
        {
          userId: 'user-2',
          rank: 'UNKNOWN',
          approvedPhotoCount: 2,
          hasApprovedPhoto: true,
          approvalMode: 'GRADE_REQUIRED',
          images: [{ imageId: 'img-1', url: 'https://example.com/a.jpg', slotIndex: 0 }],
        },
      ],
      meta: { total: 2 },
    });

    await expect(userAppearance.getUsersWithAppearanceGrade({ page: 1, limit: 10 })).resolves.toEqual({
      data: [
        expect.objectContaining({
          id: 'user-1',
          appearanceGrade: 'UNKNOWN',
          blindMatchingApprovedAt: '2026-05-01T00:00:00.000Z',
          approvedPhotoCount: 0,
          hasApprovedPhoto: false,
          approvalMode: 'BLIND_APPROVED',
        }),
        expect.objectContaining({
          id: 'user-2',
          appearanceGrade: 'UNKNOWN',
          approvedPhotoCount: 2,
          hasApprovedPhoto: true,
          approvalMode: 'GRADE_REQUIRED',
          profileImageUrl: 'https://example.com/a.jpg',
        }),
      ],
      meta: { total: 2 },
    });
  });

  it('caps unclassified user requests at the backend limit', async () => {
    (adminGet as jest.Mock).mockResolvedValue({ data: [], meta: { totalItems: 0 } });

    await userAppearance.getUnclassifiedUsers(1, 335);

    const requestedUrl = (adminGet as jest.Mock).mock.calls[0][0] as string;
    const query = new URLSearchParams(requestedUrl.split('?')[1]);

    expect(requestedUrl.split('?')[0]).toBe('/admin/v2/users');
    expect(query.get('filter')).toBe('ungraded');
    expect(query.get('page')).toBe('1');
    expect(query.get('limit')).toBe('100');
  });

  it('preserves absent approval contract fields for legacy appearance responses', async () => {
    (adminGet as jest.Mock).mockResolvedValue({
      data: [
        {
          userId: 'legacy-user',
          rank: 'UNKNOWN',
          images: [{ imageId: 'img-1', url: 'https://example.com/a.jpg', slotIndex: 0 }],
        },
      ],
      meta: { total: 1 },
    });

    const result = await userAppearance.getUsersWithAppearanceGrade({ page: 1, limit: 10 });

    expect(result.data[0]).toEqual(
      expect.objectContaining({
        id: 'legacy-user',
        appearanceGrade: 'UNKNOWN',
        profileImageUrl: 'https://example.com/a.jpg',
      }),
    );
    expect(result.data[0]).not.toHaveProperty('blindMatchingApprovedAt');
    expect(result.data[0]).not.toHaveProperty('approvedPhotoCount');
    expect(result.data[0]).not.toHaveProperty('hasApprovedPhoto');
  });

  it('sends a default reason when granting gems from appearance admin', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.addUserGems('123', 5);

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/gems/users/123/add', {
      amount: 5,
      reason: '관리자 수동 구슬 지급',
    });
  });

  it('sends a provided reason when granting gems', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.addUserGems('123', 120, '운영 보상');

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/gems/users/123/add', {
      amount: 120,
      reason: '운영 보상',
    });
  });

  it('sends a default reason when deducting gems from appearance admin', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.removeUserGems('123', 3);

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/gems/users/123/deduct', {
      amount: 3,
      reason: '관리자 수동 구슬 차감',
    });
  });

  it('maps ACTIVE account status changes to unsuspend', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.updateAccountStatus('123', 'ACTIVE');

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/unsuspend', {});
  });

  it('maps suspended account status changes to suspend', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.updateAccountStatus('123', 'SUSPENDED', '운영 정지');

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/suspend', {
      reason: '운영 정지',
      permanent: true,
      sendNotice: true,
    });
  });

  it('suspendUser sends permanent flag when requested', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.suspendUser('123', {
      reason: '영구 정지',
      permanent: true,
    });

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/suspend', {
      reason: '영구 정지',
      permanent: true,
      sendNotice: true,
    });
  });

  it('suspendUser sends durationDays for temporary suspension', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.suspendUser('123', {
      reason: '7일 정지',
      durationDays: 7,
    });

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/suspend', {
      reason: '7일 정지',
      durationDays: 7,
      sendNotice: true,
    });
  });

  it('suspendUser sends sendNotice=false when operator opts out', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.suspendUser('123', {
      reason: '내부 조사',
      permanent: true,
      sendNotice: false,
    });

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/suspend', {
      reason: '내부 조사',
      permanent: true,
      sendNotice: false,
    });
  });

  it('unsuspendUser posts empty body to unsuspend endpoint', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.unsuspendUser('123');

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/unsuspend', {});
  });

  it('updateAccountStatus forwards temporary duration options', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.updateAccountStatus('123', 'SUSPENDED', '기간 정지', {
      durationDays: 14,
    });

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/suspend', {
      reason: '기간 정지',
      durationDays: 14,
      sendNotice: true,
    });
  });

  it('records warning messages as OTHER warnings', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.sendWarningMessage('123', '경고 메모');

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/warning', {
      category: 'OTHER',
      reason: '경고 메모',
    });
  });

  it('sends profile update requests through the dedicated POST route', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.sendProfileUpdateRequest('123', '프로필을 수정해주세요.');

    expect(adminPost).toHaveBeenCalledWith('/admin/v2/users/123/profile-update-request', {
      message: '프로필을 수정해주세요.',
    });
  });

  it('uses the instagram error set/reset endpoints', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.setInstagramError('123');
    await userAppearance.resetInstagramError('123');

    expect(adminPost).toHaveBeenNthCalledWith(1, '/admin/v2/users/123/instagram-error', {});
    expect(adminPost).toHaveBeenNthCalledWith(2, '/admin/v2/users/123/instagram-reset', {});
  });

  it('대학/직장 서류 승인·반려 요청에 type을 함께 보낸다', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.approveUniversityVerification('123', 'workplace');
    await userAppearance.rejectUniversityVerification('123', 'university');

    expect(adminPost).toHaveBeenNthCalledWith(1, '/admin/v2/profile-review/university-verification/approve', {
      userId: '123',
      type: 'workplace',
    });
    expect(adminPost).toHaveBeenNthCalledWith(2, '/admin/v2/profile-review/university-verification/reject', {
      userId: '123',
      type: 'university',
    });
  });

  it('type 없이 부르면 승인·반려 요청 body에 type을 넣지 않는다', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    await userAppearance.approveUniversityVerification('123');
    await userAppearance.rejectUniversityVerification('123');

    expect(adminPost).toHaveBeenNthCalledWith(1, '/admin/v2/profile-review/university-verification/approve', {
      userId: '123',
    });
    expect(adminPost).toHaveBeenNthCalledWith(2, '/admin/v2/profile-review/university-verification/reject', {
      userId: '123',
    });
  });

  it('reviewTarget(submission/legacy)을 승인·반려 요청 body에 그대로 전달한다', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    const submissionTarget = {
      kind: 'submission' as const,
      id: 'sub-101',
      version: '2026-12-01T00:00:00.000Z',
    };
    const legacyTarget = {
      kind: 'legacy' as const,
      id: 'legacy-202',
      version: 'v3',
    };

    await userAppearance.approveUniversityVerification('123', 'university', {
      reviewTarget: submissionTarget,
    });
    await userAppearance.rejectUniversityVerification('456', 'workplace', {
      reviewTarget: legacyTarget,
    });

    expect(adminPost).toHaveBeenNthCalledWith(1, '/admin/v2/profile-review/university-verification/approve', {
      userId: '123',
      type: 'university',
      reviewTarget: submissionTarget,
    });
    expect(adminPost).toHaveBeenNthCalledWith(2, '/admin/v2/profile-review/university-verification/reject', {
      userId: '456',
      type: 'workplace',
      reviewTarget: legacyTarget,
    });
  });

  it('직장 서류 승인 시 reviewTarget과 공식 회사명(companyName)을 동시 전달하고 공개 플래그는 보내지 않는다', async () => {
    (adminPost as jest.Mock).mockResolvedValue({ data: { success: true } });

    const reviewTarget = {
      kind: 'submission' as const,
      id: 'sub-work-1',
      version: 'v2',
    };

    await userAppearance.approveUniversityVerification('789', 'workplace', {
      reviewTarget,
      companyName: ' 삼성전자 ',
    });
    await userAppearance.approveUniversityVerification('789', 'workplace', {
      reviewTarget,
      companyName: '   ',
    });
    await userAppearance.approveUniversityVerification('789', 'workplace', '카카오');

    expect(adminPost).toHaveBeenNthCalledWith(1, '/admin/v2/profile-review/university-verification/approve', {
      userId: '789',
      type: 'workplace',
      companyName: '삼성전자',
      reviewTarget,
    });
    expect(adminPost).toHaveBeenNthCalledWith(2, '/admin/v2/profile-review/university-verification/approve', {
      userId: '789',
      type: 'workplace',
      reviewTarget,
    });
    expect(adminPost).toHaveBeenNthCalledWith(3, '/admin/v2/profile-review/university-verification/approve', {
      userId: '789',
      type: 'workplace',
      companyName: '카카오',
    });
  });

  it('직장 공식 회사명 카탈로그 조회 및 철회 엔드포인트를 호출한다', async () => {
    (adminGet as jest.Mock).mockResolvedValue({
      data: { companies: [{ name: '삼성전자', category: 'IT/전자' }] },
    });
    (adminDelete as jest.Mock).mockResolvedValue({
      data: { success: true, cleared: true, message: 'ok' },
    });

    const companies = await userAppearance.getWorkplaceCompanies();
    const cleared = await userAppearance.clearWorkplaceCompany('user/123');

    expect(adminGet).toHaveBeenCalledWith('/admin/v2/profile-review/workplace-companies');
    expect(companies).toEqual([{ name: '삼성전자', category: 'IT/전자' }]);
    expect(adminDelete).toHaveBeenCalledWith('/admin/v2/profile-review/workplace-company/user%2F123');
    expect(cleared).toEqual({ success: true, cleared: true, message: 'ok' });
  });

  it('getUniversityVerificationPending 응답의 reviewTarget을 항목에 그대로 보존한다', async () => {
    const reviewTarget = {
      kind: 'submission' as const,
      id: 'sub-999',
      version: 'ver-1',
    };
    (adminGet as jest.Mock).mockResolvedValue({
      data: {
        users: [
          {
            id: 'user-1',
            name: '홍길동',
            reviewTarget,
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: 'pending',
        counts: { pending: 1, postReview: 0 },
      },
    });

    const result = await userAppearance.getUniversityVerificationPending({
      page: 1,
      limit: 10,
      queue: 'pending',
    });

    expect(adminGet).toHaveBeenCalledWith(
      '/admin/v2/profile-review/university-verification/pending?page=1&limit=10&queue=pending',
    );
    expect(result.users?.[0]?.reviewTarget).toEqual(reviewTarget);
  });

  it('derives accountStatus from isSuspended in user details', async () => {
    (adminGet as jest.Mock).mockResolvedValue({
      data: {
        userId: '123',
        rank: 'A',
        isSuspended: true,
        status: 'approved',
        statusAt: 'instagramerror',
        images: [],
      },
    });

    await expect(userAppearance.getUserDetails('123')).resolves.toEqual(
      expect.objectContaining({
        id: '123',
        appearanceGrade: 'A',
        accountStatus: 'SUSPENDED',
        approvalStatus: 'APPROVED',
        statusAt: 'instagramerror',
      }),
    );
  });
});
