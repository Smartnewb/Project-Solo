"use client";
import { Label as HeroSelectLabel } from "@heroui/react";

import { Button as HeroActionButton } from "@heroui/react";
import {
  ListBox,
  Select,
  Alert,
  Avatar,
  Button,
  Card,
  Input,
  Label,
  Modal,
  Pagination,
  Separator,
  Spinner,
  TextField,
} from "@heroui/react";

import { CircleCheck, CircleX, Eye, GraduationCap, RefreshCw } from "lucide-react";

import React, { useState, useEffect, useRef } from "react";

import AdminService from "@/app/services/admin";
import type {
  UniversityVerificationPendingItem,
  UniversityVerificationPendingResponse,
  VerificationQueueType,
  VerificationReviewTarget,
  WorkplaceCompanyCatalogItem,
} from "@/app/services/admin";
import { getAdminErrorMessage } from "@/shared/lib/http/admin-fetch";
import { useToast } from "@/shared/ui/admin/toast";
import UserDetailModal, { UserDetail } from "./UserDetailModal";
import {
  type QueueSupportState,
  type VerificationQueueTab,
  canProcessVerificationRow,
  classifyVerificationActionError,
  evaluateQueueSupport,
  getConfirmSubject,
  getDocumentSummary,
  getRowBlockReason,
  getVerificationRowKey,
  getVerificationType,
  isPostReviewItem,
} from "./university-verification-review";

const EMPTY_QUEUE_SUPPORT: QueueSupportState = {
  queueUnsupported: false,
  hasMissingReviewTarget: false,
  warningMessage: null,
};

interface ConfirmDialog {
  open: boolean;
  user: UniversityVerificationPendingItem | null;
  action: "approve" | "reject" | null;
}

interface CertificateDialog {
  open: boolean;
  imageUrl: string;
}

export default function UniversityVerificationPendingPanel() {
  const toast = useToast();
  const latestRequestRef = useRef(0);
  const actionInFlightRef = useRef(false);
  const [activeQueue, setActiveQueue] =
    useState<VerificationQueueTab>("pending");
  const [loadedQueue, setLoadedQueue] = useState<
    VerificationQueueType | undefined
  >(undefined);
  const [queueSupport, setQueueSupport] =
    useState<QueueSupportState>(EMPTY_QUEUE_SUPPORT);
  const [queueCounts, setQueueCounts] = useState<{
    pending: number;
    postReview: number;
  } | null>(null);
  const [users, setUsers] = useState<UniversityVerificationPendingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staleNotice, setStaleNotice] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [nameFilter, setNameFilter] = useState("");
  const [universityFilter, setUniversityFilter] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialog>({
    open: false,
    user: null,
    action: null,
  });
  const [workplaceCompanies, setWorkplaceCompanies] = useState<
    WorkplaceCompanyCatalogItem[]
  >([]);
  const [loadingCompanies, setLoadingCompanies] = useState(false);
  const [companySearch, setCompanySearch] = useState("");
  const [selectedCompanyName, setSelectedCompanyName] = useState("");

  const [certificateDialog, setCertificateDialog] = useState<CertificateDialog>(
    {
      open: false,
      imageUrl: "",
    },
  );

  // 사용자 상세 정보 모달 상태
  const [userDetailModalOpen, setUserDetailModalOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [userDetail, setUserDetail] = useState<UserDetail | null>(null);
  const [loadingUserDetail, setLoadingUserDetail] = useState(false);
  const [userDetailError, setUserDetailError] = useState<string | null>(null);

  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // 사용자 목록 조회
  const fetchUsers = async (overrides?: {
    page?: number;
    queue?: VerificationQueueTab;
    name?: string;
    university?: string;
    preserveStaleNotice?: boolean;
  }) => {
    const requestId = ++latestRequestRef.current;
    const targetPage = overrides?.page ?? page;
    const targetQueue = overrides?.queue ?? activeQueue;
    const targetName = overrides?.name ?? nameFilter;
    const targetUniversity = overrides?.university ?? universityFilter;

    try {
      setLoading(true);
      setError(null);
      if (!overrides?.preserveStaleNotice) {
        setStaleNotice(null);
      }

      const response: UniversityVerificationPendingResponse =
        await AdminService.userAppearance.getUniversityVerificationPending({
          page: targetPage + 1, // API는 1부터 시작
          limit: rowsPerPage,
          name: targetName || undefined,
          university: targetUniversity || undefined,
          queue: targetQueue,
        });

      if (requestId !== latestRequestRef.current) return;

      const list = Array.isArray(response?.users) ? response.users : [];
      const total =
        response?.total ?? response?.pagination?.total ?? list.length;
      const support = evaluateQueueSupport(response, targetQueue);

      setUsers(list);
      setTotalItems(total);
      setLoadedQueue(response?.queue);
      setQueueSupport(support);

      if (response?.counts) {
        setQueueCounts(response.counts);
      } else if (!support.queueUnsupported) {
        setQueueCounts((prev) => ({
          pending:
            targetQueue === "pending" ? total : (prev?.pending ?? 0),
          postReview:
            targetQueue === "post_review" ? total : (prev?.postReview ?? 0),
        }));
      }

      if (list.length === 0 && total > 0 && targetPage > 0) {
        const totalPages =
          response?.totalPages ?? Math.max(1, Math.ceil(total / rowsPerPage));
        const fallbackPage = Math.max(0, totalPages - 1);
        if (fallbackPage !== targetPage) {
          setPage(fallbackPage);
        }
      }
    } catch (err: unknown) {
      if (requestId !== latestRequestRef.current) return;
      console.error("대학교 인증 신청 사용자 조회 중 오류:", err);
      setError(
        getAdminErrorMessage(
          err,
          "대학교 인증 신청 사용자 목록을 불러오는 중 오류가 발생했습니다.",
        ),
      );
    } finally {
      if (requestId === latestRequestRef.current) {
        setLoading(false);
      }
    }
  };

  // 컴포넌트 마운트 및 탭·페이지 변경 시 데이터 조회
  useEffect(() => {
    fetchUsers();
  }, [page, rowsPerPage, activeQueue]);

  // 대기열 탭 전환 핸들러
  const handleSelectQueue = (nextQueue: VerificationQueueTab) => {
    if (nextQueue === activeQueue || actionLoading !== null) return;
    setStaleNotice(null);
    setActiveQueue(nextQueue);
    setPage(0);
  };

  // 페이지 변경 핸들러
  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  // 페이지당 행 수 변경 핸들러
  const handleChangeRowsPerPage = (
    event: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  // 검색 핸들러
  const handleSearch = () => {
    setPage(0);
    fetchUsers({ page: 0 });
  };

  // 검색 초기화 핸들러
  const handleResetSearch = () => {
    setNameFilter("");
    setUniversityFilter("");
    setPage(0);
    fetchUsers({ page: 0, name: "", university: "" });
  };

  // 확인 다이얼로그 열기
  const handleOpenConfirmDialog = (
    user: UniversityVerificationPendingItem,
    action: "approve" | "reject",
  ) => {
    if (!canProcessVerificationRow(user, queueSupport)) {
      const blockMessage =
        queueSupport.warningMessage ??
        "심사 대상 정보(reviewTarget)가 없어 승인·거절을 처리할 수 없습니다.";
      toast.warning(blockMessage);
      return;
    }
    setCompanySearch("");
    setSelectedCompanyName("");
    setConfirmDialog({
      open: true,
      user,
      action,
    });
    if (
      action === "approve" &&
      getVerificationType(user) === "workplace" &&
      workplaceCompanies.length === 0 &&
      !loadingCompanies
    ) {
      setLoadingCompanies(true);
      AdminService.userAppearance
        .getWorkplaceCompanies()
        .then((list) => setWorkplaceCompanies(list))
        .catch((err) => {
          console.error("직장 공식 회사명 목록 조회 오류:", err);
        })
        .finally(() => setLoadingCompanies(false));
    }
  };

  // 확인 다이얼로그 닫기
  const handleCloseConfirmDialog = () => {
    setCompanySearch("");
    setSelectedCompanyName("");
    setConfirmDialog({
      open: false,
      user: null,
      action: null,
    });
  };

  // 인증서 이미지 다이얼로그 열기
  const handleOpenCertificateDialog = (imageUrl: string) => {
    setCertificateDialog({
      open: true,
      imageUrl,
    });
  };

  // 인증서 이미지 다이얼로그 닫기
  const handleCloseCertificateDialog = () => {
    setCertificateDialog({
      open: false,
      imageUrl: "",
    });
  };

  // 사용자 상세 정보 모달 열기
  const handleOpenUserDetailModal = async (userId: string) => {
    try {
      setSelectedUserId(userId);
      setUserDetailModalOpen(true);
      setLoadingUserDetail(true);
      setUserDetailError(null);
      setUserDetail(null);

      console.log("유저 상세 정보 조회 요청:", userId);
      const data = await AdminService.userAppearance.getUserDetails(userId);
      console.log("유저 상세 정보 응답:", data);

      setUserDetail(data);
    } catch (error: any) {
      console.error("유저 상세 정보 조회 중 오류:", error);
      setUserDetailError(
        error.message || "유저 상세 정보를 불러오는 중 오류가 발생했습니다.",
      );
    } finally {
      setLoadingUserDetail(false);
    }
  };

  // 사용자 상세 정보 모달 닫기
  const handleCloseUserDetailModal = () => {
    setUserDetailModalOpen(false);
  };

  // 승인/거절 처리
  const handleConfirmAction = async () => {
    if (!confirmDialog.user || !confirmDialog.action) return;
    if (actionInFlightRef.current) return;

    const targetUser = confirmDialog.user;
    const targetAction = confirmDialog.action;
    const targetPostReview = isPostReviewItem(
      targetUser,
      activeQueue,
      loadedQueue,
    );

    if (!canProcessVerificationRow(targetUser, queueSupport)) {
      const blockMessage =
        queueSupport.warningMessage ??
        "심사 대상 정보(reviewTarget)가 없어 승인·거절을 처리할 수 없습니다.";
      toast.warning(blockMessage);
      handleCloseConfirmDialog();
      return;
    }

    const reviewTarget = targetUser.reviewTarget as VerificationReviewTarget;
    const handledKey = getVerificationRowKey(targetUser);
    const verificationType = getVerificationType(targetUser);

    actionInFlightRef.current = true;
    setActionLoading(handledKey);
    setError(null);
    setStaleNotice(null);

    try {
      if (targetAction === "approve") {
        const companyName =
          verificationType === "workplace"
            ? selectedCompanyName.trim() || undefined
            : undefined;
        await AdminService.userAppearance.approveUniversityVerification(
          targetUser.id,
          verificationType,
          {
            reviewTarget,
            ...(companyName ? { companyName } : {}),
          },
        );
      } else {
        await AdminService.userAppearance.rejectUniversityVerification(
          targetUser.id,
          verificationType,
          { reviewTarget },
        );
      }

      const successMessage = targetPostReview
        ? targetAction === "approve"
          ? "사후 확인 완료 처리했습니다."
          : "자동승인 취소 처리했습니다."
        : targetAction === "approve"
          ? "서류 인증을 승인했습니다."
          : "서류 인증을 거절했습니다.";
      toast.success(successMessage);

      // 목록에서 처리한 행(reviewTarget 포함)을 즉시 제거한 뒤 최신 목록으로 동기화
      setUsers((prev) =>
        prev.filter((user, idx) => getVerificationRowKey(user, idx) !== handledKey),
      );
      setTotalItems((prev) => Math.max(0, prev - 1));
      setQueueCounts((prev) =>
        prev
          ? {
              ...prev,
              pending:
                activeQueue === "pending"
                  ? Math.max(0, prev.pending - 1)
                  : prev.pending,
              postReview:
                activeQueue === "post_review"
                  ? Math.max(0, prev.postReview - 1)
                  : prev.postReview,
            }
          : prev,
      );

      handleCloseConfirmDialog();
      const nextPage = users.length <= 1 && page > 0 ? page - 1 : page;
      if (nextPage !== page) {
        setPage(nextPage);
      } else {
        await fetchUsers({ page: nextPage });
      }
    } catch (err: unknown) {
      const classified = classifyVerificationActionError(
        err,
        "대학교 인증 처리 중 오류가 발생했습니다.",
      );
      if (classified.isStale) {
        handleCloseConfirmDialog();
        setStaleNotice(classified.message);
        toast.warning(classified.message);
        await fetchUsers({ preserveStaleNotice: true });
      } else {
        console.error("대학교 인증 처리 중 오류:", err);
        setError(classified.message);
        toast.error(classified.message);
      }
    } finally {
      actionInFlightRef.current = false;
      setActionLoading(null);
    }
  };

  // 날짜 포맷팅
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isPostReviewTab = activeQueue === "post_review";
  const isDialogPostReview = confirmDialog.user
    ? isPostReviewItem(confirmDialog.user, activeQueue, loadedQueue)
    : isPostReviewTab;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={"text-lg font-semibold text-neutral-900"}>
          학생증 인증 신청 관리
        </div>
        <Button
          onClick={() => fetchUsers()}
          variant={"secondary"}
          isDisabled={loading || actionLoading !== null}
          size={"sm"}
          className="rounded-xl"
        >
          <RefreshCw size={15} />
          새로고침
        </Button>
      </div>
      {/* 대기열 서브탭: 미심사 대기 vs OCR 자동승인 사후확인 */}
      <div
        role="tablist"
        aria-label="학생증 인증 대기열 구분"
        className="mt-3 mb-2 flex flex-wrap gap-2 border-b border-neutral-200 pb-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeQueue === "pending"}
          disabled={actionLoading !== null}
          onClick={() => handleSelectQueue("pending")}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
            activeQueue === "pending"
              ? "bg-neutral-900 text-white"
              : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
          }`}
        >
          <span>미심사 대기</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              activeQueue === "pending"
                ? "bg-white/20 text-white"
                : "bg-white text-neutral-700"
            }`}
          >
            {queueCounts?.pending ?? (activeQueue === "pending" ? totalItems : 0)}
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeQueue === "post_review"}
          disabled={actionLoading !== null}
          onClick={() => handleSelectQueue("post_review")}
          className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
            activeQueue === "post_review"
              ? "bg-emerald-700 text-white"
              : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
          }`}
        >
          <span>OCR 자동승인 · 사후확인</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
              activeQueue === "post_review"
                ? "bg-white/20 text-white"
                : "bg-white text-neutral-700"
            }`}
          >
            {queueCounts?.postReview ??
              (activeQueue === "post_review" ? totalItems : 0)}
          </span>
        </button>
      </div>
      <p className="mb-3 text-xs text-neutral-600">
        {isPostReviewTab
          ? "OCR이 이미 자동 승인해 인증이 열린 건입니다. 원본 서류를 확인한 뒤 확인 완료(원본 파기) 또는 승인 취소로 정리하세요."
          : "OCR 자동승인을 통과하지 못한 학생증과 대학원·졸업·직장 서류입니다."}
      </p>
      {queueSupport.warningMessage && (
        <Alert style={{ marginBottom: 12 }} status="warning" role="alert">
          <Alert.Content>{queueSupport.warningMessage}</Alert.Content>
        </Alert>
      )}
      {staleNotice && (
        <Alert style={{ marginBottom: 12 }} status="warning" role="alert">
          <Alert.Content>{staleNotice}</Alert.Content>
        </Alert>
      )}
      {error && (
        <Alert style={{ marginBottom: 12 }} status="danger" role="alert">
          <Alert.Content>{error}</Alert.Content>
        </Alert>
      )}
      {/* 검색 필터 */}
      <Card style={{ marginBottom: 12 }}>
        <Card.Content>
          <div className={"grid grid-cols-1 gap-4 md:grid-cols-2"}>
            <div className={"min-w-0"}>
              <TextField
                className="w-full"
                isDisabled={undefined}
                isInvalid={undefined}
              >
                <Label>{"이름 검색"}</Label>
                <Input
                  value={nameFilter}
                  onChange={(e) => setNameFilter(e.target.value)}
                  aria-label={"이름 검색"}
                />
              </TextField>
            </div>
            <div className={"min-w-0"}>
              <TextField
                className="w-full"
                isDisabled={undefined}
                isInvalid={undefined}
              >
                <Label>{"대학교 검색"}</Label>
                <Input
                  value={universityFilter}
                  onChange={(e) => setUniversityFilter(e.target.value)}
                  aria-label={"대학교 검색"}
                />
              </TextField>
            </div>
            <div className={"min-w-0"}>
              <div className={"flex flex-wrap items-center gap-2"}>
                <Button
                  onClick={handleSearch}
                  variant={"primary"}
                  isDisabled={undefined}
                  size={"md"}
                  className="rounded-xl"
                >
                  검색
                </Button>
                <Button
                  onClick={handleResetSearch}
                  variant={"secondary"}
                  isDisabled={undefined}
                  size={"md"}
                  className="rounded-xl"
                >
                  초기화
                </Button>
              </div>
            </div>
          </div>
        </Card.Content>
      </Card>
      {/* 모바일: 카드 레이아웃 */}
      {isMobile ? (
        <div className={"flex flex-wrap items-center gap-2"}>
          {loading ? (
            <div
              style={{ display: "flex", justifyContent: "center", padding: 12 }}
            >
              <Spinner aria-label="불러오는 중" size="sm" />
            </div>
          ) : users.length === 0 ? (
            <div style={{ padding: 12 }} className={"text-sm text-neutral-700"}>
              {isPostReviewTab
                ? "사후 확인 대기 중인 OCR 자동승인 건이 없습니다."
                : "미심사 대기 중인 인증 신청이 없습니다."}
            </div>
          ) : (
            users.map((user, index) => {
              const rowPostReview = isPostReviewItem(
                user,
                activeQueue,
                loadedQueue,
              );
              const rowActionable = canProcessVerificationRow(
                user,
                queueSupport,
              );
              const blockReason = getRowBlockReason(user, queueSupport);
              return (
                <Card key={getVerificationRowKey(user, index)}>
                  <Card.Content>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <HeroActionButton
                        variant="ghost"
                        className="h-auto min-w-0 p-0"
                        onClick={() => handleOpenUserDetailModal(user.id)}
                        aria-label="프로필 상세 보기"
                      >
                        <Avatar
                          style={{ width: 60, height: 60, cursor: "pointer" }}
                        >
                          <Avatar.Image
                            src={user.profileImageUrl}
                            alt={user.name}
                          />
                          <Avatar.Fallback>
                            {user.name?.charAt(0) || "?"}
                          </Avatar.Fallback>
                        </Avatar>
                      </HeroActionButton>
                      <div className={"text-lg font-semibold text-neutral-900"}>
                        {user.name}
                      </div>
                      {(user.birthday || user.age) && (
                        <div className={"text-sm text-neutral-700"}>
                          {user.birthday ? (
                            <>
                              생년월일:{" "}
                              {new Date(user.birthday).toLocaleDateString(
                                "ko-KR",
                              )}
                              {user.age && ` (${user.age}세)`}
                            </>
                          ) : user.age ? (
                            `나이: ${user.age}세`
                          ) : (
                            ""
                          )}
                        </div>
                      )}
                      <div className={"text-sm text-neutral-700"}>
                        {user.phoneNumber}
                      </div>
                      <Separator
                        style={{ width: "100%", marginTop: 4, marginBottom: 4 }}
                      ></Separator>
                      <div className={"text-sm text-neutral-700"}>
                        <strong>{user.universityName}</strong>
                      </div>
                      <div className={"text-sm text-neutral-700"}>
                        {user.departmentName}
                        {user.grade}학년
                      </div>
                      <div className={"text-sm text-neutral-700"}>
                        학번: {user.studentNumber}
                      </div>
                      <div className={"text-sm text-neutral-700"}>
                        서류: {getDocumentSummary(user)}
                        {rowPostReview && (
                          <span className="ml-1.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            OCR 자동승인
                          </span>
                        )}
                        {blockReason && (
                          <span className="ml-1.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            {blockReason}
                          </span>
                        )}
                      </div>
                      <div className={"text-sm text-neutral-700"}>
                        {rowPostReview ? "자동승인일" : "신청일"}:{" "}
                        {formatDate(
                          rowPostReview && user.verifiedAt
                            ? user.verifiedAt
                            : user.createdAt,
                        )}
                      </div>
                      <Separator
                        style={{ width: "100%", marginTop: 4, marginBottom: 4 }}
                      ></Separator>
                      <div
                        style={{ width: "100%" }}
                        className={"flex flex-wrap items-center gap-2"}
                      >
                        <Button
                          onClick={() =>
                            handleOpenCertificateDialog(
                              user.certificateImageUrl,
                            )
                          }
                          variant={"secondary"}
                          isDisabled={undefined}
                          size={"sm"}
                          className="rounded-xl"
                        >
                          {<Eye />}학생증 보기
                        </Button>
                      </div>
                      <div
                        style={{ width: "100%" }}
                        className={"flex flex-wrap items-center gap-2"}
                      >
                        <Button
                          onClick={() =>
                            handleOpenConfirmDialog(user, "approve")
                          }
                          variant={"primary"}
                          isDisabled={!rowActionable || actionLoading !== null}
                          size={"md"}
                          className="rounded-xl"
                        >
                          {<CircleCheck />}
                          {rowPostReview ? "확인 완료" : "승인"}
                        </Button>
                        <Button
                          onClick={() =>
                            handleOpenConfirmDialog(user, "reject")
                          }
                          variant={"danger"}
                          isDisabled={!rowActionable || actionLoading !== null}
                          size={"md"}
                          className="rounded-xl"
                        >
                          {<CircleX />}
                          {rowPostReview ? "승인 취소" : "거절"}
                        </Button>
                      </div>
                    </div>
                  </Card.Content>
                </Card>
              );
            })
          )}
        </div>
      ) : (
        /* 데스크톱: 테이블 레이아웃 */
        <div className={"overflow-x-auto"}>
          <table
            className={
              "w-full text-sm text-left [&_td]:p-3 [&_thead]:bg-neutral-50 [&_tr]:border-b"
            }
          >
            <thead>
              <tr>
                <th>프로필</th>
                <th>이름</th>
                <th>생년월일(나이)</th>
                <th>전화번호</th>
                <th>대학교</th>
                <th>학과</th>
                <th>학년</th>
                <th>학번</th>
                <th>서류</th>
                <th>{isPostReviewTab ? "자동승인일" : "신청일"}</th>
                <th>보기</th>
                <th>작업</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={12}
                    style={{ paddingTop: 12, paddingBottom: 12 }}
                  >
                    <Spinner aria-label="불러오는 중" size="sm" />
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    style={{ paddingTop: 12, paddingBottom: 12 }}
                  >
                    <div className={"text-sm text-neutral-700"}>
                      {isPostReviewTab
                        ? "사후 확인 대기 중인 OCR 자동승인 건이 없습니다."
                        : "미심사 대기 중인 인증 신청이 없습니다."}
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((user, index) => {
                  const rowPostReview = isPostReviewItem(
                    user,
                    activeQueue,
                    loadedQueue,
                  );
                  const rowActionable = canProcessVerificationRow(
                    user,
                    queueSupport,
                  );
                  const blockReason = getRowBlockReason(user, queueSupport);
                  return (
                    <tr key={getVerificationRowKey(user, index)}>
                      <td>
                        <HeroActionButton
                          variant="ghost"
                          className="h-auto min-w-0 p-0"
                          onClick={() => handleOpenUserDetailModal(user.id)}
                          aria-label="프로필 상세 보기"
                        >
                          <Avatar
                            style={{ width: 40, height: 40, cursor: "pointer" }}
                          >
                            <Avatar.Image
                              src={user.profileImageUrl}
                              alt={user.name}
                            />
                            <Avatar.Fallback>
                              {user.name?.charAt(0) || "?"}
                            </Avatar.Fallback>
                          </Avatar>
                        </HeroActionButton>
                      </td>
                      <td>{user.name}</td>
                      <td>
                        {user.birthday ? (
                          <>
                            {new Date(user.birthday).toLocaleDateString(
                              "ko-KR",
                            )}
                            {user.age && ` (${user.age}세)`}
                          </>
                        ) : user.age ? (
                          `${user.age}세`
                        ) : (
                          "-"
                        )}
                      </td>
                      <td>{user.phoneNumber}</td>
                      <td>{user.universityName}</td>
                      <td>{user.departmentName}</td>
                      <td>{user.grade}학년</td>
                      <td>{user.studentNumber}</td>
                      <td>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>{getDocumentSummary(user)}</span>
                          {rowPostReview && (
                            <span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                              OCR 자동승인
                            </span>
                          )}
                          {blockReason && (
                            <span className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              {blockReason}
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        {formatDate(
                          rowPostReview && user.verifiedAt
                            ? user.verifiedAt
                            : user.createdAt,
                        )}
                      </td>
                      <td>
                        <Button
                          onClick={() =>
                            handleOpenCertificateDialog(
                              user.certificateImageUrl,
                            )
                          }
                          variant={"ghost"}
                          isDisabled={undefined}
                          isIconOnly={true}
                          size={"sm"}
                          className="rounded-lg"
                        >
                          <Eye />
                        </Button>
                      </td>
                      <td>
                        <div className={"flex flex-wrap items-center gap-2"}>
                          <Button
                            onClick={() =>
                              handleOpenConfirmDialog(user, "approve")
                            }
                            variant={"primary"}
                            isDisabled={!rowActionable || actionLoading !== null}
                            size={"sm"}
                            className="rounded-xl"
                          >
                            {<CircleCheck />}
                            {rowPostReview ? "확인 완료" : "승인"}
                          </Button>
                          <Button
                            onClick={() =>
                              handleOpenConfirmDialog(user, "reject")
                            }
                            variant={"danger"}
                            isDisabled={!rowActionable || actionLoading !== null}
                            size={"sm"}
                            className="rounded-xl"
                          >
                            {<CircleX />}
                            {rowPostReview ? "승인 취소" : "거절"}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          <Pagination aria-label="페이지 이동">
            <Pagination.Summary>
              {page + 1} / {Math.max(1, Math.ceil(totalItems / rowsPerPage))}
            </Pagination.Summary>
            <Pagination.Content>
              <Pagination.Item>
                <Pagination.Previous
                  isDisabled={page <= 0}
                  onPress={() => handleChangePage(null, page - 1)}
                >
                  이전
                </Pagination.Previous>
              </Pagination.Item>
              <Pagination.Item>
                <Pagination.Next
                  isDisabled={page + 1 >= Math.ceil(totalItems / rowsPerPage)}
                  onPress={() => handleChangePage(null, page + 1)}
                >
                  다음
                </Pagination.Next>
              </Pagination.Item>
            </Pagination.Content>
            <div className="flex items-center gap-2">
              <Select
                aria-label="행 수"
                selectedKey={String(rowsPerPage ?? "")}
                isDisabled={undefined}
                onSelectionChange={(key) =>
                  handleChangeRowsPerPage({
                    target: { value: String(key ?? "") },
                  } as React.ChangeEvent<HTMLSelectElement>)
                }
              >
                <HeroSelectLabel>행 수 </HeroSelectLabel>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {[10, 25, 50].map((size) => (
                      <ListBox.Item
                        key={size}
                        id={String(size)}
                        textValue={String(size)}
                      >
                        {size}
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            </div>
          </Pagination>
        </div>
      )}
      {/* 확인 다이얼로그 */}
      <Modal.Backdrop
        isOpen={confirmDialog.open}
        onOpenChange={(isOpen) => {
          if (!isOpen && actionLoading === null) handleCloseConfirmDialog();
        }}
        isDismissable={actionLoading === null}
        isKeyboardDismissDisabled={actionLoading !== null}
      >
        <Modal.Container size="md" scroll="inside">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>
                {isDialogPostReview
                  ? confirmDialog.action === "approve"
                    ? `${getConfirmSubject(confirmDialog.user)} 사후 확인 완료`
                    : `${getConfirmSubject(confirmDialog.user)} 자동승인 취소`
                  : `${getConfirmSubject(confirmDialog.user)} 인증 ${
                      confirmDialog.action === "approve" ? "승인" : "거절"
                    }`}
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div className={"text-sm text-neutral-700"}>
                {isDialogPostReview ? (
                  confirmDialog.action === "approve" ? (
                    <>
                      {confirmDialog.user?.name}님의{" "}
                      {getConfirmSubject(confirmDialog.user)} 자동승인을 사후
                      확인 완료 처리하시겠습니까? 인증 상태는 유지되며 저장된
                      원본 이미지만 즉시 파기됩니다.
                    </>
                  ) : (
                    <>
                      {confirmDialog.user?.name}님의{" "}
                      {getConfirmSubject(confirmDialog.user)} 자동승인을
                      취소하시겠습니까? 인증 상태가 해제되고 재제출 안내 알림이
                      발송됩니다.
                    </>
                  )
                ) : (
                  <>
                    {confirmDialog.user?.name}님의{" "}
                    {getConfirmSubject(confirmDialog.user)} 인증을{" "}
                    {confirmDialog.action === "approve" ? "승인" : "거절"}
                    하시겠습니까?
                  </>
                )}
              </div>
              {confirmDialog.user && (
                <div style={{ marginTop: 8 }}>
                  <div className={"text-sm text-neutral-700"}>
                    서류: {getDocumentSummary(confirmDialog.user)}
                  </div>
                  <div className={"text-sm text-neutral-700"}>
                    대학교: {confirmDialog.user.universityName}
                  </div>
                  <div className={"text-sm text-neutral-700"}>
                    학과: {confirmDialog.user.departmentName}
                  </div>
                  <div className={"text-sm text-neutral-700"}>
                    학년: {confirmDialog.user.grade}학년
                  </div>
                  <div className={"text-sm text-neutral-700"}>
                    학번: {confirmDialog.user.studentNumber}
                  </div>
                </div>
              )}
              {confirmDialog.action === "approve" &&
                confirmDialog.user &&
                getVerificationType(confirmDialog.user) === "workplace" && (
                  <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-neutral-900">
                        공식 회사명 확정 (선택)
                      </span>
                      {selectedCompanyName ? (
                        <button
                          type="button"
                          onClick={() => setSelectedCompanyName("")}
                          className="text-xs font-medium text-neutral-500 underline hover:text-neutral-800"
                        >
                          선택 해제 (배지만 표시)
                        </button>
                      ) : (
                        <span className="text-xs text-neutral-500">
                          비워두면 직장 인증 배지만 표시
                        </span>
                      )}
                    </div>
                    {selectedCompanyName && (
                      <div className="mb-2 rounded-lg bg-purple-50 px-2.5 py-1.5 text-xs font-semibold text-purple-800">
                        확정 예정: {selectedCompanyName} (기본 비공개 저장)
                      </div>
                    )}
                    <Input
                      value={companySearch}
                      onChange={(e) => setCompanySearch(e.target.value)}
                      placeholder="회사명 또는 업종 검색 (예: 삼성전자, 카카오, 금융)"
                      aria-label="공식 회사명 검색"
                      className="mb-2 w-full bg-white text-sm"
                    />
                    {loadingCompanies ? (
                      <div className="flex items-center gap-2 py-2 text-xs text-neutral-500">
                        <Spinner size="sm" aria-label="목록 불러오는 중" />
                        지원 기업 목록 불러오는 중...
                      </div>
                    ) : (
                      <div className="max-h-40 overflow-y-auto rounded-lg border border-neutral-200 bg-white divide-y divide-neutral-100">
                        {workplaceCompanies
                          .filter((item) => {
                            const q = companySearch.trim().toLowerCase();
                            if (!q) return true;
                            return (
                              item.name.toLowerCase().includes(q) ||
                              item.category.toLowerCase().includes(q)
                            );
                          })
                          .slice(0, 40)
                          .map((item) => {
                            const active = selectedCompanyName === item.name;
                            return (
                              <button
                                key={item.name}
                                type="button"
                                onClick={() =>
                                  setSelectedCompanyName(
                                    active ? "" : item.name,
                                  )
                                }
                                className={`flex w-full items-center justify-between px-3 py-2 text-left text-xs transition ${
                                  active
                                    ? "bg-purple-50 font-semibold text-purple-900"
                                    : "text-neutral-800 hover:bg-neutral-50"
                                }`}
                              >
                                <span>{item.name}</span>
                                <span className="text-[11px] text-neutral-400">
                                  {item.category}
                                </span>
                              </button>
                            );
                          })}
                      </div>
                    )}
                    <p className="mt-2 text-[11px] leading-4 text-neutral-500">
                      지원 카탈로그에 있는 공식 회사명만 선택할 수 있으며, 회원이
                      직접 공개를 켠 경우에만 프로필에 표시됩니다.
                    </p>
                  </div>
                )}
            </Modal.Body>
            <Modal.Footer>
              <Button
                onClick={handleCloseConfirmDialog}
                variant={"ghost"}
                isDisabled={actionLoading !== null}
                size={"md"}
                className="rounded-xl"
              >
                취소
              </Button>
              <Button
                onClick={handleConfirmAction}
                variant={
                  confirmDialog.action === "reject" ? "danger" : "primary"
                }
                isDisabled={
                  actionLoading !== null ||
                  !canProcessVerificationRow(confirmDialog.user, queueSupport)
                }
                size={"md"}
                className="rounded-xl"
              >
                {actionLoading !== null ? (
                  <Spinner aria-label="불러오는 중" size="sm" />
                ) : isDialogPostReview ? (
                  confirmDialog.action === "approve" ? (
                    "확인 완료"
                  ) : (
                    "승인 취소"
                  )
                ) : confirmDialog.action === "approve" ? (
                  "승인"
                ) : (
                  "거절"
                )}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
      {/* 인증서 이미지 다이얼로그 */}
      <Modal.Backdrop
        isOpen={certificateDialog.open}
        onOpenChange={(isOpen) => {
          if (!isOpen) handleCloseCertificateDialog();
        }}
      >
        <Modal.Container size="md" scroll="inside">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>
                <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                  <GraduationCap />
                  학생증
                </div>
              </Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <div style={{ textAlign: "center" }}>
                <img
                  src={certificateDialog.imageUrl}
                  alt="학생증"
                  style={{
                    maxWidth: "100%",
                    maxHeight: "70vh",
                    objectFit: "contain",
                  }}
                />
              </div>
            </Modal.Body>
            <Modal.Footer>
              <Button
                onClick={handleCloseCertificateDialog}
                variant={"ghost"}
                isDisabled={undefined}
                size={"md"}
                className="rounded-xl"
              >
                닫기
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
      {/* 사용자 상세 정보 모달 */}
      {!!userDetail && (
        <UserDetailModal
          open={userDetailModalOpen}
          onClose={handleCloseUserDetailModal}
          userId={selectedUserId}
          userDetail={userDetail}
          loading={loadingUserDetail}
          error={userDetailError}
          onRefresh={() => {
            fetchUsers();
          }}
        />
      )}
    </div>
  );
}
