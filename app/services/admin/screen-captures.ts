import { adminGet, type AdminQueryParams } from '@/shared/lib/http/admin-fetch';

export interface ScreenCaptureUserSummary {
  id: string;
  name: string | null;
  gender: string | null;
  age: number | null;
  universityName: string | null;
  country: 'kr' | 'jp';
}

export interface ScreenCaptureEventItem {
  id: string;
  userId: string;
  screen: string;
  screenLabel: string;
  targetUserId: string | null;
  chatRoomId: string | null;
  platform: 'ios' | 'android' | string | null;
  country: string;
  captureCount24h: number;
  createdAt: string;
  capturer: ScreenCaptureUserSummary | null;
  target: ScreenCaptureUserSummary | null;
}

export type ScreenCaptureListParams = {
  page?: number;
  limit?: number;
  search?: string;
  userId?: string;
  targetUserId?: string;
  involvedUserId?: string;
  screen?: string;
  platform?: 'ios' | 'android';
  minCount24h?: number;
  from?: string;
  to?: string;
};

export interface ScreenCaptureListResponse {
  items: ScreenCaptureEventItem[];
  total: number;
  page: number;
  limit: number;
}

export type UserScreenCaptureRole = 'all' | 'capturer' | 'target';

export interface UserScreenCaptureHistoryParams {
  limit?: number;
  role?: UserScreenCaptureRole;
}

export interface UserScreenCaptureHistoryResponse {
  userId: string;
  asCapturerCount: number;
  asCapturerCount24h: number;
  asTargetCount: number;
  items: ScreenCaptureEventItem[];
}

export const SCREEN_CAPTURE_OPTIONS = [
  { value: 'partner_profile', label: '상대 프로필' },
  { value: 'chat_room', label: '채팅방' },
  { value: 'matching_history', label: '매칭 이력' },
  { value: 'viewed_me', label: '나를 본 사람' },
  { value: 'likes_box', label: '받은 좋아요 함' },
  { value: 'direct_find', label: '바로 찾기' },
  { value: 'first_meet', label: '첫 만남' },
  { value: 'meeting_member', label: '미팅 멤버' },
  { value: 'meeting_member_profile', label: '미팅 멤버 프로필' },
  { value: 'promise_profile', label: '약속 프로필' },
  { value: 'promise_host_profile', label: '약속 주최자 프로필' },
  { value: 'promise_applicant_profile', label: '약속 지원자 프로필' },
  { value: 'matchmaker_ask_profile', label: '주선자 질문 프로필' },
  { value: 'photo_rating', label: '사진 평가' },
  { value: 'first_impression_rate', label: '첫인상 사진 평가' },
  { value: 'boyfriend_look', label: '남친룩 프로필' },
  { value: 'photo_maker', label: '포토 메이커' },
] as const;

export const screenCaptures = {
  getList: async (
    params: ScreenCaptureListParams = {},
    country?: 'kr' | 'jp' | null,
  ): Promise<ScreenCaptureListResponse> => {
    const response = await adminGet<{ data: ScreenCaptureListResponse }>(
      '/admin/v2/screen-captures',
      params as AdminQueryParams,
      country ? { headers: { 'x-country': country } } : undefined,
    );
    return response.data;
  },

  getUserHistory: async (
    userId: string,
    params: UserScreenCaptureHistoryParams = {},
    country?: 'kr' | 'jp' | null,
  ): Promise<UserScreenCaptureHistoryResponse> => {
    const response = await adminGet<{ data: UserScreenCaptureHistoryResponse }>(
      `/admin/v2/screen-captures/users/${encodeURIComponent(userId)}`,
      params as AdminQueryParams,
      country ? { headers: { 'x-country': country } } : undefined,
    );
    return response.data;
  },
};
