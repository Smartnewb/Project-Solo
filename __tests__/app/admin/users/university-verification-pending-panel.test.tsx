import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom";
import UniversityVerificationPendingPanel from "@/components/admin/appearance/UniversityVerificationPendingPanel";
import AdminService from "@/app/services/admin";
import type { UniversityVerificationPendingItem } from "@/app/services/admin";
import { AdminApiError } from "@/shared/lib/http/admin-fetch";

const mockToast = {
  success: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  warning: jest.fn(),
};

jest.mock("@/app/services/admin", () => ({
  __esModule: true,
  default: {
    userAppearance: {
      getUniversityVerificationPending: jest.fn(),
      approveUniversityVerification: jest.fn(),
      rejectUniversityVerification: jest.fn(),
      getWorkplaceCompanies: jest.fn(),
      getUserDetails: jest.fn(),
    },
  },
}));

jest.mock("@/shared/ui/admin/toast", () => ({
  useToast: () => mockToast,
}));

jest.mock("@/components/admin/appearance/UserDetailModal", () => () => null);

const mockedGetPending = AdminService.userAppearance
  .getUniversityVerificationPending as jest.Mock;
const mockedApprove = AdminService.userAppearance
  .approveUniversityVerification as jest.Mock;
const mockedReject = AdminService.userAppearance
  .rejectUniversityVerification as jest.Mock;
const mockedGetWorkplaceCompanies = AdminService.userAppearance
  .getWorkplaceCompanies as jest.Mock;

function makeItem(
  overrides: Partial<UniversityVerificationPendingItem> = {},
): UniversityVerificationPendingItem {
  return {
    id: "user-pending",
    name: "미심사학생",
    email: "a@test.com",
    phoneNumber: "010-0000-0001",
    universityName: "서울대학교",
    departmentName: "컴퓨터공학부",
    grade: "3",
    studentNumber: "20240001",
    certificateImageUrl: "https://cdn/1.jpg",
    createdAt: "2026-11-26T04:00:00.000Z",
    verifiedAt: null,
    isPostReview: false,
    type: "university",
    reviewTarget: {
      kind: "submission",
      id: "sub-1",
      version: "v1",
    },
    ...overrides,
  };
}

jest.setTimeout(15000);

describe("UniversityVerificationPendingPanel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedGetPending.mockReset();
    mockedApprove.mockReset();
    mockedReject.mockReset();
    mockedGetWorkplaceCompanies.mockReset();
    mockedGetWorkplaceCompanies.mockResolvedValue([]);
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: jest.fn().mockImplementation(() => ({
        matches: false,
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
      })),
    });
  });

  it("loads pending queue by default and switches to OCR post_review tab with distinct labels", async () => {
    mockedGetPending
      .mockResolvedValueOnce({
        users: [makeItem()],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 2 },
      })
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "user-post",
            name: "자동승인학생",
            email: "b@test.com",
            phoneNumber: "010-0000-0002",
            universityName: "연세대학교",
            departmentName: "경영학과",
            grade: "2",
            studentNumber: "20250002",
            certificateImageUrl: "https://cdn/2.jpg",
            createdAt: "2026-11-26T04:05:00.000Z",
            verifiedAt: "2026-11-26T04:05:01.000Z",
            isPostReview: true,
            type: "university",
            reviewTarget: {
              kind: "legacy",
              id: "legacy-post-1",
              version: "2026-11-26T04:05:01.000Z",
            },
          }),
        ],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "post_review",
        counts: { pending: 1, postReview: 2 },
      });

    render(<UniversityVerificationPendingPanel />);

    expect(await screen.findByText("미심사학생")).toBeInTheDocument();
    expect(mockedGetPending).toHaveBeenCalledWith(
      expect.objectContaining({ queue: "pending", page: 1 }),
    );
    expect(screen.getByRole("button", { name: "승인" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "거절" })).toBeEnabled();

    fireEvent.click(
      screen.getByRole("tab", { name: /OCR 자동승인 · 사후확인/ }),
    );

    expect(await screen.findByText("자동승인학생")).toBeInTheDocument();
    await waitFor(() => {
      expect(mockedGetPending).toHaveBeenCalledWith(
        expect.objectContaining({ queue: "post_review", page: 1 }),
      );
    });
    expect(screen.getByRole("button", { name: "확인 완료" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "승인 취소" })).toBeEnabled();
  });

  it("passes reviewTarget verbatim on approve (submission) and reject (legacy) and refreshes queue", async () => {
    const submissionTarget = {
      kind: "submission" as const,
      id: "sub-univ-1",
      version: "2026-12-01T01:00:00.000Z",
    };
    const legacyTarget = {
      kind: "legacy" as const,
      id: "legacy-work-2",
      version: "v-legacy-2",
    };

    const univItem = makeItem({
      id: "u-1",
      name: "대학신청자",
      type: "university",
      reviewTarget: submissionTarget,
    });
    const workItem = makeItem({
      id: "u-2",
      name: "직장신청자",
      type: "workplace",
      documentType: "EMPLOYEE_ID",
      reviewTarget: legacyTarget,
    });

    mockedGetPending
      .mockResolvedValueOnce({
        users: [univItem, workItem],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 2, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [workItem],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "pending",
        counts: { pending: 0, postReview: 0 },
      });

    mockedApprove.mockResolvedValue({ success: true });
    mockedReject.mockResolvedValue({ success: true });

    render(<UniversityVerificationPendingPanel />);
    expect(await screen.findByText("대학신청자")).toBeInTheDocument();

    const firstRow = screen.getByText("대학신청자").closest("tr")!;
    fireEvent.click(within(firstRow).getByRole("button", { name: "승인" }));

    const approveDialog = await screen.findByRole("dialog");
    fireEvent.click(within(approveDialog).getByRole("button", { name: "승인" }));

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenCalledWith("u-1", "university", {
        reviewTarget: submissionTarget,
      });
    });
    expect(mockToast.success).toHaveBeenCalled();
    await waitFor(() => {
      expect(screen.queryByText("대학신청자")).not.toBeInTheDocument();
    });

    const secondRow = screen.getByText("직장신청자").closest("tr")!;
    fireEvent.click(within(secondRow).getByRole("button", { name: "거절" }));

    const rejectDialog = await screen.findByRole("dialog");
    fireEvent.click(within(rejectDialog).getByRole("button", { name: "거절" }));

    await waitFor(() => {
      expect(mockedReject).toHaveBeenCalledWith("u-2", "workplace", {
        reviewTarget: legacyTarget,
      });
    });
    expect(mockedGetPending).toHaveBeenCalledTimes(3);
  });

  it("passes reviewTarget verbatim for post_review confirm and revoke actions", async () => {
    const postTarget1 = {
      kind: "submission" as const,
      id: "sub-post-1",
      version: "ver-post-1",
    };
    const postTarget2 = {
      kind: "legacy" as const,
      id: "legacy-post-2",
      version: "ver-post-2",
    };

    const postItem1 = makeItem({
      id: "u-post-1",
      name: "사후확인1",
      isPostReview: true,
      verifiedAt: "2026-12-01T02:00:00.000Z",
      reviewTarget: postTarget1,
    });
    const postItem2 = makeItem({
      id: "u-post-2",
      name: "사후확인2",
      isPostReview: true,
      verifiedAt: "2026-12-01T02:05:00.000Z",
      reviewTarget: postTarget2,
    });

    mockedGetPending
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "pending",
        counts: { pending: 0, postReview: 2 },
      })
      .mockResolvedValueOnce({
        users: [postItem1, postItem2],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "post_review",
        counts: { pending: 0, postReview: 2 },
      })
      .mockResolvedValueOnce({
        users: [postItem2],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "post_review",
        counts: { pending: 0, postReview: 1 },
      })
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "post_review",
        counts: { pending: 0, postReview: 0 },
      });

    mockedApprove.mockResolvedValue({ success: true });
    mockedReject.mockResolvedValue({ success: true });

    render(<UniversityVerificationPendingPanel />);
    await screen.findByText("미심사 대기 중인 인증 신청이 없습니다.");

    fireEvent.click(
      screen.getByRole("tab", { name: /OCR 자동승인 · 사후확인/ }),
    );
    expect(await screen.findByText("사후확인1")).toBeInTheDocument();

    const row1 = screen.getByText("사후확인1").closest("tr")!;
    fireEvent.click(within(row1).getByRole("button", { name: "확인 완료" }));
    const confirmDialog1 = await screen.findByRole("dialog");
    expect(within(confirmDialog1).getByText("학생증 사후 확인 완료")).toBeInTheDocument();
    fireEvent.click(
      within(confirmDialog1).getByRole("button", { name: "확인 완료" }),
    );

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenCalledWith("u-post-1", "university", {
        reviewTarget: postTarget1,
      });
    });

    await waitFor(() => {
      expect(screen.queryByText("사후확인1")).not.toBeInTheDocument();
    });

    const row2 = screen.getByText("사후확인2").closest("tr")!;
    fireEvent.click(within(row2).getByRole("button", { name: "승인 취소" }));
    const confirmDialog2 = await screen.findByRole("dialog");
    expect(within(confirmDialog2).getByText("학생증 자동승인 취소")).toBeInTheDocument();
    fireEvent.click(
      within(confirmDialog2).getByRole("button", { name: "승인 취소" }),
    );

    await waitFor(() => {
      expect(mockedReject).toHaveBeenCalledWith("u-post-2", "university", {
        reviewTarget: postTarget2,
      });
    });
  });

  it("safely blocks approve/reject when legacy server queue omits reviewTarget", async () => {
    mockedGetPending.mockResolvedValueOnce({
      users: [
        makeItem({
          id: "u-old",
          name: "구서버항목",
          reviewTarget: undefined,
        }),
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });

    render(<UniversityVerificationPendingPanel />);

    expect(await screen.findByText("구서버항목")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /reviewTarget.*차단했습니다/,
    );
    expect(screen.getByText("처리 차단 · 대상 정보 없음")).toBeInTheDocument();

    const approveBtn = screen.getByRole("button", { name: "승인" });
    const rejectBtn = screen.getByRole("button", { name: "거절" });
    expect(approveBtn).toBeDisabled();
    expect(rejectBtn).toBeDisabled();

    fireEvent.click(approveBtn);
    fireEvent.click(rejectBtn);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(mockedApprove).not.toHaveBeenCalled();
    expect(mockedReject).not.toHaveBeenCalled();
  });

  it("safely blocks processing when server does not support requested post_review queue", async () => {
    mockedGetPending
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "pending",
        counts: { pending: 0, postReview: 1 },
      })
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-mismatch",
            name: "미지원대기열항목",
            isPostReview: false,
            reviewTarget: { kind: "submission", id: "sub-m", version: "v1" },
          }),
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
      });

    render(<UniversityVerificationPendingPanel />);
    await screen.findByText("미심사 대기 중인 인증 신청이 없습니다.");

    fireEvent.click(
      screen.getByRole("tab", { name: /OCR 자동승인 · 사후확인/ }),
    );

    expect(await screen.findByText("미지원대기열항목")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      /심사 대기열 구분을 지원하지 않아.*차단했습니다/,
    );
    expect(screen.getByText("처리 차단 · 대기열 미지원")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "승인" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "거절" })).toBeDisabled();
    expect(mockedApprove).not.toHaveBeenCalled();
    expect(mockedReject).not.toHaveBeenCalled();
  });

  it("handles 409 replacement/duplicate race with stale notice and automatic refresh to latest version", async () => {
    const v1Target = {
      kind: "submission" as const,
      id: "sub-race",
      version: "v1",
    };
    const v2Target = {
      kind: "submission" as const,
      id: "sub-race",
      version: "v2",
    };

    mockedGetPending
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-race",
            name: "교체학생",
            certificateImageUrl: "https://cdn/v1.jpg",
            reviewTarget: v1Target,
          }),
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-race",
            name: "교체학생",
            certificateImageUrl: "https://cdn/v2.jpg",
            reviewTarget: v2Target,
          }),
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "pending",
        counts: { pending: 0, postReview: 0 },
      });

    mockedApprove
      .mockRejectedValueOnce(
        new AdminApiError("새 서류로 교체되었습니다.", 409, {
          error: {
            code: "REVIEW_TARGET_STALE",
            message: "새 서류로 교체되었습니다.",
          },
        }),
      )
      .mockResolvedValueOnce({ success: true });

    render(<UniversityVerificationPendingPanel />);
    expect(await screen.findByText("교체학생")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    const dialog1 = await screen.findByRole("dialog");
    fireEvent.click(within(dialog1).getByRole("button", { name: "승인" }));

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenNthCalledWith(1, "u-race", "university", {
        reviewTarget: v1Target,
      });
    });

    // stale 안내 표시, 모달 닫힘, 최신 목록 자동 갱신
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(mockToast.warning).toHaveBeenCalledWith(
      expect.stringContaining("최신 목록으로 갱신했습니다"),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /이미 다른 관리자가 처리했거나 새 서류로 교체되었습니다/,
    );
    expect(mockedGetPending).toHaveBeenCalledTimes(2);

    // 갱신된 v2 항목으로 다시 승인하면 v2 reviewTarget이 전달됨
    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    const dialog2 = await screen.findByRole("dialog");
    fireEvent.click(within(dialog2).getByRole("button", { name: "승인" }));

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenNthCalledWith(2, "u-race", "university", {
        reviewTarget: v2Target,
      });
    });
  });

  it("distinguishes duplicate submissions for the same user by reviewTarget", async () => {
    const firstTarget = {
      kind: "submission" as const,
      id: "sub-dup-1",
      version: "v1",
    };
    const secondTarget = {
      kind: "legacy" as const,
      id: "legacy-dup-2",
      version: "v1",
    };

    mockedGetPending
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-dup",
            name: "중복제출학생",
            studentNumber: "20240011",
            reviewTarget: firstTarget,
          }),
          makeItem({
            id: "u-dup",
            name: "중복제출학생",
            studentNumber: "20240022",
            reviewTarget: secondTarget,
          }),
        ],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 2, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-dup",
            name: "중복제출학생",
            studentNumber: "20240011",
            reviewTarget: firstTarget,
          }),
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 0 },
      });

    mockedApprove.mockResolvedValue({ success: true });

    render(<UniversityVerificationPendingPanel />);
    expect(await screen.findByText("20240022")).toBeInTheDocument();

    const secondRow = screen.getByText("20240022").closest("tr")!;
    fireEvent.click(within(secondRow).getByRole("button", { name: "승인" }));

    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "승인" }));

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenCalledWith("u-dup", "university", {
        reviewTarget: secondTarget,
      });
    });
  });

  it("allows selecting official company name for workplace approval, displays default-private notice, and sends reviewTarget + companyName together", async () => {
    const workplaceTarget = {
      kind: "submission" as const,
      id: "sub-work-16",
      version: "v4",
    };

    mockedGetWorkplaceCompanies.mockResolvedValue([
      { name: "삼성전자", category: "IT/전자" },
      { name: "카카오", category: "IT/플랫폼" },
    ]);

    mockedGetPending
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-work-16",
            name: "직장인신청자",
            type: "workplace",
            documentType: "EMPLOYEE_ID",
            reviewTarget: workplaceTarget,
          }),
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "pending",
        counts: { pending: 0, postReview: 0 },
      });

    mockedApprove.mockResolvedValue({ success: true });

    render(<UniversityVerificationPendingPanel />);
    expect(await screen.findByText("직장인신청자")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    const dialog = await screen.findByRole("dialog");

    expect(mockedGetWorkplaceCompanies).toHaveBeenCalledTimes(1);
    expect(await within(dialog).findByText("삼성전자")).toBeInTheDocument();
    expect(
      within(dialog).getByText(/회원이 직접 공개를 켠 경우에만 프로필에 표시됩니다/),
    ).toBeInTheDocument();

    fireEvent.change(within(dialog).getByLabelText("공식 회사명 검색"), {
      target: { value: "삼성" },
    });
    expect(within(dialog).queryByText("카카오")).not.toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: /삼성전자/ }));
    expect(
      within(dialog).getByText("확정 예정: 삼성전자 (기본 비공개 저장)"),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "승인" }));

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenCalledWith("u-work-16", "workplace", {
        reviewTarget: workplaceTarget,
        companyName: "삼성전자",
      });
    });
  });

  it("omits companyName when workplace official company is not selected while still sending reviewTarget", async () => {
    const workplaceTarget = {
      kind: "legacy" as const,
      id: "legacy-work-17",
      version: "v1",
    };

    mockedGetWorkplaceCompanies.mockResolvedValue([
      { name: "삼성전자", category: "IT/전자" },
    ]);

    mockedGetPending
      .mockResolvedValueOnce({
        users: [
          makeItem({
            id: "u-work-17",
            name: "배지전용직장인",
            type: "workplace",
            documentType: "EMPLOYMENT_CERTIFICATE",
            reviewTarget: workplaceTarget,
          }),
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        queue: "pending",
        counts: { pending: 1, postReview: 0 },
      })
      .mockResolvedValueOnce({
        users: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
        queue: "pending",
        counts: { pending: 0, postReview: 0 },
      });

    mockedApprove.mockResolvedValue({ success: true });

    render(<UniversityVerificationPendingPanel />);
    expect(await screen.findByText("배지전용직장인")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "승인" }));
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByText("삼성전자");

    // 선택했다가 해제하면 배지만 표시(companyName 미전달)
    fireEvent.click(within(dialog).getByRole("button", { name: /삼성전자/ }));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "선택 해제 (배지만 표시)" }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "승인" }));

    await waitFor(() => {
      expect(mockedApprove).toHaveBeenCalledWith("u-work-17", "workplace", {
        reviewTarget: workplaceTarget,
      });
    });
  });
});
