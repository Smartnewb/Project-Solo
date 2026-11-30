import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import ProfileImageAuditPage from '@/app/admin/profile-image-audit/profile-image-audit-v2';
import { profileImageAudit, userReview } from '@/app/services/admin';
import type {
  ProfileImageAuditItem,
  ProfileImageAuditUpdateAppearanceTagsResponse,
} from '@/app/services/admin';
import {
  profileImageAuditBulkActionFixture,
  profileImageAuditItemFixture,
  profileImageAuditListFixture,
} from '@/__tests__/app/services/fixtures/profile-image-audit';

jest.mock('@/app/services/admin', () => ({
  profileImageAudit: {
    list: jest.fn(),
    bulkMarkOk: jest.fn(),
    bulkFlagSecondReview: jest.fn(),
    bulkReject: jest.fn(),
    bulkDelete: jest.fn(),
    updateAppearanceTags: jest.fn(),
    buildBlacklistHandoff: jest.fn(),
  },
  userReview: {
    updateUserRank: jest.fn(),
  },
}));

const mockedAudit = profileImageAudit as jest.Mocked<typeof profileImageAudit>;
const mockedUserReview = userReview as jest.Mocked<typeof userReview>;

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeItem(overrides: Partial<ProfileImageAuditItem>): ProfileImageAuditItem {
  return {
    ...profileImageAuditItemFixture,
    ...overrides,
  };
}

describe('ProfileImageAuditPage 1-click quick appearance tags', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedAudit.bulkMarkOk.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedAudit.bulkFlagSecondReview.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedAudit.bulkReject.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedAudit.bulkDelete.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedUserReview.updateUserRank.mockResolvedValue(undefined);
    mockedAudit.buildBlacklistHandoff.mockReturnValue({
      userId: 'male-1',
      reason: '부적절한 프로필 이미지',
      memo: 'male-main-1',
      profileImageIds: ['male-main-1'],
      imageUrls: ['https://cdn.example.com/male-main-1.jpg'],
    });
  });

  it('renders quick appearance tags only on male main-photo cards and defaults gracefully when undefined', async () => {
    mockedAudit.list.mockResolvedValueOnce({
      ...profileImageAuditListFixture,
      data: [
        makeItem({
          profileImageId: 'male-main-1',
          userId: 'male-1',
          profileId: 'profile-male-1',
          userName: '김남성',
          gender: 'MALE',
          isMain: true,
          slotIndex: 0,
          adminAppearanceTags: undefined,
        }),
        makeItem({
          profileImageId: 'male-sub-1',
          userId: 'male-1',
          profileId: 'profile-male-1',
          userName: '김남성',
          gender: 'MALE',
          isMain: false,
          slotIndex: 1,
          adminAppearanceTags: undefined,
        }),
        makeItem({
          profileImageId: 'female-main-1',
          userId: 'female-1',
          profileId: 'profile-female-1',
          userName: '이여성',
          gender: 'FEMALE',
          isMain: true,
          slotIndex: 0,
          adminAppearanceTags: ['vibe_nalti'],
        }),
      ],
      meta: { page: 1, limit: 18, total: 3, totalPages: 1 },
    });

    render(<ProfileImageAuditPage />);

    const cards = await screen.findAllByTestId('profile-image-audit-card');
    expect(cards).toHaveLength(3);

    const maleMainStrip = within(cards[0]).getByTestId('audit-quick-appearance-tags');
    expect(within(maleMainStrip).getByText('외모 퀵 태그 (비공개)')).toBeInTheDocument();
    expect(within(maleMainStrip).getByRole('button', { name: '날티상' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(maleMainStrip).getByRole('button', { name: '아랍상·진한상' })).toHaveAttribute('aria-pressed', 'false');
    expect(within(maleMainStrip).getByRole('button', { name: '두부상' })).toHaveAttribute('aria-pressed', 'false');

    expect(within(cards[1]).queryByTestId('audit-quick-appearance-tags')).not.toBeInTheDocument();
    expect(within(cards[2]).queryByTestId('audit-quick-appearance-tags')).not.toBeInTheDocument();
  });

  it('toggles optimistically, syncs across same-user cards, shows saved indicator, and does not trigger selection or zoom', async () => {
    const user = userEvent.setup();
    const deferred = createDeferred<ProfileImageAuditUpdateAppearanceTagsResponse>();
    mockedAudit.updateAppearanceTags.mockReturnValueOnce(deferred.promise);

    mockedAudit.list.mockResolvedValueOnce({
      ...profileImageAuditListFixture,
      data: [
        makeItem({
          profileImageId: 'male-main-1',
          userId: 'male-1',
          profileId: 'profile-male-1',
          userName: '박준서',
          gender: 'MALE',
          isMain: true,
          slotIndex: 0,
          adminAppearanceTags: ['intensity_tofu'],
        }),
        makeItem({
          profileImageId: 'male-main-1-dup',
          userId: 'male-1',
          profileId: 'profile-male-1',
          userName: '박준서',
          gender: 'MALE',
          isMain: true,
          slotIndex: 0,
          adminAppearanceTags: ['intensity_tofu'],
        }),
      ],
      meta: { page: 1, limit: 18, total: 2, totalPages: 1 },
    });

    render(<ProfileImageAuditPage />);

    const cards = await screen.findAllByTestId('profile-image-audit-card');
    const firstNaltiButton = within(cards[0]).getByRole('button', { name: '날티상' });
    const secondNaltiButton = within(cards[1]).getByRole('button', { name: '날티상' });
    expect(firstNaltiButton).toHaveAttribute('aria-pressed', 'false');
    expect(within(cards[0]).getByRole('button', { name: '두부상' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(firstNaltiButton);

    // Optimistically updated across all cards of the same userId before API resolves
    expect(firstNaltiButton).toHaveAttribute('aria-pressed', 'true');
    expect(secondNaltiButton).toHaveAttribute('aria-pressed', 'true');
    expect(firstNaltiButton).toBeDisabled();
    expect(within(cards[0]).getByTestId('audit-quick-tags-saving')).toHaveTextContent('저장 중...');

    // Never triggers card selection, zoom modal, or detail drawer
    expect(screen.getByRole('checkbox', { name: 'male-main-1 선택' })).not.toBeChecked();
    expect(screen.queryByAltText('male-main-1 프로필 이미지 크게 보기')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: '심사 상세' })).not.toBeInTheDocument();

    // Concurrent second click on same user is ignored while request is in-flight
    await user.click(within(cards[0]).getByRole('button', { name: '아랍상·진한상' }));
    expect(mockedAudit.updateAppearanceTags).toHaveBeenCalledTimes(1);
    expect(mockedAudit.updateAppearanceTags).toHaveBeenCalledWith('male-1', ['vibe_nalti', 'intensity_tofu']);

    deferred.resolve({ data: { userId: 'male-1', tags: ['vibe_nalti', 'intensity_tofu'] } });

    expect(await screen.findByText('박준서 외모 태그 [날티상] 추가 저장됨')).toBeInTheDocument();
    expect(within(cards[0]).getByTestId('audit-quick-tags-saved')).toHaveTextContent('✓ 저장됨');
    expect(firstNaltiButton).toBeEnabled();
  });

  it('rolls back cleanly and shows error alert when PATCH fails without clobbering other users', async () => {
    const user = userEvent.setup();
    const deferredUser1 = createDeferred<ProfileImageAuditUpdateAppearanceTagsResponse>();
    mockedAudit.updateAppearanceTags
      .mockReturnValueOnce(deferredUser1.promise)
      .mockResolvedValueOnce({
        data: { userId: 'male-2', tags: ['intensity_bold'] },
      });

    mockedAudit.list.mockResolvedValueOnce({
      ...profileImageAuditListFixture,
      data: [
        makeItem({
          profileImageId: 'male-main-1',
          userId: 'male-1',
          profileId: 'profile-male-1',
          userName: '실패유저',
          gender: 'MALE',
          isMain: true,
          slotIndex: 0,
          adminAppearanceTags: [],
        }),
        makeItem({
          profileImageId: 'male-main-2',
          userId: 'male-2',
          profileId: 'profile-male-2',
          userName: '성공유저',
          gender: 'MALE',
          isMain: true,
          slotIndex: 0,
          adminAppearanceTags: [],
        }),
      ],
      meta: { page: 1, limit: 18, total: 2, totalPages: 1 },
    });

    render(<ProfileImageAuditPage />);

    const cards = await screen.findAllByTestId('profile-image-audit-card');
    const user1Nalti = within(cards[0]).getByRole('button', { name: '날티상' });
    const user2Bold = within(cards[1]).getByRole('button', { name: '아랍상·진한상' });

    await user.click(user1Nalti);
    expect(user1Nalti).toHaveAttribute('aria-pressed', 'true');

    // Other user's card stays interactive while user 1 is saving
    await user.click(user2Bold);
    await waitFor(() => {
      expect(mockedAudit.updateAppearanceTags).toHaveBeenCalledWith('male-2', ['intensity_bold']);
    });
    expect(user2Bold).toHaveAttribute('aria-pressed', 'true');

    // User 1 fails -> rolls back user 1 only, keeping user 2 intact
    deferredUser1.reject(new Error('서버 저장 실패'));

    expect(await screen.findByText('서버 저장 실패')).toBeInTheDocument();
    expect(user1Nalti).toHaveAttribute('aria-pressed', 'false');
    expect(user1Nalti).toBeEnabled();
    expect(user2Bold).toHaveAttribute('aria-pressed', 'true');
  });

  it('sends lastLoginWithinDays=30 only when the recent 30d active checkbox is checked', async () => {
    const user = userEvent.setup();
    mockedAudit.list.mockResolvedValue({
      ...profileImageAuditListFixture,
      data: [
        makeItem({
          profileImageId: 'male-main-1',
          userId: 'male-1',
          gender: 'MALE',
          isMain: true,
          slotIndex: 0,
        }),
      ],
      meta: { page: 1, limit: 18, total: 1, totalPages: 1 },
    });

    render(<ProfileImageAuditPage />);
    await screen.findByTestId('profile-image-audit-card');

    expect(mockedAudit.list).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ lastLoginWithinDays: expect.anything() }),
    );

    const recentCheckbox = screen.getByRole('checkbox', { name: '최근 30일 접속' });
    await user.click(recentCheckbox);

    await waitFor(() => {
      expect(mockedAudit.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, lastLoginWithinDays: 30 }),
      );
    });

    await user.click(recentCheckbox);
    await waitFor(() => {
      expect(mockedAudit.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1, lastLoginWithinDays: undefined }),
      );
    });
  });
});
