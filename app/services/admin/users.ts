import { adminDelete, adminGet, adminPost, adminPatch, adminPut, adminRequest } from '@/shared/lib/http/admin-fetch';
import { universities } from './system';
import type { FormattedData } from './_shared';

export type SanctionNoticeStatus = 'awaiting_notice' | 'queued' | 'submitted' | 'delivered' | 'failed' | 'submission_unknown' | 'review_required';
export interface SanctionNoticePreview {
 sanctionId: string;
 kind: 'period' | 'indefinite';
 reason: string;
 suspendedUntil: string | null;
 maskedPhone: string | null;
 balanceSummary: null | { balance: number; paid: number; free: number; unknown: number };
 paymentGroups: Array<{ paymentId: string; platform: 'APPLE' | 'GOOGLE' | 'DIRECT'; paidAt: string | null; currency: string; paymentAmount: number; quantity: number; remainingQuantity: number; referenceAmount: number; refundUrl: string | null }>;
 reviewReasons: string[];
 text: string;
 templateVersion: string;
 snapshotHash: string;
 noticeStatus: SanctionNoticeStatus;
 outboxId: string | null;
 retryAllowed: boolean;
}
export interface SanctionNoticeState {
 noticeStatus: SanctionNoticeStatus;
 outboxId: string | null;
 retryAllowed: boolean;
}

const ADMIN_USERS_MAX_LIMIT = 100;

function normalizeAppearanceUser(user: any) {
	const profileImages =
		user.profileImages ??
		user.images?.map((img: any, idx: number) => ({
			id: img.imageId ?? img.id ?? `${user.userId ?? user.id}-${idx}`,
			url: img.url ?? img.imageUrl,
			order: img.slotIndex ?? img.order ?? idx,
			isMain: img.isMain ?? idx === 0,
		})) ??
		[];
	const hasBlindMatchingApprovedAt =
		'blindMatchingApprovedAt' in user || 'blind_matching_approved_at' in user;
	const hasApprovedPhotoCount =
		'approvedPhotoCount' in user || 'approved_photo_count' in user;
	const hasApprovedPhotoFlag = 'hasApprovedPhoto' in user || 'has_approved_photo' in user;
	const approvedPhotoCount = hasApprovedPhotoCount
		? Number(user.approvedPhotoCount ?? user.approved_photo_count ?? 0)
		: undefined;

	return {
		...user,
		id: user.id ?? user.userId,
		appearanceGrade: user.appearanceGrade ?? user.rank ?? 'UNKNOWN',
		profileImageUrl:
			user.profileImageUrl ??
			user.profile_image_url ??
			profileImages.find((img: any) => img.isMain)?.url ??
			profileImages[0]?.url ??
			null,
		profileImages,
		...(hasBlindMatchingApprovedAt
			? {
					blindMatchingApprovedAt:
						user.blindMatchingApprovedAt ?? user.blind_matching_approved_at ?? null,
				}
			: {}),
		...(hasApprovedPhotoCount ? { approvedPhotoCount } : {}),
		...(hasApprovedPhotoFlag
			? { hasApprovedPhoto: user.hasApprovedPhoto ?? user.has_approved_photo ?? false }
			: {}),
		approvalMode: user.approvalMode ?? user.approval_mode,
	};
}

export type VerificationReviewTargetKind = 'submission' | 'legacy';

export interface VerificationReviewTarget {
	kind: VerificationReviewTargetKind;
	id: string;
	version: string;
}

export type VerificationDocumentScope = 'university' | 'workplace';

export type VerificationQueueType = 'pending' | 'post_review' | 'all';

export interface UniversityVerificationPendingItem {
	id: string;
	name: string;
	age?: number;
	birthday?: string;
	email: string;
	phoneNumber: string;
	profileImageUrl?: string;
	universityName: string;
	departmentName: string;
	grade: string;
	studentNumber: string;
	certificateImageUrl: string;
	createdAt: string;
	verifiedAt?: string | null;
	isPostReview?: boolean;
	/** 서류 종류: 'university'(대학) | 'workplace'(직장). 구서버 응답에는 없을 수 있다. */
	type?: string;
	documentType?: string | null;
	kind?: string | null;
	/** 승인 시 직장인 요금이 내려가는 변경이면 DOWN */
	priceTierChange?: 'DOWN' | 'UP' | 'NONE' | null;
	/** API 계약: 심사 대상 식별/버전 정보. 승인·반려 요청에 그대로 전달한다. */
	reviewTarget?: VerificationReviewTarget | null;
}

export interface UniversityVerificationPendingResponse {
	users?: UniversityVerificationPendingItem[];
	items?: UniversityVerificationPendingItem[];
	total?: number;
	page?: number;
	limit?: number;
	totalPages?: number;
	pagination?: {
		total?: number;
		page?: number;
		limit?: number;
		totalPages?: number;
	};
	queue?: VerificationQueueType;
	counts?: {
		pending: number;
		postReview: number;
	};
}

export interface WorkplaceCompanyCatalogItem {
	name: string;
	category: string;
}

export interface UniversityVerificationActionOptions {
	reviewTarget?: VerificationReviewTarget;
	/** 직장 서류 승인 시 관리자가 화이트리스트 카탈로그에서 확정한 공식 회사명(선택, 기본 비공개 저장). */
	companyName?: string;
}

export const userAppearance = {
	getUsersWithAppearanceGrade: async (params: {
		page?: number;
		limit?: number;
		gender?: 'MALE' | 'FEMALE';
		appearanceGrade?: 'S' | 'A' | 'B' | 'C' | 'UNKNOWN';
		universityName?: string;
		minAge?: number;
		maxAge?: number;
		searchTerm?: string;
		region?: string;
		useCluster?: boolean;
		isLongTermInactive?: boolean;
		hasPreferences?: boolean;
		includeDeleted?: boolean;
		userStatus?: 'pending' | 'approved' | 'rejected';
		sort?: 'newest' | 'oldest' | 'name' | 'lastActive';
	}) => {
		try {
			;

			const queryParams = new URLSearchParams();

			if (params.page) queryParams.append('page', params.page.toString());
			if (params.limit) queryParams.append('limit', params.limit.toString());
			if (params.gender) {
				;
				queryParams.append('gender', params.gender);
			}

			if (params.appearanceGrade) {
				;
				queryParams.append('appearanceGrade', params.appearanceGrade);
			}

			if (params.universityName) queryParams.append('universityName', params.universityName);
			if (params.minAge) queryParams.append('minAge', params.minAge.toString());
			if (params.maxAge) queryParams.append('maxAge', params.maxAge.toString());
			if (params.searchTerm) queryParams.append('search', params.searchTerm);
			if (params.region) queryParams.append('region', params.region);
			if (params.useCluster !== undefined)
				queryParams.append('useCluster', params.useCluster.toString());
			if (params.isLongTermInactive !== undefined)
				queryParams.append('isLongTermInactive', params.isLongTermInactive.toString());
			if (params.hasPreferences !== undefined)
				queryParams.append('hasPreferences', params.hasPreferences.toString());
			if (params.includeDeleted !== undefined)
				queryParams.append('includeDeleted', params.includeDeleted.toString());
			if (params.userStatus) queryParams.append('userStatus', params.userStatus);
			if (params.sort) queryParams.append('sort', params.sort);

			queryParams.append('filter', 'all');

			const url = `/admin/v2/users?${queryParams.toString()}`;
			;
			;

			try {
				const result = await adminGet<{ data: any[]; meta: any }>(url);
				const rawData = result.data ?? [];
				const normalizedData = rawData.map(normalizeAppearanceUser);
				return { data: normalizedData, meta: result.meta };
			} catch (error: any) {
				throw error;
			}
		} catch (error: any) {
			throw error;
		}
	},

	getUnclassifiedUsers: async (page: number, limit: number, region?: string) => {
		try {
			const params = new URLSearchParams();
			const safeLimit = Math.min(Math.max(1, limit), ADMIN_USERS_MAX_LIMIT);
			params.append('page', page.toString());
			params.append('limit', safeLimit.toString());
			if (region) params.append('region', region);

			const result = await adminGet<{ data: any[]; meta: any }>(
				`/admin/v2/users?filter=ungraded&${params.toString()}`,
			);

			return { data: (result.data ?? []).map(normalizeAppearanceUser), meta: result.meta };
		} catch (error) {
			throw error;
		}
	},

	setUserAppearanceGrade: async (userId: string, grade: 'S' | 'A' | 'B' | 'C' | 'UNKNOWN') => {
		;

		if (!userId) {
			throw new Error('유저 ID가 없습니다.');
		}

		if (!grade) {
			throw new Error('등급이 없습니다.');
		}

		try {
			await adminPatch(`/admin/v2/users/${userId}/appearance`, { rank: grade });
			return;
		} catch (error: any) {
			throw error;
		}
	},

	getUniversityVerificationPendingUsers: async (params: {
		page?: number;
		limit?: number;
		name?: string;
		university?: string;
		queue?: VerificationQueueType;
	}): Promise<UniversityVerificationPendingResponse> => {
		const res = await adminGet<{ data: UniversityVerificationPendingResponse }>(
			'/admin/v2/profile-review/university-verification/pending',
			{
				page: String(params.page ?? 1),
				limit: String(params.limit ?? 10),
				name: params.name ?? '',
				university: params.university ?? '',
				...(params.queue ? { queue: params.queue } : {}),
			},
		);
		return res.data;
	},

	bulkSetUserAppearanceGrade: async (
		userIds: string[],
		grade: 'S' | 'A' | 'B' | 'C' | 'UNKNOWN',
	) => {
		;

		try {
			const result = await adminPatch<{ data: any }>('/admin/v2/users/appearance/bulk', {
				userIds,
				rank: grade,
			});
			return result.data;
		} catch (error) {
			throw error;
		}
	},

	getUserDetails: async (userId: string, country?: 'kr' | 'jp') => {
		try {
			;

			const endpoint = `/admin/v2/users/${userId}`;
			;

			const result = country
				? await adminGet<{ data: any }>(endpoint, undefined, { headers: { 'x-country': country } })
				: await adminGet<{ data: any }>(endpoint);

			const data = result.data;

			// id 필드 정규화
			if (!data.id && data.userId) {
				data.id = data.userId;
			}

			// appearanceGrade 정규화 (API는 rank 필드 사용)
			if (!data.appearanceGrade && data.rank) {
				data.appearanceGrade = data.rank;
			}

			const normalized = normalizeAppearanceUser(data);
			Object.assign(data, normalized);

			if (data.statusAt === undefined) {
				data.statusAt = null;
			}

			if (!data.accountStatus) {
				data.accountStatus = data.isSuspended ? 'SUSPENDED' : 'ACTIVE';
			}

			if (!data.approvalStatus && data.status) {
				const approvalStatusMap: Record<string, 'PENDING' | 'APPROVED' | 'REJECTED'> = {
					pending: 'PENDING',
					approved: 'APPROVED',
					rejected: 'REJECTED',
				};
				data.approvalStatus = approvalStatusMap[data.status] ?? undefined;
			}

			// 프로필 이미지 정규화: images, profileImageUrls, profileImages 모두 지원
			if (data.images && Array.isArray(data.images) && data.images.length > 0) {
				data.profileImages = data.images.map((img: any, index: number) => ({
					id: img.imageId ?? `${userId}-${index}`,
					url: img.url,
					order: img.slotIndex ?? index,
					isMain: img.isMain ?? index === 0,
				}));
				data.profileImageUrl = data.images.find((img: any) => img.isMain)?.url ?? data.images[0].url;
			} else if (
				data.profileImageUrls &&
				Array.isArray(data.profileImageUrls) &&
				data.profileImageUrls.length > 0
			) {
				data.profileImages = data.profileImageUrls.map((url: string, index: number) => ({
					id: `${userId}-${index}`,
					url: url,
					order: index,
					isMain: index === 0,
				}));
				data.profileImageUrl = data.profileImageUrls[0];
			}

			return data;
		} catch (error: any) {
			throw error;
		}
	},

	getUserTickets: async (userId: string) => {
		try {
			const endpoint = `/admin/v2/tickets/user/${userId}`;

			const result = await adminGet<{ data: any }>(endpoint);

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	createUserTickets: async (userId: string, count: number) => {
		try {
			const endpoint = `/admin/v2/tickets`;

			const result = await adminPost<{ data: any }>(endpoint, {
				userId,
				count,
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	deleteUserTickets: async (userId: string, count: number) => {
		try {
			const endpoint = `/admin/v2/tickets`;

			const result = await adminRequest<{ data: any }>(endpoint, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ userId, count }),
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	getUserGems: async (userId: string) => {
		try {
			const endpoint = `/admin/v2/gems/users/${userId}/balance`;

			const result = await adminGet<{ data: any }>(endpoint);

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	addUserGems: async (userId: string, amount: number, reason?: string) => {
		try {
			const endpoint = `/admin/v2/gems/users/${userId}/add`;
			const normalizedReason = reason?.trim() || '관리자 수동 구슬 지급';

			const result = await adminPost<{ data: any }>(endpoint, { amount, reason: normalizedReason });

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	removeUserGems: async (userId: string, amount: number, reason?: string) => {
		try {
			const endpoint = `/admin/v2/gems/users/${userId}/deduct`;
			const normalizedReason = reason?.trim() || '관리자 수동 구슬 차감';

			const result = await adminPost<{ data: any }>(endpoint, { amount, reason: normalizedReason });

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	updateUserProfile: async (userId: string, profileData: any) => {
		try {
			;
			;

			const endpoint = `/admin/v2/users/${userId}/profile`;
			;

			const requestData = {
				name: profileData.name,
				email: profileData.email,
				phoneNumber: profileData.phoneNumber,
				instagramId: profileData.instagramId,
				mbti: profileData.mbti,
			};

			;

			const result = await adminPatch<{ data: any }>(endpoint, requestData);
			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	updateUserUniversity: async (
		userId: string,
		data: { universityId: string; departmentId: string },
	) => {
		const result = await adminPut<{ data: any }>(`/admin/v2/users/${userId}/university`, data);
		return result.data;
	},

	getGenderCorrectionPreview: async (userId: string) => {
		const result = await adminGet<{
			data: {
				gender: 'MALE' | 'FEMALE';
				pendingMatches: number;
				openMatches: number;
				inChatMatches: number;
			};
		}>(`/admin/v2/users/${userId}/gender`);
		return result.data;
	},

	correctUserGender: async (userId: string, gender: 'MALE' | 'FEMALE') => {
		const result = await adminPatch<{
			data: { userId: string; before: string; after: string; rejectedMatches: number };
		}>(`/admin/v2/users/${userId}/gender`, { gender });
		return result.data;
	},

	updateUserLifeStage: async (userId: string, lifeStage: string, reason: string) => {
		const result = await adminPatch<{
			data: {
				userId: string;
				previousLifeStage: string | null;
				lifeStage: string;
				changedAt: string;
			};
		}>(`/admin/v2/users/${userId}/life-stage`, { lifeStage, reason });
		return result.data;
	},

	updateUserBirthday: async (userId: string, birthday: string) => {
		const result = await adminPatch<{
			data: { userId: string; birthday: string; age: number; message: string };
		}>(`/admin/v2/users/${userId}/birthday`, { birthday });
		return result.data;
	},

	suspendUser: async (
		userId: string,
		options: {
			reason?: string;
			durationDays?: 3 | 7 | 14 | 30;
			permanent?: boolean;
			/** default true — 약관 고지(인앱+SMS) */
			sendNotice?: boolean;
			noticeMode?: 'immediate' | 'prepare';
			note?: string;
		} = {},
	) => {
		const body: {
			reason?: string;
			durationDays?: 3 | 7 | 14 | 30;
			permanent?: boolean;
			sendNotice: boolean;
			noticeMode?: 'immediate' | 'prepare';
			note?: string;
		} = {
			// 서버도 기본 true지만 클라이언트는 항상 명시 전송
			sendNotice: options.sendNotice !== false,
            ...(options.noticeMode ? { noticeMode: options.noticeMode } : {}),
            ...(options.note?.trim() ? { note: options.note.trim() } : {}),
		};

		const reason = options.reason?.trim();
		if (reason) {
			body.reason = reason;
		}

		if (options.permanent) {
			body.permanent = true;
		} else if (options.durationDays) {
			body.durationDays = options.durationDays;
		}

		const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/suspend`, body);
		return result.data;
	},

 getSanctionNoticePreview: async (userId: string, sanctionId = 'latest') => {
  const result = await adminGet<{ data: SanctionNoticePreview }>(`/admin/v2/users/${userId}/sanctions/${sanctionId}/notice-preview`);
  return result.data;
 },
 sendSanctionNotice: async (userId: string, sanctionId: string, draft: { snapshotHash: string; templateVersion: string; allowReviewRequired?: boolean }) => {
  const result = await adminPost<{ data: SanctionNoticeState }>(`/admin/v2/users/${userId}/sanctions/${sanctionId}/notice`, draft);
  return result.data;
 },
 getSanctionNoticeStatus: async (userId: string, sanctionId: string) => {
  const result = await adminGet<{ data: SanctionNoticeState }>(`/admin/v2/users/${userId}/sanctions/${sanctionId}/notice`);
  return result.data;
 },

	unsuspendUser: async (userId: string) => {
		const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/unsuspend`, {});
		return result.data;
	},

	updateAccountStatus: async (
		userId: string,
		status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED',
		reason?: string,
		options?: {
			durationDays?: 3 | 7 | 14 | 30;
			permanent?: boolean;
			sendNotice?: boolean;
		},
	) => {
		if (status === 'ACTIVE') {
			return userAppearance.unsuspendUser(userId);
		}

		return userAppearance.suspendUser(userId, {
			reason,
			durationDays: options?.durationDays,
			permanent: options?.permanent ?? !options?.durationDays,
			sendNotice: options?.sendNotice,
		});
	},

	sendWarningMessage: async (userId: string, message: string) => {
		try {
			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/warning`, {
				category: 'OTHER',
				reason: message,
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	sendEmailNotification: async (userId: string, subject: string, message: string) => {
		try {
			;

			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/notification/email`, {
				subject,
				message,
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	sendSmsNotification: async (userId: string, message: string) => {
		try {
			;

			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/notification/sms`, {
				message,
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	forceLogout: async (userId: string) => {
		try {
			;

			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/logout`, {});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	sendProfileUpdateRequest: async (userId: string, message: string) => {
		try {
			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/profile-update-request`, {
				message,
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	setInstagramError: async (userId: string) => {
		try {
			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/instagram-error`, {});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	resetInstagramError: async (userId: string) => {
		try {
			;

			const result = await adminPost<{ data: any }>(`/admin/v2/users/${userId}/instagram-reset`, {});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	getAppearanceGradeStats: async (region?: string, useCluster?: boolean) => {
		try {
			;

			const endpoint = '/admin/v2/users/appearance/stats';
			;

			const timestamp = new Date().getTime();

			const params = new URLSearchParams();
			params.append('_t', timestamp.toString());
			if (region) params.append('region', region);
			if (useCluster !== undefined) params.append('useCluster', useCluster.toString());

			const finalUrl = `${endpoint}?${params.toString()}`;

			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			let responseData: any;

			try {
				const raw = await adminGet<{ data: any }>(finalUrl);
				const result = raw.data;

				if (!result || Object.keys(result).length === 0) {
					return null;
				} else {
					responseData = result;
				}
			} catch (error) {
				throw error;
			}

			;

			const formattedData: FormattedData = {
				total: 0,
				stats: [],
				genderStats: [],
				unknownBreakdown: undefined,
			};

			if (typeof responseData === 'object' && responseData !== null) {
				;
				;

				if (responseData.all && responseData.male && responseData.female) {
					;

					const allStats = responseData.all;
					formattedData.total = allStats.total || 0;

					const grades = ['S', 'A', 'B', 'C', 'UNKNOWN'];
					formattedData.stats = grades.map((grade) => {
						const count = allStats[grade] || 0;
						const percentage = allStats.total > 0 ? (count / allStats.total) * 100 : 0;

						return {
							grade,
							count,
							percentage,
						};
					});

					formattedData.genderStats = [
						{
							gender: 'MALE',
							stats: grades.map((grade) => {
								const count = responseData.male[grade] || 0;
								const percentage =
									responseData.male.total > 0 ? (count / responseData.male.total) * 100 : 0;

								return {
									grade,
									count,
									percentage,
								};
							}),
						},
						{
							gender: 'FEMALE',
							stats: grades.map((grade) => {
								const count = responseData.female[grade] || 0;
								const percentage =
									responseData.female.total > 0 ? (count / responseData.female.total) * 100 : 0;

								return {
									grade,
									count,
									percentage,
								};
							}),
						},
					];

					if (responseData.unknownBreakdown) {
						formattedData.unknownBreakdown = responseData.unknownBreakdown;
					}

					;
					;
				} else {
					;

					if ('total' in responseData) {
						formattedData.total = responseData.total || 0;
					} else if ('data' in responseData && 'total' in responseData.data) {
						formattedData.total = responseData.data.total || 0;
					}
					;

					let statsData = [];
					if (Array.isArray(responseData.stats)) {
						statsData = responseData.stats;
					} else if (responseData.data && Array.isArray(responseData.data.stats)) {
						statsData = responseData.data.stats;
					}

					;

					formattedData.stats = statsData.map(
						(stat: { count: number; percentage: number; grade: string }) => {
							const count = stat.count || 0;
							let percentage = stat.percentage;

							if (typeof percentage !== 'number' && formattedData.total > 0) {
								percentage = (count / formattedData.total) * 100;
							}

							return {
								grade: stat.grade,
								count: count,
								percentage: percentage || 0,
							};
						},
					);

					;

					let genderStatsData = [];
					if (Array.isArray(responseData.genderStats)) {
						genderStatsData = responseData.genderStats;
					} else if (responseData.data && Array.isArray(responseData.data.genderStats)) {
						genderStatsData = responseData.data.genderStats;
					}

					;

					formattedData.genderStats = genderStatsData.map(
						(genderStat: { stats: any[]; gender: string }) => {
							const genderStatsArray = Array.isArray(genderStat.stats) ? genderStat.stats : [];
							const genderTotal = genderStatsArray.reduce(
								(sum: number, stat: { count: number }) => sum + (stat.count || 0),
								0,
							);

							const stats = genderStatsArray.map(
								(stat: { count: number; percentage: number; grade: string }) => {
									const count = stat.count || 0;
									let percentage = stat.percentage;

									if (typeof percentage !== 'number' && genderTotal > 0) {
										percentage = (count / genderTotal) * 100;
									}

									return {
										grade: stat.grade,
										count: count,
										percentage: percentage || 0,
									};
								},
							);

							return {
								gender: genderStat.gender,
								stats,
							};
						},
					);

					;
				}
			} else {
			}

			const allGrades = ['S', 'A', 'B', 'C', 'UNKNOWN'];

			allGrades.forEach((grade) => {
				if (!formattedData.stats.some((stat) => stat.grade === grade)) {
					formattedData.stats.push({
						grade,
						count: 0,
						percentage: 0,
					});
				}
			});

			formattedData.genderStats.forEach((genderStat) => {
				allGrades.forEach((grade) => {
					if (!genderStat.stats.some((stat) => stat.grade === grade)) {
						genderStat.stats.push({
							grade,
							count: 0,
							percentage: 0,
						});
					}
				});
			});

			;
			return formattedData;
		} catch (error: any) {
			throw error;
		}
	},

	deleteUser: async (
		userId: string,
		sendEmail: boolean = false,
		addToBlacklist: boolean = false,
	) => {
		try {
			const result = await adminRequest<{ data: any }>(`/admin/v2/users/${userId}`, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sendEmail, addToBlacklist }),
			});
			return result.data;
		} catch (error: any) {
			throw error.response?.data ?? error.body ?? error;
		}
	},

	getDuplicatePhoneUsers: async () => {
		try {
			const result = await adminGet<{ data: any }>('/admin/v2/users/duplicate-phones');

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	getVerifiedUsers: async (params: {
		page?: number;
		limit?: number;
		name?: string;
		university?: string;
	}) => {
		try {
			;

			const queryParams = new URLSearchParams();
			if (params.page) queryParams.append('page', params.page.toString());
			if (params.limit) queryParams.append('limit', params.limit.toString());
			if (params.name) queryParams.append('name', params.name);
			if (params.university) queryParams.append('university', params.university);

			const result = await adminGet<{ data: any[]; meta: any }>(`/admin/v2/users?filter=verified&${queryParams.toString()}`);

			return { data: result.data, meta: result.meta };
		} catch (error: any) {
			throw error;
		}
	},

	getUniversityVerificationPending: async (params: {
		page?: number;
		limit?: number;
		name?: string;
		university?: string;
		queue?: VerificationQueueType;
	}): Promise<UniversityVerificationPendingResponse> => {
		try {
			const queryParams = new URLSearchParams();
			if (params.page) queryParams.append('page', params.page.toString());
			if (params.limit) queryParams.append('limit', params.limit.toString());
			if (params.name) queryParams.append('name', params.name);
			if (params.university) queryParams.append('university', params.university);
			if (params.queue) queryParams.append('queue', params.queue);

			const res = await adminGet<{ data: UniversityVerificationPendingResponse }>(
				`/admin/v2/profile-review/university-verification/pending?${queryParams.toString()}`,
			);
			const result = res.data;

			return result;
		} catch (error: any) {
			throw error;
		}
	},

	// type: 대기 목록 행의 서류 종류(대학/직장). 없으면 서버 기본값(대학)으로 처리된다.
	// companyNameOrOptions: 직장 서류 공식 회사명(기본 비공개 저장) 및/또는 큐 항목의 reviewTarget을 그대로 전달한다.
	// 기존 외부 경로는 3번째 인자 생략 또는 문자열 companyName 전달 모두 호환된다.
	approveUniversityVerification: async (
		userId: string,
		type?: VerificationDocumentScope,
		companyNameOrOptions?: string | UniversityVerificationActionOptions,
	) => {
		try {
			const companyName =
				typeof companyNameOrOptions === 'string'
					? companyNameOrOptions
					: companyNameOrOptions?.companyName;
			const reviewTarget =
				typeof companyNameOrOptions === 'object' && companyNameOrOptions !== null
					? companyNameOrOptions.reviewTarget
					: undefined;
			const trimmedCompany = companyName?.trim();

			const result = await adminPost<{ data: any }>(
				'/admin/v2/profile-review/university-verification/approve',
				{
					userId,
					...(type ? { type } : {}),
					...(trimmedCompany ? { companyName: trimmedCompany } : {}),
					...(reviewTarget ? { reviewTarget } : {}),
				},
			);

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	// 직장 서류 승인 시 선택할 공식 회사명 화이트리스트 카탈로그 조회
	getWorkplaceCompanies: async (): Promise<WorkplaceCompanyCatalogItem[]> => {
		const res = await adminGet<{ data: { companies?: WorkplaceCompanyCatalogItem[] } }>(
			'/admin/v2/profile-review/workplace-companies',
		);
		return res.data?.companies ?? [];
	},

	// 회원의 확정 회사명 즉시 철회 (신고·이직·오표시)
	clearWorkplaceCompany: async (userId: string) => {
		const res = await adminDelete<{ data: { success: boolean; cleared: boolean; message: string } }>(
			`/admin/v2/profile-review/workplace-company/${encodeURIComponent(userId)}`,
		);
		return res.data;
	},

	// type: 대기 목록 행의 서류 종류(대학/직장). 없으면 서버 기본값(대학)으로 처리된다.
	// options.reviewTarget: 큐 항목에서 받은 reviewTarget을 그대로 전달한다. 기존 외부 경로는 생략 가능.
	rejectUniversityVerification: async (
		userId: string,
		type?: VerificationDocumentScope,
		options?: UniversityVerificationActionOptions,
	) => {
		try {
			const result = await adminPost<{ data: any }>(
				'/admin/v2/profile-review/university-verification/reject',
				{
					userId,
					...(type ? { type } : {}),
					...(options?.reviewTarget ? { reviewTarget: options.reviewTarget } : {}),
				},
			);

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	// 대학교 인증 상태 조회 — 사용자 상세 응답에 인증 상태가 없어
	// 인증 대기 목록(학생증 제출 여부) + 대학 소속 목록(인증 일시)을 조합해 판정한다.
	getUniversityVerificationStatus: async (params: {
		userId: string;
		name?: string;
		universityName?: string;
	}): Promise<{
		status: 'verified' | 'pending' | 'unverified' | 'unknown';
		certificateImageUrl?: string;
	}> => {
		try {
			const pending = await adminGet<{ data: any }>(
				'/admin/v2/profile-review/university-verification/pending',
				{
					page: 1,
					limit: 100,
					name: params.name,
					university: params.universityName,
				},
			);
			const pendingUser = pending.data?.users?.find((u: any) => u.id === params.userId);
			if (pendingUser) {
				return {
					status: 'pending',
					certificateImageUrl: pendingUser.certificateImageUrl,
				};
			}

			if (params.universityName) {
				const uniList = await universities.getList({ name: params.universityName, limit: 100 });
				const university = (uniList?.items ?? []).find(
					(u: any) => u.name === params.universityName,
				);
				if (university?.id) {
					const associations = await universities.getAssociations(university.id);
					const me = (associations?.users ?? []).find(
						(u: any) => u.userId === params.userId,
					);
					if (me) {
						return { status: me.verifiedAt ? 'verified' : 'unverified' };
					}
				}
			}
			return { status: 'unknown' };
		} catch {
			return { status: 'unknown' };
		}
	},

	getBlacklistUsers: async (region?: string) => {
		try {
			;

			const params = new URLSearchParams();
			if (region) params.append('region', region);

			const result = await adminGet<{ data: any[]; meta: any }>(`/admin/v2/users?filter=blacklisted&${params.toString()}`);

			return { data: result.data, meta: result.meta };
		} catch (error: any) {
			throw error;
		}
	},

	releaseFromBlacklist: async (userId: string) => {
		try {
			;

			const result = await adminPatch<{ data: any }>(`/admin/v2/users/${userId}/blacklist/release`);

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	searchUsersForReset: async (params: {
		name?: string;
		phoneNumber?: string;
		page?: number;
		limit?: number;
	}) => {
		try {
			const queryParams: Record<string, string> = {
				page: String(params.page || 1),
				limit: String(params.limit || 10),
			};
			if (params.name) queryParams.name = params.name;
			if (params.phoneNumber) queryParams.phoneNumber = params.phoneNumber;

			const result = await adminGet<{ data: any; meta: any }>('/admin/v2/users/search', queryParams);
			return result;
		} catch (error: any) {
			throw error;
		}
	},

	resetPassword: async (userId: string) => {
		try {
			;

			const result = await adminPatch<{ data: any }>(`/admin/v2/users/${userId}/reset-password`);

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},

	getReapplyUsers: async (page: number = 1, limit: number = 10, region?: string, name?: string) => {
		try {
			const queryParams = new URLSearchParams();
			queryParams.append('filter', 'resubmission');
			queryParams.append('page', page.toString());
			queryParams.append('limit', limit.toString());
			if (region) queryParams.append('region', region);
			if (name) queryParams.append('name', name);

			const result = await adminGet<{ data: any[]; meta: any }>(`/admin/v2/users?${queryParams.toString()}`);

			return { data: result.data, meta: result.meta };
		} catch (error: any) {
			throw error;
		}
	},

	getPendingUsers: async (page: number = 1, limit: number = 10, region?: string, name?: string) => {
		try {
			const queryParams = new URLSearchParams();
			queryParams.append('filter', 'pending');
			queryParams.append('page', page.toString());
			queryParams.append('limit', limit.toString());
			if (region) queryParams.append('region', region);
			if (name) queryParams.append('name', name);

			const result = await adminGet<{ data: any[]; meta: any }>(`/admin/v2/users?${queryParams.toString()}`);

			return { data: result.data, meta: result.meta };
		} catch (error: any) {
			throw error;
		}
	},

	getRejectedUsers: async (
		page: number = 1,
		limit: number = 10,
		region?: string,
		name?: string,
	) => {
		try {
			const queryParams = new URLSearchParams();
			queryParams.append('filter', 'rejected');
			queryParams.append('page', page.toString());
			queryParams.append('limit', limit.toString());
			if (region) queryParams.append('region', region);
			if (name) queryParams.append('name', name);

			const result = await adminGet<{ data: any[]; meta: any }>(`/admin/v2/users?${queryParams.toString()}`);

			return { data: result.data, meta: result.meta };
		} catch (error: any) {
			throw error;
		}
	},

	revokeUserApproval: async (userId: string, revokeReason: string) => {
		try {
			;

			const result = await adminPatch<{ data: any }>(`/admin/v2/users/${userId}/revoke-approval`, {
				revokeReason,
			});

			return result.data;
		} catch (error: any) {
			throw error;
		}
	},
};

export const userEngagement = {
	getStats: async (startDate?: string, endDate?: string, includeDeleted?: boolean) => {
		try {
			const params: Record<string, string> = {};
			if (startDate) params.from = startDate;
			if (endDate) params.to = endDate;
			if (includeDeleted !== undefined) params.includeDeleted = String(includeDeleted);

			const res = await adminGet<{ data: any }>('/admin/v2/stats/engagement', params);
			const payload = res.data ?? {};
			return {
				stats: {
					likesPerUser: payload.likesPerUser ?? { mean: 0, median: 0 },
					mutualLikesPerUser: payload.mutualLikesPerUser ?? { mean: 0, median: 0 },
					chatOpensPerUser: payload.chatOpensPerUser ?? { mean: 0, median: 0 },
					likeEngagement: payload.likeEngagement ?? { activeUsers: 0, totalUsers: 0, rate: 0 },
					mutualLikeEngagement:
						payload.mutualLikeEngagement ?? { activeUsers: 0, totalUsers: 0, rate: 0 },
					chatOpenEngagement:
						payload.chatOpenEngagement ?? { activeUsers: 0, totalUsers: 0, rate: 0 },
					periodEngagement: payload.periodEngagement,
				},
				startDate: payload.startDate ?? startDate ?? null,
				endDate:
					payload.endDate ??
					endDate ??
					new Date().toISOString().split('T')[0],
				periodType: payload.periodType ?? (startDate || endDate ? 'custom' : 'all'),
			};
		} catch (error: any) {
			throw error;
		}
	},
};
