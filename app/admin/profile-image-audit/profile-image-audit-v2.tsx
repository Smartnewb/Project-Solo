'use client';
import { Button, Input } from '@heroui/react';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { Copy, Images, RefreshCw } from 'lucide-react';
import { profileImageAudit, userReview } from '@/app/services/admin';
import type { AdminAppearanceTag, ProfileImageAuditBulkActionResponse, ProfileImageAuditItem, ProfileImageAuditProfileRank, } from '@/app/services/admin';
import { getAdminErrorMessage } from '@/shared/lib/http/admin-fetch';
import { BlacklistRegisterModal } from '@/app/admin/blacklist/components/BlacklistRegisterModal';
import { DEFAULT_FILTERS, DELETE_REASON, PAGE_SIZE, SIMPLE_REJECT_REASON, } from './constants';
import { AuditBulkToolbar } from './components/AuditBulkToolbar';
import { AuditFiltersBar } from './components/AuditFiltersBar';
import { ConfirmAuditActionDialog } from './components/ConfirmAuditActionDialog';
import { DuplicatePhotoReviewMode } from './components/DuplicatePhotoReviewMode';
import { ProfileImageAuditGrid } from './components/ProfileImageAuditGrid';
import { auditFiltersFromQuery, auditFiltersToQuery, filterVisibleAuditItems, formatAppearanceTagLabel, formatProfileRank, getBulkActionCounts, getSelectedAuditGroup, isAuditRejected, summarizeBulkActionFailure, toggleAdminAppearanceTag } from './profile-image-audit-utils';
import type { AuditAction, AuditFilters } from './types';

/** 처리 후 사진이 어느 상태로 갔는지 알려 준다. */
function describeActionResult(action: AuditAction, count: number, restoredRejected: boolean): string {
    const n = `${count.toLocaleString()}장`;
    if (action === 'mark-ok') {
        return restoredRejected
            ? `${n}을 되돌려 정상 처리했습니다. 다시 승인 사진으로 노출됩니다.`
            : `${n}을 정상 처리했습니다. '정상 처리'에서 다시 볼 수 있습니다.`;
    }
    if (action === 'second-review') return `${n}을 '2차 검토'로 보냈습니다.`;
    if (action === 'reject') {
        return `${n}에 사진 변경을 요청하고 '거절됨'으로 옮겼습니다. 회원이 새 사진을 올리면 사진 심사를 거쳐 '2차 검토'로 돌아옵니다.`;
    }
    return `${n}을 삭제했습니다.`;
}

export default function ProfileImageAuditV2() {
    return (<Suspense fallback={null}>
      <ProfileImageAuditContent></ProfileImageAuditContent>
    </Suspense>);
}

function ProfileImageAuditContent() {
    const searchParams = useSearchParams();
    const pathname = usePathname();
    const [initial] = useState(() => auditFiltersFromQuery(searchParams, DEFAULT_FILTERS));
    const latestLoad = useRef(0);
    const [items, setItems] = useState<readonly ProfileImageAuditItem[]>([]);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(initial.page);
    const [filters, setFilters] = useState<AuditFilters>(initial.filters);
    const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
    const [pendingAction, setPendingAction] = useState<AuditAction | null>(null);
    const [blacklistTarget, setBlacklistTarget] = useState<ProfileImageAuditItem | null>(null);
    const [rankUpdatingUserId, setRankUpdatingUserId] = useState<string | null>(null);
    const appearanceTagsInFlightRef = useRef<Set<string>>(new Set());
    const savedTagTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
    const [appearanceTagsUpdatingUserIds, setAppearanceTagsUpdatingUserIds] = useState<ReadonlySet<string>>(() => new Set());
    const [appearanceTagsSavedUserIds, setAppearanceTagsSavedUserIds] = useState<ReadonlySet<string>>(() => new Set());
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [duplicateMode, setDuplicateMode] = useState(false);
    const selectedGroup = useMemo(() => getSelectedAuditGroup(items, selectedIds), [items, selectedIds]);
    const removesLastApprovedImage = selectedGroup.selectedItems.some(item => selectedGroup.selectedItems.filter(selected => selected.profileId === item.profileId).length >= item.approvedImageCount);
    const load = async () => {
        const requestId = ++latestLoad.current;
        try {
            setLoading(true);
            setError(null);
            const response = await profileImageAudit.list({ page, limit: PAGE_SIZE, ...filters });
            if (requestId !== latestLoad.current) return;
            const visibleItems = filterVisibleAuditItems(response.data, filters);
            const hiddenItemCount = response.data.length - visibleItems.length;
            setItems(visibleItems);
            setTotal(Math.max(response.meta.total - hiddenItemCount, visibleItems.length));
            setTotalPages(response.meta.totalPages);
            setSelectedIds(new Set());
        }
        catch (loadError) {
            if (requestId !== latestLoad.current) return;
            const message = loadError instanceof Error
                ? getAdminErrorMessage(loadError, '프로필 이미지 전수검사 목록 조회 실패')
                : '프로필 이미지 전수검사 목록 조회 실패';
            setError(message);
        }
        finally {
            if (requestId === latestLoad.current) setLoading(false);
        }
    };
    useEffect(() => {
        if (!duplicateMode) load();
    }, [page, filters, duplicateMode]);
    useEffect(() => {
        const timers = savedTagTimersRef.current;
        return () => {
            timers.forEach((timer) => clearTimeout(timer));
            timers.clear();
        };
    }, []);
    useEffect(() => {
        if (!pathname) return;
        const query = auditFiltersToQuery(filters, page);
        if (query === (searchParams?.toString() ?? '')) return;
        // 주소만 바꾼다. Next.js 15 는 이 호출을 useSearchParams 에 반영하고 화면을 다시 불러오지 않는다.
        window.history.replaceState(window.history.state, '', query ? `${pathname}?${query}` : pathname);
    }, [filters, page, pathname, searchParams]);
    const handleFilterChange = (nextFilters: AuditFilters) => {
        setFilters(nextFilters);
        setPage(1);
    };
    const toggleSelection = (profileImageId: string) => {
        if (items.find(item => item.profileImageId === profileImageId)?.selectable === false)
            return;
        setSelectedIds((current) => {
            const next = new Set(current);
            if (next.has(profileImageId)) {
                next.delete(profileImageId);
            }
            else {
                next.add(profileImageId);
            }
            return next;
        });
    };
    // '거절됨'이 아닌 화면에서 전체선택은 거절된 사진을 빼고 고른다. 섞여 고르면 되돌리기 말고는 할 수 있는 일이 없다.
    const selectVisibleItems = () => {
        const includeRejected = filters.auditStatus === 'rejected';
        setSelectedIds(new Set(items
            .filter(item => item.selectable !== false && (includeRejected || !isAuditRejected(item)))
            .map((item) => item.profileImageId)));
    };
    const handleRankChange = async (item: ProfileImageAuditItem, rank: ProfileImageAuditProfileRank) => {
        if ((item.profileRank ?? 'UNKNOWN') === rank || rankUpdatingUserId !== null)
            return;
        const previousItems = items;
        setRankUpdatingUserId(item.userId);
        setItems((current) => current.map((entry) => entry.userId === item.userId ? { ...entry, profileRank: rank } : entry));
        try {
            await userReview.updateUserRank(item.userId, rank);
            setNotice(`등급을 ${formatProfileRank(rank)}로 변경했습니다.`);
        }
        catch (rankError) {
            setItems(previousItems);
            const message = rankError instanceof Error
                ? getAdminErrorMessage(rankError, '등급 변경 실패')
                : '등급 변경 실패';
            setError(message);
        }
        finally {
            setRankUpdatingUserId(null);
        }
    };
    const markAppearanceTagsSaved = (userId: string) => {
        const existingTimer = savedTagTimersRef.current.get(userId);
        if (existingTimer) clearTimeout(existingTimer);
        setAppearanceTagsSavedUserIds((current) => {
            const next = new Set(current);
            next.add(userId);
            return next;
        });
        const timer = setTimeout(() => {
            savedTagTimersRef.current.delete(userId);
            setAppearanceTagsSavedUserIds((current) => {
                if (!current.has(userId)) return current;
                const next = new Set(current);
                next.delete(userId);
                return next;
            });
        }, 1800);
        savedTagTimersRef.current.set(userId, timer);
    };
    const handleAppearanceTagToggle = async (item: ProfileImageAuditItem, tag: AdminAppearanceTag) => {
        const { userId } = item;
        if (appearanceTagsInFlightRef.current.has(userId))
            return;
        const previousTags = item.adminAppearanceTags;
        const nextTags = toggleAdminAppearanceTag(previousTags, tag);
        const added = nextTags.includes(tag);
        appearanceTagsInFlightRef.current.add(userId);
        setAppearanceTagsUpdatingUserIds((current) => {
            const next = new Set(current);
            next.add(userId);
            return next;
        });
        setError(null);
        setItems((current) => current.map((entry) => entry.userId === userId ? { ...entry, adminAppearanceTags: nextTags } : entry));
        try {
            const response = await profileImageAudit.updateAppearanceTags(userId, nextTags);
            const syncedTags = Array.isArray(response?.data?.tags) ? response.data.tags : nextTags;
            setItems((current) => current.map((entry) => entry.userId === userId ? { ...entry, adminAppearanceTags: syncedTags } : entry));
            const userLabel = item.userName || `회원 ${userId}`;
            setNotice(`${userLabel} 외모 태그 [${formatAppearanceTagLabel(tag)}] ${added ? '추가' : '해제'} 저장됨`);
            markAppearanceTagsSaved(userId);
        }
        catch (tagError) {
            setItems((current) => current.map((entry) => entry.userId === userId ? { ...entry, adminAppearanceTags: previousTags } : entry));
            setNotice(null);
            const message = tagError instanceof Error
                ? getAdminErrorMessage(tagError, '외모 태그 저장 실패')
                : '외모 태그 저장 실패';
            setError(message);
        }
        finally {
            appearanceTagsInFlightRef.current.delete(userId);
            setAppearanceTagsUpdatingUserIds((current) => {
                if (!current.has(userId)) return current;
                const next = new Set(current);
                next.delete(userId);
                return next;
            });
        }
    };
    const runAction = async (rejectReason?: string) => {
        if (!pendingAction || selectedGroup.selectedIds.length === 0)
            return;
        try {
            setBusy(true);
            setError(null);
            setNotice(null);
            let response: ProfileImageAuditBulkActionResponse;
            if (pendingAction === 'mark-ok') {
                response = await profileImageAudit.bulkMarkOk({ profileImageIds: selectedGroup.selectedIds });
            }
            else if (pendingAction === 'second-review') {
                response = await profileImageAudit.bulkFlagSecondReview({ profileImageIds: selectedGroup.selectedIds });
            }
            else if (pendingAction === 'reject') {
                const characterOnly = selectedGroup.selectedItems.length > 0
                    && selectedGroup.selectedItems.every((item) => item.kind === 'blind_asset');
                response = await profileImageAudit.bulkReject({
                    profileImageIds: selectedGroup.selectedIds,
                    reason: rejectReason?.trim() || SIMPLE_REJECT_REASON,
                    ...(characterOnly ? { confirmationPhrase: '캐릭터만 내리기' } : {}),
                });
            }
            else {
                response = await profileImageAudit.bulkDelete({
                    profileImageIds: selectedGroup.selectedIds,
                    reason: DELETE_REASON,
                    confirmationPhrase: removesLastApprovedImage ? '재업로드 필요' : '삭제',
                });
            }
            const failureMessage = summarizeBulkActionFailure(response);
            const counts = getBulkActionCounts(response);
            if (failureMessage) {
                setError(failureMessage);
                if (counts.succeeded === 0) {
                    setPendingAction(null);
                    return;
                }
            }
            if (counts.succeeded > 0) {
                const restoredRejected = selectedGroup.selectedItems.some(isAuditRejected);
                setNotice(describeActionResult(pendingAction, counts.succeeded, restoredRejected));
            }
            setPendingAction(null);
            await load();
            if (failureMessage) setError(failureMessage);
        }
        catch (actionError) {
            const message = actionError instanceof Error
                ? getAdminErrorMessage(actionError, '프로필 이미지 처리 실패')
                : '프로필 이미지 처리 실패';
            setError(message);
        }
        finally {
            setBusy(false);
        }
    };
    const openBlacklist = () => {
        if (selectedGroup.selectedItems.length === 0 || selectedGroup.selectedUserIds.length !== 1)
            return;
        setBlacklistTarget(selectedGroup.selectedItems[0] ?? null);
    };
    const blacklistHandoff = useMemo(() => {
        if (selectedGroup.selectedItems.length === 0 || selectedGroup.selectedUserIds.length !== 1) {
            return null;
        }
        return profileImageAudit.buildBlacklistHandoff(selectedGroup.selectedItems);
    }, [selectedGroup]);
    return (<div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <div>
          <Images></Images>
          <h1 className="text-2xl font-bold">프로필 이미지 전수검사</h1>
          <p>
            {filters.population === 'character_original'
              ? '사진을 올려 캐릭터를 만든 회원의 원본 사진입니다. 예전 방식(v1)과 최신 방식(v2)이 함께 나오고, 사진을 올리지 않은 기본 캐릭터는 빠집니다. 이 사진으로 외모 등급을 매기면 됩니다.'
              : '캐릭터 없이 본인 사진으로 공개된 회원만 봅니다. 기존 전수검사입니다.'}
            {' '}· 총 {total.toLocaleString()}장
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button onPress={() => setDuplicateMode((current) => !current)} variant={duplicateMode ? 'primary' : 'secondary'} aria-pressed={duplicateMode}>{<Copy></Copy>}
            {duplicateMode ? '중복검사 끝내기' : '중복검사'}
          </Button>
          {!duplicateMode && (<Button onPress={load} isDisabled={loading || busy} variant="secondary">{<RefreshCw></RefreshCw>}
            새로고침
          </Button>)}
        </div>
      </div>

      <div>
        <AuditFiltersBar filters={filters} onChange={handleFilterChange}></AuditFiltersBar>
        {duplicateMode ? <DuplicatePhotoReviewMode filters={filters}></DuplicatePhotoReviewMode> : (<>
        <AuditBulkToolbar group={selectedGroup} visibleCount={items.length} busy={busy} onSelectVisible={selectVisibleItems} onAction={setPendingAction} onBlacklist={openBlacklist}></AuditBulkToolbar>
        {notice && <aside role="alert" className="rounded-lg border p-3">{notice}</aside>}
        {error && <aside role="alert" className="rounded-lg border p-3">{error}</aside>}
        {!loading && !error && items.length === 0 && filters.search && filters.auditStatus !== undefined && (<aside className="rounded-lg border p-3">
            이 상태에는 &apos;{filters.search}&apos; 검색 결과가 없습니다.{' '}
            <Button size="sm" variant="secondary" onPress={() => handleFilterChange({ ...filters, auditStatus: undefined, includeAlreadyAudited: true })}>전체 상태에서 찾기</Button>
          </aside>)}
        <ProfileImageAuditGrid items={items} selectedIds={selectedIds} loading={loading} onToggle={toggleSelection} onRankChange={handleRankChange} rankUpdatingUserId={rankUpdatingUserId} onAppearanceTagToggle={handleAppearanceTagToggle} appearanceTagsUpdatingUserIds={appearanceTagsUpdatingUserIds} appearanceTagsSavedUserIds={appearanceTagsSavedUserIds}></ProfileImageAuditGrid>
        {totalPages > 1 && (<div style={{ display: "flex", paddingTop: 8 }}>
            <nav aria-label="페이지 이동" className="flex items-center justify-center gap-3"><Button variant="secondary" isDisabled={page <= 1} onPress={() => ((_, value) => setPage(value))({} as never, page - 1)}>이전</Button><Input type="number" aria-label="페이지 번호" min={1} max={totalPages} value={page} onChange={event => setPage(Number(event.target.value))} className="w-16 rounded border p-2"></Input><span>/ {totalPages}</span><Button variant="secondary" isDisabled={page >= totalPages} onPress={() => ((_, value) => setPage(value))({} as never, page + 1)}>다음</Button></nav>
          </div>)}
        </>)}
      </div>

      <ConfirmAuditActionDialog action={pendingAction} selectedCount={selectedGroup.selectedIds.length} busy={busy} removesLastApprovedImage={removesLastApprovedImage} onClose={() => setPendingAction(null)} onConfirm={runAction}></ConfirmAuditActionDialog>

      {blacklistTarget && (<BlacklistRegisterModal open user={{
                id: blacklistTarget.userId,
                name: `유저 ${blacklistTarget.userId}`,
                age: blacklistTarget.age ?? undefined,
                gender: blacklistTarget.gender ?? undefined,
                universityName: blacklistTarget.universityName ?? undefined,
            }} initialReason={blacklistHandoff?.reason} initialMemo={blacklistHandoff?.memo} onClose={() => setBlacklistTarget(null)} onSuccess={() => {
                setBlacklistTarget(null);
                load();
            }}></BlacklistRegisterModal>)}
    </div>);
}
