import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import AdminService from '@/app/services/admin';
import type { AdminLikesParams, AppleRefundListParams, ProcessRefundRequest, RefundPreviewRequest } from '@/types/admin';

export const revenueKeys = {
  all: ['admin', 'revenue'] as const,
  gems: () => [...revenueKeys.all, 'gems'] as const,
  gemPricing: () => [...revenueKeys.all, 'gemPricing'] as const,
  chatRefund: () => [...revenueKeys.all, 'chatRefund'] as const,
  appleRefund: () => [...revenueKeys.all, 'appleRefund'] as const,
  likes: () => [...revenueKeys.all, 'likes'] as const,
};

// --- gems ---

export function useBulkGrantGems() {
  return useMutation({
    mutationFn: (data: { phoneNumbers?: string[]; csvFile?: File; gemAmount: number; message: string }) =>
      AdminService.gems.bulkGrant(data),
  });
}

// --- gemPricing ---

export function useGemPricingList() {
  return useQuery({
    queryKey: [...revenueKeys.gemPricing(), 'all'],
    queryFn: () => AdminService.gemPricing.getAll(),
  });
}

// --- chatRefund ---

export function useChatRefundSearchUsers(name: string) {
  return useQuery({
    queryKey: [...revenueKeys.chatRefund(), 'searchUsers', { name }],
    queryFn: () => AdminService.chatRefund.searchUsers(name),
    enabled: !!name,
  });
}

export function useChatRefundEligibleRooms(userId: string) {
  return useQuery({
    queryKey: [...revenueKeys.chatRefund(), 'eligibleRooms', { userId }],
    queryFn: () => AdminService.chatRefund.getEligibleRooms(userId),
    enabled: !!userId,
  });
}

export function usePreviewChatRefund() {
  return useMutation({
    mutationFn: (data: RefundPreviewRequest) => AdminService.chatRefund.previewRefund(data),
  });
}

export function useProcessChatRefund() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: ProcessRefundRequest) => AdminService.chatRefund.processRefund(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: revenueKeys.chatRefund() });
    },
  });
}

// --- appleRefund ---

export function useAppleRefundList(params: AppleRefundListParams = {}) {
  return useQuery({
    queryKey: [...revenueKeys.appleRefund(), 'list', params],
    queryFn: () => AdminService.appleRefund.getList(params),
  });
}

export function useAppleRefundDetail(id: string) {
  return useQuery({
    queryKey: [...revenueKeys.appleRefund(), 'detail', { id }],
    queryFn: () => AdminService.appleRefund.getDetail(id),
    enabled: !!id,
  });
}

export function useSyncAppleRefundStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => AdminService.appleRefund.syncRefundStatus(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: revenueKeys.appleRefund() });
    },
  });
}

// --- likes ---

export function useLikesList(params: AdminLikesParams) {
  return useQuery({
    queryKey: [...revenueKeys.likes(), 'list', params],
    queryFn: () => AdminService.likes.getList(params),
  });
}
