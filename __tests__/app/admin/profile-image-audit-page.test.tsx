import {selectHeroValue,heroSelectTrigger} from '@/app/admin/content/test-utils/hero-select';
import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import ProfileImageAuditPage from '@/app/admin/profile-image-audit/profile-image-audit-v2';
import { profileImageAudit, userReview } from '@/app/services/admin';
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

describe('ProfileImageAuditPage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedAudit.list.mockResolvedValue({
      ...profileImageAuditListFixture,
      data: [
        profileImageAuditItemFixture,
        {
          ...profileImageAuditItemFixture,
          profileImageId: 'profile-image-2',
          imageId: 'image-2',
          imageUrl: 'https://cdn.example.com/profile-image-2.jpg',
          thumbnailUrl: null,
          profileRank: 'B',
          age: 22,
          gender: 'MALE',
          universityName: '연세대학교',
          slotIndex: 1,
          isMain: false,
          hasReport: false,
        },
      ],
      meta: { page: 1, limit: 18, total: 2, totalPages: 1 },
    });
    mockedAudit.bulkMarkOk.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedAudit.bulkFlagSecondReview.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedAudit.bulkReject.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedAudit.bulkDelete.mockResolvedValue(profileImageAuditBulkActionFixture);
    mockedUserReview.updateUserRank.mockResolvedValue(undefined);
    mockedAudit.buildBlacklistHandoff.mockReturnValue({
      userId: 'user-1',
      reason: '부적절한 프로필 이미지',
      memo: 'profile-image-1',
      profileImageIds: ['profile-image-1'],
      imageUrls: ['https://cdn.example.com/profile-image-1.jpg'],
    });
  });

  it('renders the Todo 5 read grid and detail drawer at image grain', async () => {
    const user = userEvent.setup();
    const auditItems = Array.from({ length: 18 }, (_, index) => ({
      ...profileImageAuditItemFixture,
      profileImageId: `profile-image-${index + 1}`,
      imageId: `image-${index + 1}`,
      imageUrl: `https://cdn.example.com/profile-image-${index + 1}.jpg`,
      thumbnailUrl: `https://cdn.example.com/profile-image-${index + 1}-thumb.jpg`,
      userId: index === 0 ? 'user-1' : `user-${index + 1}`,
      profileId: index === 0 ? 'profile-1' : `profile-${index + 1}`,
      age: index === 0 ? 24 : 30 + index,
      gender: index % 2 === 0 ? 'FEMALE' : 'MALE',
      universityName: index === 0 ? '서울대학교' : '연세대학교',
      slotIndex: index % 4,
      isMain: index === 0,
    }));
    mockedAudit.list.mockResolvedValueOnce({
      ...profileImageAuditListFixture,
      data: auditItems,
      meta: { page: 1, limit: 18, total: 18, totalPages: 1 },
    });

    render(<ProfileImageAuditPage />);

    expect(await screen.findByRole('heading', { level: 1, name: '프로필 이미지 전수검사' })).toBeInTheDocument();
    expect(await screen.findAllByTestId('profile-image-audit-card')).toHaveLength(18);
    expect(await screen.findByText('서울대학교')).toBeInTheDocument();
    expect(screen.getByText('24세 · 여성')).toBeInTheDocument();
    expect(screen.getByText('대표 사진')).toBeInTheDocument();
    expect(screen.getAllByText('관리자 승인').length).toBeGreaterThan(0);
    expect(screen.getAllByText('자동 승인 · 88점').length).toBeGreaterThan(0);
    expect(screen.getAllByText('미검수').length).toBeGreaterThan(0);

    const detailButton = screen.getAllByRole('button', { name: '심사 상세 보기' })[0];
    if (!detailButton) throw new Error('detail button was not rendered');
    await user.click(detailButton);

    expect(await screen.findByRole('heading', { name: '심사 상세' })).toBeInTheDocument();
    expect(screen.getByText('연관 사진')).toBeInTheDocument();
    expect(screen.getByAltText('연관 사진 2')).toBeInTheDocument();
    expect(screen.getByText('신고 1회')).toBeInTheDocument();
    expect(screen.getByText('학교 인증')).toBeInTheDocument();
    expect(screen.getByText('구매 이력')).toBeInTheDocument();
    expect(screen.getByText('가입일')).toBeInTheDocument();
    expect(screen.getByText('좋아요')).toBeInTheDocument();
    expect(screen.getByText('매칭')).toBeInTheDocument();
    expect(screen.getByText('채팅')).toBeInTheDocument();
    expect(screen.getByText('이전 거절 이력')).toBeInTheDocument();
    expect(screen.getByText('거절된 이미지 이력')).toBeInTheDocument();
    expect(screen.getByText('소개글')).toBeInTheDocument();
    expect(screen.getByText('검증 점수')).toBeInTheDocument();
    expect(screen.getByText('자동 판정')).toBeInTheDocument();
    expect(screen.getByText('판정 사유')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '사용자 상세에서 열기' })).toHaveAttribute(
      'href',
      '/admin/users/appearance?userId=user-1',
    );
  });

  it('renders image-centered audit cards and bulk actions', async () => {
    const user = userEvent.setup();

    render(<ProfileImageAuditPage />);

    expect(await screen.findByRole('heading', { level: 1, name: '프로필 이미지 전수검사' })).toBeInTheDocument();
    expect(mockedAudit.list).toHaveBeenCalledWith(
      expect.objectContaining({ page: 1, limit: 18, auditStatus: 'unreviewed', population: 'regular_photo' }),
    );
    expect(await screen.findByText('서울대학교')).toBeInTheDocument();
    expect(screen.getByText('24세 · 여성')).toBeInTheDocument();
    expect(screen.getByText('등급 A')).toBeInTheDocument();
    expect(screen.getByText('연세대학교')).toBeInTheDocument();
    expect(screen.getByText('등급 B')).toBeInTheDocument();
    expect(screen.getByAltText('profile-image-1 프로필 이미지')).toHaveAttribute(
      'src',
      'https://cdn.example.com/profile-image-1.jpg',
    );

    await user.click(screen.getByRole('button', { name: 'profile-image-1 크게 보기' }));
    expect(screen.getByAltText('profile-image-1 프로필 이미지 크게 보기')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '큰 이미지 닫기' }));
    await waitFor(() => {
      expect(screen.queryByAltText('profile-image-1 프로필 이미지 크게 보기')).not.toBeInTheDocument();
    });

    const firstCard = screen.getAllByTestId('profile-image-audit-card')[0];
    await user.click(within(firstCard).getByRole('button', {name:/등급$/}));
    await user.click(await screen.findByRole('option', {name:'S', exact:true}));
    await waitFor(() => {
      expect(mockedUserReview.updateUserRank).toHaveBeenCalledWith('user-1', 'S');
    });

    expect(screen.getByRole('button', { name: '사진 변경 요청' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '전체선택' })).toBeEnabled();

    await user.click(screen.getByRole('button', { name: '전체선택' }));
    expect(screen.getByRole('checkbox', { name: 'profile-image-1 선택' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'profile-image-2 선택' })).toBeChecked();
    expect(screen.getByText('선택 2장')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '사진 변경 요청' }));
    expect(await screen.findByLabelText('직접 작성')).toHaveValue(
      '더 원활한 매칭을 위해 사진을 변경해주세요!',
    );
    await selectHeroValue('사진 변경 요청 사유','화질 문제로 사진 변경이 필요합니다.');
    await user.click(await screen.findByRole('button', { name: '처리' }));

    await waitFor(() => {
      expect(mockedAudit.bulkReject).toHaveBeenCalledWith({
        profileImageIds: ['profile-image-1', 'profile-image-2'],
        reason: '화질 문제로 사진 변경이 필요합니다.',
      });
    });
  });

  it('sends the server confirmation when deleting a photo and refreshes the list', async () => {
    const user = userEvent.setup();
    render(<ProfileImageAuditPage />);
    await user.click(await screen.findByRole('checkbox', { name: 'profile-image-1 선택' }));
    await user.click(screen.getByRole('button', { name: '즉시 삭제' }));
    await user.click(await screen.findByRole('button', { name: '처리' }));
    await waitFor(() => expect(mockedAudit.bulkDelete).toHaveBeenCalledWith(
      expect.objectContaining({ profileImageIds: ['profile-image-1'], confirmationPhrase: '삭제' }),
    ));
    await waitFor(() => expect(mockedAudit.list).toHaveBeenCalledTimes(2));
  });

  it('removes a restored rejected photo from the rejected list after marking it normal', async () => {
    const user = userEvent.setup();
    let restored = false;
    mockedAudit.list.mockImplementation(async (params) => ({
      data: params?.auditStatus === 'rejected' && !restored
        ? [{ ...profileImageAuditItemFixture, reviewStatus: 'rejected', auditStatus: 'rejected' }]
        : [],
      meta: { page: 1, limit: 18, total: restored ? 0 : 1, totalPages: 1 },
    }));
    mockedAudit.bulkMarkOk.mockImplementation(async () => {
      restored = true;
      return profileImageAuditBulkActionFixture;
    });
    render(<ProfileImageAuditPage />);
    await screen.findByRole('heading', { name: '프로필 이미지 전수검사' });
    await user.click(screen.getByRole('button', { name: '거절됨' }));
    await user.click(await screen.findByRole('checkbox', { name: 'profile-image-1 선택' }));
    expect(screen.getByRole('button', { name: '사진 변경 요청' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: '정상 처리' }));
    await user.click(await screen.findByRole('button', { name: '처리' }));

    await waitFor(() => expect(screen.queryByTestId('profile-image-audit-card')).not.toBeInTheDocument());
    expect(mockedAudit.bulkMarkOk).toHaveBeenCalledTimes(1);
    expect(mockedAudit.bulkMarkOk).toHaveBeenCalledWith({ profileImageIds: ['profile-image-1'] });
    expect(mockedAudit.list).toHaveBeenLastCalledWith(expect.objectContaining({ auditStatus: 'rejected' }));
  });

  it('filters blind profiles and displays the linked original and character side by side', async () => {
    const user = userEvent.setup();
    mockedAudit.list.mockResolvedValue({
      ...profileImageAuditListFixture,
      data: [{ ...profileImageAuditItemFixture, presentationMode: 'BLIND',
        kind: 'profile_image', selectable: true,
        originalImageUrl: 'https://example.com/original.jpg',
        blindImageUrl: 'https://example.com/character.jpg' }],
    });
    render(<ProfileImageAuditPage />);
    await selectHeroValue('볼 회원', 'character_original');

    await waitFor(() => expect(mockedAudit.list).toHaveBeenLastCalledWith(expect.objectContaining({
      population: 'character_original', includeAlreadyAudited: true, auditStatus: undefined,
    })));
    const comparison = await screen.findByTestId('blind-photo-comparison');
    expect(within(comparison).getByRole('img', { name: 'profile-image-1 원본 사진' })).toHaveAttribute('src', 'https://example.com/original.jpg');
    expect(within(comparison).getByRole('img', { name: 'profile-image-1 블라인드 캐릭터' })).toHaveAttribute('src', 'https://example.com/character.jpg');
    await user.click(screen.getByRole('button', { name: 'profile-image-1 크게 보기' }));
    expect(screen.getAllByTestId('blind-photo-comparison')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: '큰 이미지 닫기' }));
    await selectHeroValue('볼 회원', 'regular_photo');
    await waitFor(() => expect(mockedAudit.list).toHaveBeenLastCalledWith(expect.objectContaining({
      population: 'regular_photo', auditStatus: 'unreviewed',
    })));
  });

  it('displays two characters linked to one original while selecting the original only once', async () => {
    const user = userEvent.setup();
    const base = { ...profileImageAuditItemFixture, presentationMode: 'BLIND' as const,
      originalImageUrl: 'https://example.com/original.jpg' };
    mockedAudit.list.mockResolvedValue({ ...profileImageAuditListFixture, data: [
      { ...base, kind: 'profile_image', selectable: true, blindImageUrl: 'https://example.com/character-1.jpg' },
      { ...base, profileImageId: 'blind_asset:asset-2', kind: 'blind_asset', selectable: false, blindImageUrl: 'https://example.com/character-2.jpg' },
    ] });
    mockedAudit.bulkMarkOk.mockResolvedValue(profileImageAuditBulkActionFixture);
    render(<ProfileImageAuditPage />);
    const pairs = await screen.findAllByTestId('blind-photo-comparison');
    expect(pairs).toHaveLength(2);
    for (const pair of pairs) expect(within(pair).getByRole('img', { name: /원본 사진/ })).toHaveAttribute('src', base.originalImageUrl);
    await user.click(screen.getByRole('button', { name: '전체선택' }));
    await user.click(screen.getByRole('button', { name: '정상 처리' }));
    await user.click(screen.getByRole('button', { name: '처리' }));
    await waitFor(() => expect(mockedAudit.bulkMarkOk).toHaveBeenCalledWith({ profileImageIds: ['profile-image-1'] }));
  });

  it('shows an unretained original without selecting reference-only characters for bulk actions', async () => {
    const user = userEvent.setup();
    mockedAudit.list.mockResolvedValue({
      ...profileImageAuditListFixture,
      data: [{ ...profileImageAuditItemFixture, profileImageId: 'blind-asset:asset-1',
        presentationMode: 'BLIND', kind: 'blind_asset', selectable: false,
        originalImageUrl: null, blindImageUrl: 'https://example.com/character.jpg' }],
    });
    render(<ProfileImageAuditPage />);

    const comparison = await screen.findByTestId('blind-photo-comparison');
    expect(comparison.querySelector('[data-original-image-status="UNAVAILABLE"]')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'blind-asset:asset-1 선택' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '전체선택' }));
    expect(screen.getByRole('button', { name: '정상 처리' })).toBeDisabled();
    expect(mockedAudit.bulkMarkOk).not.toHaveBeenCalled();
  });

  it.each(['STATIC_PRESET', 'TRANSIENT_DELETED', 'UNAVAILABLE'] as const)(
    'shows the source status for a reference-only character: %s', async (originalImageStatus) => {
      mockedAudit.list.mockResolvedValue({
        ...profileImageAuditListFixture,
        data: [{ ...profileImageAuditItemFixture, profileImageId: 'blind-asset:source-status',
          presentationMode: 'BLIND', kind: 'blind_asset', selectable: false,
          originalImageUrl: null, originalImageStatus, blindImageUrl: 'https://example.com/character.jpg' }],
      });
      render(<ProfileImageAuditPage />);
      const comparison = await screen.findByTestId('blind-photo-comparison');
      expect(comparison.querySelector(`[data-original-image-status="${originalImageStatus}"]`)).toBeInTheDocument();
      expect(screen.queryByRole('checkbox', { name: 'blind-asset:source-status 선택' })).not.toBeInTheDocument();
    },
  );

  it('shows a retained original on a reference-only card and distinguishes image load failure', async () => {
    mockedAudit.list.mockResolvedValue({
      ...profileImageAuditListFixture,
      data: [{ ...profileImageAuditItemFixture, profileImageId: 'blind-asset:retained-original',
        presentationMode: 'BLIND', kind: 'blind_asset', selectable: false,
        originalImageUrl: 'https://example.com/retained-original.jpg', originalImageStatus: 'AVAILABLE',
        blindImageUrl: 'https://example.com/character.jpg' }],
    });
    render(<ProfileImageAuditPage />);
    const comparison = await screen.findByTestId('blind-photo-comparison');
    const original = within(comparison).getByRole('img', { name: 'blind-asset:retained-original 원본 사진' });
    expect(original).toHaveAttribute('src', 'https://example.com/retained-original.jpg');
    fireEvent.error(original);
    expect(comparison.querySelector('[data-original-image-status="LOAD_FAILED"]')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox', { name: 'blind-asset:retained-original 선택' })).not.toBeInTheDocument();
  });

  it('warns and confirms reupload when a bulk selection removes all approved photos', async () => {
    const user = userEvent.setup();
    render(<ProfileImageAuditPage />);
    await screen.findByRole('checkbox', { name: 'profile-image-1 선택' });
    await user.click(screen.getByRole('button', { name: '전체선택' }));
    await user.click(screen.getByRole('button', { name: '즉시 삭제' }));
    expect(await screen.findByText(/승인된 사진이 모두 없어지는 회원/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '처리' }));
    await waitFor(() => expect(mockedAudit.bulkDelete).toHaveBeenCalledWith(
      expect.objectContaining({ profileImageIds: ['profile-image-1', 'profile-image-2'], confirmationPhrase: '재업로드 필요' }),
    ));
  });

  it.each(['김테스트', '서울대'])('searches by name or school without changing the audit status: %s', async (search) => {
    const user = userEvent.setup();
    render(<ProfileImageAuditPage />);
    expect((await screen.findAllByText('김테스트')).length).toBeGreaterThan(0);
    expect(screen.getAllByText('회원 ID: user-1').length).toBeGreaterThan(0);
    await user.click(screen.getByRole('button', { name: '2차 검토 대기' }));
    await user.type(screen.getByRole('textbox', { name: '이름 · 학교 · 회원 ID 검색' }), `  ${search}  {Enter}`);
    await waitFor(() => expect(mockedAudit.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, search, auditStatus: 'needs_second_review', includeAlreadyAudited: false }),
    ));
    await user.click(screen.getByRole('button', { name: '검색 지우기' }));
    await waitFor(() => expect(mockedAudit.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, search: undefined, auditStatus: 'needs_second_review' }),
    ));
    expect(screen.getByRole('button', { name: '2차 검토 대기' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers to search every status when the current status has no match', async () => {
    const user = userEvent.setup();
    render(<ProfileImageAuditPage />);
    await screen.findAllByText('김테스트');
    mockedAudit.list.mockResolvedValue({ ...profileImageAuditListFixture, data: [], meta: { page: 1, limit: 18, total: 0, totalPages: 1 } });
    await user.type(screen.getByRole('textbox', { name: '이름 · 학교 · 회원 ID 검색' }), '없는사람{Enter}');
    await user.click(await screen.findByRole('button', { name: '전체 상태에서 찾기' }));
    await waitFor(() => expect(mockedAudit.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ search: '없는사람', auditStatus: undefined, includeAlreadyAudited: true }),
    ));
  });

  it('dims rejected photos in the all view and leaves them out of select-all', async () => {
    const user = userEvent.setup();
    mockedAudit.list.mockResolvedValue({
      ...profileImageAuditListFixture,
      data: [
        { ...profileImageAuditItemFixture, auditStatus: 'ok' },
        { ...profileImageAuditItemFixture, profileImageId: 'profile-image-2', imageId: 'image-2', slotIndex: 1, isMain: false,
          reviewStatus: 'rejected', auditStatus: 'rejected', auditDecisionReason: '화질 문제로 사진 변경이 필요합니다.' },
      ],
    });
    render(<ProfileImageAuditPage />);
    await user.click(await screen.findByRole('button', { name: '전체' }));
    await waitFor(() => expect(mockedAudit.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ auditStatus: undefined, includeAlreadyAudited: true }),
    ));
    const overlays = await screen.findAllByTestId('audit-rejected-overlay');
    expect(overlays).toHaveLength(1);
    expect(within(overlays[0]).getByText('화질 문제로 사진 변경이 필요합니다.')).toBeInTheDocument();
    expect(screen.getByAltText('profile-image-2 프로필 이미지')).toBeInTheDocument();
    expect(screen.getByTestId('audit-status-badge')).toHaveTextContent('정상');

    await user.click(screen.getByRole('button', { name: '전체선택' }));
    expect(screen.getByRole('checkbox', { name: 'profile-image-1 선택' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'profile-image-2 선택' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: '사진 변경 요청' })).toBeEnabled();
  });

  it('surfaces per-image reject failures instead of reporting success', async () => {
    const user = userEvent.setup();
    mockedAudit.bulkReject.mockResolvedValueOnce({
      data: {
        requested: 1,
        succeeded: 0,
        failed: 1,
        results: [
          {
            profileImageId: 'profile-image-1',
            userId: 'user-1',
            status: 'conflict',
            message: 'main image removal requires replacementMainProfileImageId',
          },
        ],
      },
    });

    render(<ProfileImageAuditPage />);

    await user.click(await screen.findByRole('checkbox', { name: 'profile-image-1 선택' }));
    await user.click(screen.getByRole('button', { name: '사진 변경 요청' }));
    await user.click(await screen.findByRole('button', { name: '처리' }));

    expect(
      await screen.findByText('처리 실패 1장: 대표 사진은 대체 대표 사진 지정이 필요합니다.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/사진 변경을 요청하고/)).not.toBeInTheDocument();
  });

  it('surfaces bulk reject failures when the API omits per-image results', async () => {
    const user = userEvent.setup();
    mockedAudit.bulkReject.mockResolvedValueOnce({
      data: {
        requested: 1,
        succeeded: 0,
        failed: 1,
      },
    });

    render(<ProfileImageAuditPage />);

    await user.click(await screen.findByRole('checkbox', { name: 'profile-image-1 선택' }));
    await user.click(screen.getByRole('button', { name: '사진 변경 요청' }));
    await user.click(await screen.findByRole('button', { name: '처리' }));

    expect(await screen.findByText('처리 실패 1장: 처리하지 못했습니다.')).toBeInTheDocument();
    expect(screen.queryByText('Cannot read properties of undefined')).not.toBeInTheDocument();
  });

  it('handles bulk reject success when the API omits the succeeded count', async () => {
    const user = userEvent.setup();
    mockedAudit.bulkReject.mockResolvedValueOnce(
      JSON.parse('{"data":{"requested":1,"failed":0}}'),
    );

    render(<ProfileImageAuditPage />);

    await user.click(await screen.findByRole('checkbox', { name: 'profile-image-1 선택' }));
    await user.click(screen.getByRole('button', { name: '사진 변경 요청' }));
    await user.click(await screen.findByRole('button', { name: '처리' }));

    expect(await screen.findByText(/1장에 사진 변경을 요청하고 '거절됨'으로 옮겼습니다/)).toBeInTheDocument();
    expect(screen.queryByText('Cannot read properties of undefined')).not.toBeInTheDocument();
  });
});
