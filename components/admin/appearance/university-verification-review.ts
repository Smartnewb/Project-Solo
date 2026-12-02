import type {
	UniversityVerificationPendingItem,
	UniversityVerificationPendingResponse,
	VerificationDocumentScope,
	VerificationQueueType,
	VerificationReviewTarget,
} from '@/app/services/admin';
import { getAdminErrorMessage } from '@/shared/lib/http/admin-fetch';

export type VerificationQueueTab = 'pending' | 'post_review';

export interface QueueSupportState {
	/** 구서버가 요청한 대기열 구분을 지원하지 않아 전체 처리를 차단해야 하는 상태 */
	queueUnsupported: boolean;
	/** 응답 항목 중 reviewTarget이 누락되거나 비정상인 건이 존재함 */
	hasMissingReviewTarget: boolean;
	/** 상단 경고 배너에 표시할 차단 안내 문구 */
	warningMessage: string | null;
}

export interface VerificationActionErrorResult {
	isStale: boolean;
	message: string;
}

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
	SCHOOL_EMAIL: '학교 이메일',
	STUDENT_ID: '학생증',
	ENROLLMENT: '재학증명서',
	GRAD_STUDENT_ID: '대학원 학생증',
	GRAD_ENROLLMENT: '대학원 재학증명서',
	GRADUATION_CERTIFICATE: '졸업증명서',
	EMPLOYEE_ID: '사원증',
	EMPLOYMENT_CERTIFICATE: '재직증명서',
	INTERN_CONFIRMATION: '인턴 확인서',
};

const STALE_ERROR_CODE_PATTERN =
	/STALE|CONFLICT|MISMATCH|SUPERSEDED|REPLACED|ALREADY_PROCESSED|ALREADY_REVIEWED|ALREADY_VERIFIED|OUTDATED|VERSION/i;

const GENERIC_HTTP_MESSAGE_PATTERN =
	/^(Request failed:\s*\d+|Conflict|Not Found|Precondition Failed)$/i;

/** API 계약: reviewTarget = { kind: 'submission' | 'legacy', id: string, version: string } */
export function isValidReviewTarget(
	value: unknown,
): value is VerificationReviewTarget {
	if (!value || typeof value !== 'object') return false;
	const candidate = value as Record<string, unknown>;
	const validKind =
		candidate.kind === 'submission' || candidate.kind === 'legacy';
	const validId =
		typeof candidate.id === 'string' && candidate.id.trim().length > 0;
	const validVersion =
		typeof candidate.version === 'string' &&
		candidate.version.trim().length > 0;
	return validKind && validId && validVersion;
}

/** 승인·반려 요청에 넘길 서류 종류: 'workplace'만 직장, 나머지는 대학 */
export function getVerificationType(
	user: Pick<UniversityVerificationPendingItem, 'type'>,
): VerificationDocumentScope {
	return user.type === 'workplace' ? 'workplace' : 'university';
}

/** 목록 행과 확인 창에 보여줄 '대학/직장 · 서류 이름(· 승격)' */
export function getDocumentSummary(
	user: Pick<
		UniversityVerificationPendingItem,
		'type' | 'documentType' | 'kind' | 'priceTierChange'
	>,
): string {
	const typeLabel = getVerificationType(user) === 'workplace' ? '직장' : '대학';
	const documentLabel =
		(user.documentType && DOCUMENT_TYPE_LABELS[user.documentType]) || '학생증';
	const parts = [typeLabel, documentLabel];
	if (user.kind === 'UPGRADE') parts.push('승격');
	if (user.priceTierChange === 'DOWN') parts.push('요금이 내려가는 변경');
	return parts.join(' · ');
}

/** 확인 창 제목·본문의 인증 이름: 직장 서류면 '직장', 아니면 기존대로 '학생증' */
export function getConfirmSubject(
	user: Pick<UniversityVerificationPendingItem, 'type'> | null,
): string {
	return user && getVerificationType(user) === 'workplace' ? '직장' : '학생증';
}

/**
 * 같은 회원이 대학·직장 서류 또는 중복·교체 제출본을 함께 가질 수 있어
 * reviewTarget(kind+id+version)까지 포함해 행을 유일하게 구분한다.
 */
export function getVerificationRowKey(
	user: Pick<
		UniversityVerificationPendingItem,
		'id' | 'type' | 'reviewTarget' | 'createdAt'
	>,
	index?: number,
): string {
	const scope = getVerificationType(user);
	if (isValidReviewTarget(user.reviewTarget)) {
		return `${user.id}:${scope}:${user.reviewTarget.kind}:${user.reviewTarget.id}:${user.reviewTarget.version}`;
	}
	return `${user.id}:${scope}:no-target:${user.createdAt || ''}:${index ?? 0}`;
}

/**
 * 행이 사후확인(OCR 자동승인) 대상인지 판정한다.
 * 구서버가 queue=post_review 를 무시하고 미심사 행을 내려줄 때 사후확인으로 오표시하지 않는다.
 */
export function isPostReviewItem(
	user: Pick<UniversityVerificationPendingItem, 'isPostReview'>,
	activeQueue: VerificationQueueTab,
	responseQueue?: VerificationQueueType,
): boolean {
	if (typeof user.isPostReview === 'boolean') {
		return user.isPostReview;
	}
	return activeQueue === 'post_review' && responseQueue === 'post_review';
}

export function evaluateQueueSupport(
	response: UniversityVerificationPendingResponse | null | undefined,
	requestedQueue: VerificationQueueTab,
): QueueSupportState {
	const users = Array.isArray(response?.users) ? response.users : [];
	const responseQueue = response?.queue;

	const queueMismatch =
		responseQueue !== undefined && responseQueue !== requestedQueue;
	const legacyIgnoredPostReview =
		requestedQueue === 'post_review' &&
		responseQueue === undefined &&
		users.length > 0 &&
		users.some((u) => u.isPostReview !== true);

	const queueUnsupported = queueMismatch || legacyIgnoredPostReview;
	const missingTargetCount = users.filter(
		(u) => !isValidReviewTarget(u.reviewTarget),
	).length;
	const hasMissingReviewTarget = missingTargetCount > 0;

	if (queueUnsupported) {
		return {
			queueUnsupported: true,
			hasMissingReviewTarget,
			warningMessage:
				'현재 서버가 요청한 심사 대기열 구분을 지원하지 않아 오처리를 막기 위해 승인·거절(확인 완료·승인 취소)을 차단했습니다. 서버 반영 후 새로고침해 주세요.',
		};
	}

	if (hasMissingReviewTarget) {
		const allMissing = missingTargetCount === users.length;
		return {
			queueUnsupported: false,
			hasMissingReviewTarget: true,
			warningMessage: allMissing
				? '현재 서버 응답에 심사 대상 정보(reviewTarget)가 없어 오처리를 막기 위해 승인·거절(확인 완료·승인 취소)을 차단했습니다. 서버 반영 후 새로고침해 주세요.'
				: '일부 서류 항목에 심사 대상 정보(reviewTarget)가 없어 해당 항목의 승인·거절(확인 완료·승인 취소)을 차단했습니다. 새로고침해 최신 목록을 확인해 주세요.',
		};
	}

	return {
		queueUnsupported: false,
		hasMissingReviewTarget: false,
		warningMessage: null,
	};
}

export function canProcessVerificationRow(
	user: Pick<UniversityVerificationPendingItem, 'reviewTarget'> | null | undefined,
	queueSupport: QueueSupportState,
): boolean {
	if (!user || queueSupport.queueUnsupported) return false;
	return isValidReviewTarget(user.reviewTarget);
}

export function getRowBlockReason(
	user: Pick<UniversityVerificationPendingItem, 'reviewTarget'>,
	queueSupport: QueueSupportState,
): string | null {
	if (queueSupport.queueUnsupported) {
		return '처리 차단 · 대기열 미지원';
	}
	if (!isValidReviewTarget(user.reviewTarget)) {
		return '처리 차단 · 대상 정보 없음';
	}
	return null;
}

function extractStatus(error: unknown): number | null {
	if (!error || typeof error !== 'object') return null;
	const candidate = error as {
		status?: unknown;
		response?: { status?: unknown };
	};
	if (typeof candidate.status === 'number') return candidate.status;
	if (typeof candidate.response?.status === 'number') {
		return candidate.response.status;
	}
	return null;
}

function extractErrorCode(error: unknown): string | null {
	if (!error || typeof error !== 'object') return null;
	const candidate = error as {
		code?: unknown;
		body?: { code?: unknown; error?: { code?: unknown } } | null;
		response?: { data?: { code?: unknown; error?: { code?: unknown } } | null };
	};
	const raw =
		candidate.body?.error?.code ??
		candidate.body?.code ??
		candidate.response?.data?.error?.code ??
		candidate.response?.data?.code ??
		candidate.code;
	return typeof raw === 'string' && raw.trim().length > 0 ? raw.trim() : null;
}

/**
 * 승인/반려 실패가 중복 처리·서류 교체 레이스(stale)인지 판정한다.
 * 409/404/412 또는 stale/conflict/version 계열 에러 코드면 안내 후 목록을 갱신한다.
 */
export function classifyVerificationActionError(
	error: unknown,
	fallback = '서류 심사 처리 중 오류가 발생했습니다.',
): VerificationActionErrorResult {
	const status = extractStatus(error);
	const code = extractErrorCode(error);
	const rawMessage = getAdminErrorMessage(error, fallback);
	const hasUsefulDetail =
		Boolean(rawMessage) &&
		rawMessage !== fallback &&
		!GENERIC_HTTP_MESSAGE_PATTERN.test(rawMessage.trim());

	const isStale =
		status === 409 ||
		status === 404 ||
		status === 412 ||
		(code !== null && STALE_ERROR_CODE_PATTERN.test(code));

	if (!isStale) {
		return {
			isStale: false,
			message: hasUsefulDetail ? rawMessage : fallback,
		};
	}

	const baseMessage =
		status === 404
			? '심사 대상을 찾을 수 없습니다. 이미 처리되었거나 새 서류로 교체되어 최신 목록으로 갱신했습니다.'
			: '이미 다른 관리자가 처리했거나 새 서류로 교체되었습니다. 최신 목록으로 갱신했습니다.';

	return {
		isStale: true,
		message: hasUsefulDetail ? `${baseMessage} (${rawMessage})` : baseMessage,
	};
}
