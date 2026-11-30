import {
  adminGet,
  adminPatch,
  adminPost,
  type AdminQueryParams,
} from '@/shared/lib/http/admin-fetch';

const AUDIT_BASE_PATH = '/admin/v2/profile-image-audit';
const BASE_PATH = `${AUDIT_BASE_PATH}/images`;
const BLACKLIST_HANDOFF_REASON = '부적절한 프로필 이미지';

export const ADMIN_APPEARANCE_TAGS = [
  'vibe_nalti',
  'intensity_bold',
  'intensity_tofu',
] as const;

export type AdminAppearanceTag = (typeof ADMIN_APPEARANCE_TAGS)[number];

export type ProfileImageAuditStatus =
  | 'unreviewed'
  | 'ok'
  | 'rejected'
  | 'deleted'
  | 'needs_second_review';

export type ProfileImageAuditReviewStatus = 'approved' | 'rejected' | 'pending';
export type ProfileImageAuditReviewedType = string;
export type ProfileImageAuditValidationDecision =
  | 'approved'
  | 'manual_review'
  | 'rejected';
export type ProfileImageAuditProfileRank = 'S' | 'A' | 'B' | 'C' | 'UNKNOWN';

export type ProfileImageAuditSiblingImage = {
  readonly profileImageId: string;
  readonly imageId: string;
  readonly imageUrl: string;
  readonly thumbnailUrl: string | null;
  readonly slotIndex: number;
  readonly isMain: boolean;
  readonly reviewStatus: ProfileImageAuditReviewStatus;
};

export type ProfileImageAuditValidation = {
  readonly totalScore: number | null;
  readonly autoDecision: ProfileImageAuditValidationDecision | null;
  readonly decisionReason: string | null;
  readonly createdAt: string | null;
};

export type ProfileImageAuditRiskSignals = {
  readonly reportCount: number;
  readonly hasSuspensionHistory: boolean;
  readonly isFirstReview: boolean;
  readonly isUniversityVerified: boolean;
  readonly hasPurchaseHistory: boolean;
};

export type ProfileImageAuditReviewContext = {
  readonly reportCount: number;
  readonly hasSuspensionHistory: boolean;
  readonly userCreatedAt: string | null;
  readonly isFirstReview: boolean;
  readonly receivedLikeCount: number;
  readonly matchCount: number;
  readonly chatRoomCount: number;
  readonly hasPurchased: boolean;
  readonly totalPurchaseAmount?: number | null;
  readonly isUniversityVerified: boolean;
};

export type ProfileImageAuditRejectionHistory = {
  readonly category: string;
  readonly reason: string;
  readonly createdAt: string;
};

export type ProfileImageAuditRejectedImage = {
  readonly id: string;
  readonly imageUrl: string;
  readonly slotIndex: number;
  readonly rejectionReason: string;
  readonly rejectedAt: string;
};

export type ProfileImageAuditPopulation = 'regular_photo' | 'character_original';
export type ProfileImageAuditCharacterVersion = 'v1' | 'v2';

export type ProfileImageAuditItem = {
  readonly presentationMode?: 'PHOTO' | 'BLIND';
  readonly population?: ProfileImageAuditPopulation;
  readonly kind?: 'profile_image' | 'blind_asset';
  readonly selectable?: boolean;
  readonly originalImageUrl?: string | null;
  readonly originalImageStatus?: 'AVAILABLE' | 'STATIC_PRESET' | 'TRANSIENT_DELETED' | 'UNAVAILABLE';
  readonly blindImageUrl?: string | null;
  readonly characterVersion?: ProfileImageAuditCharacterVersion | null;
  readonly userName?: string | null;
  readonly profileImageId: string;
  readonly imageId: string;
  readonly imageUrl: string;
  readonly thumbnailUrl?: string | null;
  readonly userId: string;
  readonly profileId: string;
  readonly profileRank: ProfileImageAuditProfileRank | null;
  readonly age: number | null;
  readonly gender: string | null;
  readonly universityName: string | null;
  readonly slotIndex: number;
  readonly isMain: boolean;
  readonly reviewStatus: ProfileImageAuditReviewStatus;
  readonly reviewedType: ProfileImageAuditReviewedType | null;
  readonly reviewedAt: string | null;
  readonly rejectionReason: string | null;
  readonly auditStatus: ProfileImageAuditStatus;
  readonly auditReviewedAt: string | null;
  readonly auditReviewedBy: string | null;
  readonly auditDecisionReason: string | null;
  /** 운영진이 큐레이팅해 넣은 사진(reviewed_by = system:admin-curation). 서버가 아직 안 보내면 없음. */
  readonly isCurated?: boolean;
  /** 큐레이팅으로 바뀌기 전 원래 사진. 교체 때 목록에서 빠지므로 큐레이팅 사진 카드에 붙여 보낸다. 서버가 아직 안 보내면 없음. */
  readonly curationOriginalImageUrl?: string | null;
  readonly isBlacklisted: boolean;
  readonly suspendedAt: string | null;
  readonly approvedImageCount: number;
  readonly totalActiveImageCount: number;
  readonly hasReport: boolean;
  readonly siblingImages: readonly ProfileImageAuditSiblingImage[];
  readonly validation: ProfileImageAuditValidation | null;
  readonly riskSignals: ProfileImageAuditRiskSignals;
  readonly reviewContext?: ProfileImageAuditReviewContext | null;
  readonly rejectionHistory?: readonly ProfileImageAuditRejectionHistory[];
  readonly rejectedImages?: readonly ProfileImageAuditRejectedImage[];
  /** 운영진 사후 감사에서 지정한 비공개 외모 퀵 태그(source='admin_audit'). 서버가 아직 안 보내면 없음. */
  readonly adminAppearanceTags?: readonly string[];
  readonly bio?: string | null;
};

export type ProfileImageAuditListMeta = {
  readonly page: number;
  readonly limit: number;
  readonly total: number;
  readonly totalPages: number;
};

export type ProfileImageAuditListResponse = {
  readonly data: readonly ProfileImageAuditItem[];
  readonly meta: ProfileImageAuditListMeta;
};

export type ProfileImageAuditListParams = {
  readonly population?: ProfileImageAuditPopulation;
  readonly presentationMode?: 'PHOTO' | 'BLIND';
  readonly page?: number;
  readonly limit?: number;
  readonly search?: string;
  readonly gender?: string;
  readonly profileRank?: ProfileImageAuditProfileRank;
  readonly university?: string;
  readonly reviewedType?: ProfileImageAuditReviewedType;
  readonly from?: string;
  readonly to?: string;
  readonly reviewedAtFrom?: string;
  readonly reviewedAtTo?: string;
  readonly isMain?: boolean;
  readonly slotIndex?: number;
  readonly auditStatus?: ProfileImageAuditStatus;
  readonly includeAlreadyAudited?: boolean;
  readonly includeSuspended?: boolean;
  readonly includeBlacklisted?: boolean;
  readonly hasReport?: boolean;
  readonly validationDecision?: ProfileImageAuditValidationDecision;
  readonly lastLoginWithinDays?: number;
};

export type ProfileImageAuditActionResultStatus =
  | 'success'
  | 'skipped'
  | 'not_found'
  | 'already_processed'
  | 'conflict'
  | 'error';

export type ProfileImageAuditActionResult = {
  readonly profileImageId: string;
  readonly userId?: string;
  readonly status: ProfileImageAuditActionResultStatus;
  readonly message?: string;
};

export type ProfileImageAuditBulkActionResponse = {
  readonly data: {
    readonly requested?: number;
    readonly succeeded?: number;
    readonly failed?: number;
    readonly results?: readonly ProfileImageAuditActionResult[];
  };
};

export type ProfileImageAuditBulkMarkOkRequest = {
  readonly profileImageIds: readonly string[];
};

export type ProfileImageAuditBulkSecondReviewRequest = {
  readonly profileImageIds: readonly string[];
  readonly memo?: string;
};

export type ProfileImageAuditBulkRejectRequest = {
  readonly profileImageIds: readonly string[];
  readonly reason?: string;
  readonly memo?: string;
  readonly replacementMainProfileImageId?: string;
  readonly confirmationPhrase?: string;
};

export type ProfileImageAuditBulkDeleteRequest = {
  readonly profileImageIds: readonly string[];
  readonly reason: string;
  readonly memo?: string;
  readonly replacementMainProfileImageId?: string;
  readonly confirmationPhrase?: string;
};

export type ProfileImageAuditUpdateAppearanceTagsRequest = {
  readonly tags: readonly AdminAppearanceTag[];
};

export type ProfileImageAuditUpdateAppearanceTagsResponse = {
  readonly data: {
    readonly userId: string;
    readonly tags: readonly AdminAppearanceTag[];
  };
};

export type ProfileImageAuditBlacklistHandoff = {
  readonly userId: string;
  readonly reason: string;
  readonly memo: string;
  readonly profileImageIds: readonly string[];
  readonly imageUrls: readonly string[];
};

function toListQueryParams(params: ProfileImageAuditListParams): AdminQueryParams {
  return {
    population: params.population,
    presentationMode: params.presentationMode,
    page: params.page,
    limit: params.limit,
    search: params.search,
    gender: params.gender,
    profileRank: params.profileRank,
    university: params.university,
    reviewedType: params.reviewedType,
    from: params.from,
    to: params.to,
    reviewedAtFrom: params.reviewedAtFrom,
    reviewedAtTo: params.reviewedAtTo,
    isMain: params.isMain,
    slotIndex: params.slotIndex,
    auditStatus: params.auditStatus,
    includeAlreadyAudited: params.includeAlreadyAudited,
    includeSuspended: params.includeSuspended,
    includeBlacklisted: params.includeBlacklisted,
    hasReport: params.hasReport,
    validationDecision: params.validationDecision,
    lastLoginWithinDays: params.lastLoginWithinDays,
  };
}

function buildBlacklistHandoff(
  items: readonly ProfileImageAuditItem[],
): ProfileImageAuditBlacklistHandoff {
  const profileImageIds = items.map((item) => item.profileImageId);
  const imageUrls = items.map((item) => item.imageUrl);

  return {
    userId: items[0]?.userId ?? '',
    reason: BLACKLIST_HANDOFF_REASON,
    memo: [
      '프로필 이미지 감사에서 블랙리스트 검토로 전달됨',
      `profileImageIds: ${profileImageIds.join(', ')}`,
      `imageUrls: ${imageUrls.join(', ')}`,
    ].join('\n'),
    profileImageIds,
    imageUrls,
  };
}

export const profileImageAudit = {
  list: (params: ProfileImageAuditListParams = {}) =>
    adminGet<ProfileImageAuditListResponse>(BASE_PATH, toListQueryParams(params)),

  bulkMarkOk: (body: ProfileImageAuditBulkMarkOkRequest) =>
    adminPost<ProfileImageAuditBulkActionResponse>(
      `${BASE_PATH}/bulk-mark-ok`,
      body,
    ),

  bulkFlagSecondReview: (body: ProfileImageAuditBulkSecondReviewRequest) =>
    adminPost<ProfileImageAuditBulkActionResponse>(
      `${BASE_PATH}/bulk-flag-second-review`,
      body,
    ),

  bulkReject: (body: ProfileImageAuditBulkRejectRequest) =>
    adminPost<ProfileImageAuditBulkActionResponse>(
      `${BASE_PATH}/bulk-reject`,
      body,
    ),

  bulkDelete: (body: ProfileImageAuditBulkDeleteRequest) =>
    adminPost<ProfileImageAuditBulkActionResponse>(
      `${BASE_PATH}/bulk-delete`,
      body,
    ),

  updateAppearanceTags: (
    userId: string,
    tags: readonly AdminAppearanceTag[],
  ) =>
    adminPatch<ProfileImageAuditUpdateAppearanceTagsResponse>(
      `${AUDIT_BASE_PATH}/users/${encodeURIComponent(userId)}/appearance-tags`,
      { tags } satisfies ProfileImageAuditUpdateAppearanceTagsRequest,
    ),

  buildBlacklistHandoff,
};
