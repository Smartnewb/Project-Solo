// Domain module imports
export { festivalMate } from './festival-mate';
export { stats } from './dashboard';
export { userAppearance, userEngagement } from './users';
export type {
	VerificationReviewTargetKind,
	VerificationReviewTarget,
	VerificationDocumentScope,
	VerificationQueueType,
	UniversityVerificationPendingItem,
	UniversityVerificationPendingResponse,
	UniversityVerificationActionOptions,
	WorkplaceCompanyCatalogItem,
} from './users';
export { matching, forceMatching } from './matching';
export { referrals } from './referrals';
export type { ReferralMode, ReferralOwner, ReferralPreview } from './referrals';
export { pushNotifications, pushNotificationCatalog, aiChat, momentQuestions } from './messaging';
export { accessLogs } from './access-logs';
export type {
  AdminAccessLogItem,
  AdminAccessLogListParams,
  AdminAccessLogListResponse,
  AdminAccessLogMethod,
} from './access-logs';
export { screenCaptures, SCREEN_CAPTURE_OPTIONS } from './screen-captures';
export type {
  ScreenCaptureEventItem,
  ScreenCaptureListParams,
  ScreenCaptureListResponse,
  ScreenCaptureUserSummary,
  UserScreenCaptureHistoryParams,
  UserScreenCaptureHistoryResponse,
  UserScreenCaptureRole,
} from './screen-captures';
export { pushNotificationRegistry } from './push-notification-registry';
export {
  pushGroups,
  pushBroadcast,
  countriesForScope,
  GROUP_TYPE_LABEL,
  GROUP_TYPE_COLOR,
  COUNTRY_SCOPE_LABEL,
  BROADCAST_STATUS_LABEL,
  BROADCAST_STATUS_COLOR,
} from './push-broadcast';
export type {
  PushTargetGroup,
  CreateGroupRequest,
  GroupPreview,
  GroupMembers,
  GroupMemberProfile,
  FilterUsersRequest,
  FilteredUser,
  FilterUsersResponse,
  CreateBroadcastScheduleRequest,
  BroadcastSchedule,
  ScheduleCreatedResult,
  CountryScope,
  GroupType,
  GroupFilterCriteria,
  Gender,
  StaticUserIds,
} from './push-broadcast';
export type {
	PushNotificationCatalogResponse,
	PushNotificationItem,
	PushNotificationTemplate,
	PushNotificationVariant,
	FreshmenMilestone,
	PushLegalClass,
} from './messaging';
export type {
	DirectPushNotificationEntry,
	PushNotificationAdminRegistryResponse,
	PushRegistryAudience,
	PushRegistryNotificationEntry,
	PushRegistryPersistence,
	PushRegistryTemplate,
	PushRegistryThrottle,
	PushRegistryTrigger,
} from './push-notification-registry';
export {
	backgroundPresets,
	cardNews,
	banners,
	sometimeArticles,
	appReviews,
	communityReviewArticles,
	publicReviews,
	policyDocuments,
} from './content';
export type { PolicyDocumentListParams } from './content';
export { notices } from './notices';
export type { NoticeListParams } from './notices';
export { etaMission } from './eta-mission';
export { jpIdentity } from './jp-identity';
export type {
	JpIdentityAccount,
	JpIdentityActionResponse,
	JpIdentityChecks,
	JpIdentityExtracted,
	JpIdentityGender,
	JpIdentityStatus,
	JpIdentitySubmission,
} from './jp-identity';
export type {
	EtaSubmission,
	EtaSubmissionList,
	EtaSubmissionStatus,
	EtaSubmissionStatusFilter,
} from './eta-mission';
export { videos } from './video';
export { seo } from './seo';
export type { PageMeta, SitemapKind } from './seo';
export { activities, campaigns, reviewQueue, metrics, personas, communitySettings, targetPosts } from './community-automation';
export type {
	CreateActivityBody,
	CreateActivityResult,
	ActivityReferenceMeta,
	Campaign,
	CampaignStatus,
	DagTemplateId,
	CreateCampaignBody,
	ListCampaignsQuery,
	TriggerDagRunBody,
	Content,
	ContentStatus,
	BulkApplyBody,
	BulkApplyResult,
	MetricsSummary,
	QueueDepth,
	DailyStat,
	GhostPersonaInfo,
	PersonaDiversityReport,
	CommunityTraits,
	CommunitySettings,
	KillSwitchStatus,
	ReactionSpeed,
	ActivityCurve,
	TargetPostListQuery,
	TargetPostSummary,
	TargetPostDetail,
	TargetPostComment,
	TargetPostGhostCandidate,
	TargetPostListResponse,
	CreateLlmDraftBody,
	CreateManualCommentBody,
	TargetPostDraftResult,
} from './community-automation';
export { communityQuestions } from './community-questions';
export type {
	AssignCandidateBody,
	AssignCandidateResult,
	CandidateBatchDay,
	CandidateBatchDetail,
	CandidateBatchListParams,
	CandidateBatchListResponse,
	CandidateBatchSummary,
	CommunityQuestion,
	CommunityQuestionBatchStatus,
	CommunityQuestionCalendarDay,
	CommunityQuestionCalendarParams,
	CommunityQuestionCalendarResponse,
	CommunityQuestionCandidate,
	CommunityQuestionCandidateStatus,
	CommunityQuestionCountry,
	CommunityQuestionCreateBody,
	CommunityQuestionScope,
	CommunityQuestionStatus,
	CommunityQuestionTargetScope,
	GenerateCandidateBatchBody,
	GenerateCandidateBatchResult,
	RejectCandidateBody,
	UpdateCandidateBody,
	UpdateQuestionScheduleBody,
} from './community-questions';
export { reports, userReview, profileImages } from './moderation';
export {
	profileCuration,
	type ProfileCurationReviewImage,
	type ProfileCurationReviewUser,
} from './profile-curation';
export { ADMIN_APPEARANCE_TAGS, profileImageAudit } from './profile-image-audit';
export type {
	AdminAppearanceTag,
	ProfileImageAuditActionResult,
	ProfileImageAuditActionResultStatus,
	ProfileImageAuditBlacklistHandoff,
	ProfileImageAuditBulkActionResponse,
	ProfileImageAuditBulkDeleteRequest,
	ProfileImageAuditBulkMarkOkRequest,
	ProfileImageAuditBulkRejectRequest,
	ProfileImageAuditBulkSecondReviewRequest,
	ProfileImageAuditItem,
	ProfileImageAuditListMeta,
	ProfileImageAuditListParams,
	ProfileImageAuditListResponse,
	ProfileImageAuditProfileRank,
	ProfileImageAuditReviewedType,
	ProfileImageAuditReviewStatus,
	ProfileImageAuditRiskSignals,
	ProfileImageAuditSiblingImage,
	ProfileImageAuditStatus,
	ProfileImageAuditUpdateAppearanceTagsRequest,
	ProfileImageAuditUpdateAppearanceTagsResponse,
	ProfileImageAuditValidation,
	ProfileImageAuditValidationDecision,
} from './profile-image-audit';
export {
	gems,
	gemPricing,
	chatRefund,
	appleRefund,
	likes,
} from './revenue';
export type {
	GemPriceRow,
	GemDiscountRow,
	GemRefundPolicyRow,
	GemPriceChangeRow,
	GemScopeCountry,
	GemScopeGender,
} from './revenue';
export { revenueV2 } from './revenue-v2';
export type { RevenueSummary, RevenueBreakdown, DailyRevenueTrend } from './revenue-v2';
export { blacklist, usersStats } from './blacklist';
export type {
	BlacklistItem,
	BlacklistHistoryEntry,
	BlacklistRegisterRequest,
	BlacklistReleaseRequest,
	BlacklistRegisterResponse,
	BlacklistReleaseResponse,
	BlacklistListParams,
	UsersStatsResponse,
	PaginationMeta,
} from './blacklist';
export { fcmTokens, universities } from './system';
export { featureFlags } from './feature-flags';
export type { FeatureFlag, FeatureFlagChange } from './feature-flags';
export { meeting } from './meeting';
export type {
	MeetingRoomRow,
	MeetingRoomDetail,
	MeetingRoomMember,
	MeetingRoomDeposit,
	MeetingRoomCheckin,
	MeetingCancelLog,
	MeetingRefundFailure,
	MeetingRoomStatus,
	MeetingDepositStatus,
	MeetingCheckinMethod,
	MeetingGender,
	MeetingTeamSide,
	MeetingRoomCanceledReason,
} from './meeting';
export { matchingMonitor } from './matching-monitor';
export { styleReference } from './style-reference';
export { care } from './care';
export { keywords } from './keywords';
export { KEYWORD_CATEGORIES } from './keywords';
export { utm } from './utm';
export type {
	UtmLink,
	UtmDashboardSummary,
	UtmFunnelStep,
	UtmChannelRow,
	UtmCampaignRow,
	UtmAttributionHealth,
	UtmDashboardSurfaces,
	UtmReconciliationResponse,
	UtmReconciliationRow,
	UtmPlatformBinding,
	UtmDrilldownRow,
	UtmConversionExportRow,
	UtmConversionExportResponse,
	UtmLinkFlow,
} from './utm';
export { somemateChat } from './somemate-chat';
export { promotions } from './promotions';
export { gemProducts } from './gem-products';
export { iapCatalog } from './iap-catalog';
export { loveCourt } from './love-court';
export type {
	DeleteLoveCourtSubmissionBody,
	GenerateLoveCourtVerdictResponse,
	LoveCourtOptionCandidate,
	LoveCourtOptionStatus,
	LoveCourtSubmission,
	LoveCourtSubmissionListParams,
	LoveCourtSubmissionListResponse,
	LoveCourtSubmissionStatus,
	UpdateLoveCourtOptionsBody,
} from './love-court';
export type { KeywordCategory, KeywordItem, KeywordsResponse } from './keywords';
export type {
	CareTarget,
	CareTargetsResponse,
	CarePartner,
	CareExecuteRequest,
	CareExecuteResponse,
	CareLog,
	CareLogsResponse,
} from './care';
export type {
	StyleReferenceItem,
	StyleReferenceListResponse,
	StyleReferenceStats,
	StyleReferenceStatsItem,
	CreateStyleReferenceRequest,
	BulkCreateResult,
	StyleReferenceListParams,
} from './style-reference';

// Re-export interfaces for backward compatibility with named type imports
export type { FormattedData, StatItem, GenderStatItem } from './_shared';
export type {
	ReviewHistoryFilter,
	ReviewHistoryItem,
	ReportAction,
	ReportCountry,
	CrossBorderDirection,
	CrossBorderReportParty,
	CrossBorderReportItem,
	ReportHistoryEntry,
	ReportTargetType,
	VisionFaceAnnotation,
	ImageValidationResponse,
	ReviewHistoryResponse,
	PendingUsersFilter,
} from './moderation';
export type {
	AppReviewItem,
	CommunityReviewArticle,
	CommunityReviewArticlesResponse,
	AppReviewsResponse,
	AppReviewStatsResponse,
	AppReviewsParams,
	PublicReviewSource,
	PublicReviewItem,
	PublicReviewsResponse,
	FeaturedAppReviewsResponse,
} from './content';
export type {
	FcmTokenSummary,
	FcmTokenMeta,
	FcmTokenProfile,
	FcmTokenUserItem,
	FcmTokensResponse,
} from './system';

// Import all consts to assemble AdminService
import { stats } from './dashboard';
import { userAppearance, userEngagement } from './users';
import { matching, forceMatching } from './matching';
import { pushNotifications, pushNotificationCatalog, aiChat, momentQuestions } from './messaging';
import { accessLogs } from './access-logs';
import { screenCaptures } from './screen-captures';
import { pushNotificationRegistry } from './push-notification-registry';
import {
	backgroundPresets,
	cardNews,
	banners,
	sometimeArticles,
	appReviews,
	communityReviewArticles,
	publicReviews,
	policyDocuments,
} from './content';
import { notices } from './notices';
import { etaMission } from './eta-mission';
import { jpIdentity } from './jp-identity';
import { videos } from './video';
import { seo } from './seo';
import { reports, userReview, profileImages } from './moderation';
import { profileCuration } from './profile-curation';
import { profileImageAudit } from './profile-image-audit';
import {
	gems,
	gemPricing,
	chatRefund,
	appleRefund,
	likes,
} from './revenue';
import { revenueV2 } from './revenue-v2';
import { fcmTokens, universities } from './system';
import { featureFlags } from './feature-flags';
import { meeting } from './meeting';
import { matchingMonitor } from './matching-monitor';
import { styleReference } from './style-reference';
import { care } from './care';
import { keywords } from './keywords';
import { utm } from './utm';
import { somemateChat } from './somemate-chat';
import { promotions } from './promotions';
import { communityQuestions } from './community-questions';
import { gemProducts } from './gem-products';
import { iapCatalog } from './iap-catalog';
import { loveCourt } from './love-court';
import { activities, campaigns, reviewQueue, metrics, personas, communitySettings, targetPosts } from './community-automation';
import { XMarketingAdminService } from './x-marketing';
import { pushGroups, pushBroadcast } from './push-broadcast';

const AdminService = {
	pushGroups,
	pushBroadcast,
	stats,
	userAppearance,
	universities,
	matching,
	reports,
	profileImages,
	profileCuration,
	profileImageAudit,
	userReview,
	pushNotifications,
	pushNotificationCatalog,
	accessLogs,
	screenCaptures,
	pushNotificationRegistry,
	aiChat,
	backgroundPresets,
	cardNews,
	gems,
	gemPricing,
	banners,
	chatRefund,
	appleRefund,
	likes,
	momentQuestions,
	notices,
	videos,
	sometimeArticles,
	userEngagement,
	forceMatching,
	appReviews,
	communityReviewArticles,
	publicReviews,
	policyDocuments,
	fcmTokens,
	getProfileReports: reports.getProfileReports,
	getCrossBorderReports: reports.getCrossBorderReports,
	featureFlags,
	meeting,
	matchingMonitor,
	styleReference,
	care,
	keywords,
	revenueV2,
	utm,
	somemateChat,
	promotions,
	communityQuestions,
	loveCourt,
	gemProducts,
	iapCatalog,
	seo,
	campaigns,
	activities,
	reviewQueue,
	metrics,
	personas,
	communitySettings,
	targetPosts,
	etaMission,
	jpIdentity,
	xMarketing: XMarketingAdminService,
};

export default AdminService;
export * from './x-marketing';
