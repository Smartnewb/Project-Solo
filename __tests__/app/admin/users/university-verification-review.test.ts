import { AdminApiError } from "@/shared/lib/http/admin-fetch";
import {
  canProcessVerificationRow,
  classifyVerificationActionError,
  evaluateQueueSupport,
  getVerificationRowKey,
  isPostReviewItem,
  isValidReviewTarget,
} from "@/components/admin/appearance/university-verification-review";

describe("university-verification-review helpers", () => {
  it("validates reviewTarget contract strictly", () => {
    expect(
      isValidReviewTarget({ kind: "submission", id: "sub-1", version: "v1" }),
    ).toBe(true);
    expect(
      isValidReviewTarget({ kind: "legacy", id: "leg-1", version: "2026-12-01" }),
    ).toBe(true);

    expect(isValidReviewTarget(null)).toBe(false);
    expect(isValidReviewTarget(undefined)).toBe(false);
    expect(
      isValidReviewTarget({ kind: "unknown", id: "1", version: "v1" }),
    ).toBe(false);
    expect(
      isValidReviewTarget({ kind: "submission", id: "   ", version: "v1" }),
    ).toBe(false);
    expect(
      isValidReviewTarget({ kind: "legacy", id: "leg-1", version: "" }),
    ).toBe(false);
  });

  it("blocks unsupported queue and missing reviewTarget responses", () => {
    const missingTarget = evaluateQueueSupport(
      {
        users: [
          {
            id: "u1",
            name: "A",
            email: "a@test.com",
            phoneNumber: "010",
            universityName: "U",
            departmentName: "D",
            grade: "1",
            studentNumber: "1",
            certificateImageUrl: "https://cdn/1.jpg",
            createdAt: "2026-12-01T00:00:00.000Z",
          },
        ],
        total: 1,
      },
      "pending",
    );
    expect(missingTarget.hasMissingReviewTarget).toBe(true);
    expect(missingTarget.warningMessage).toContain("reviewTarget");
    expect(canProcessVerificationRow({ reviewTarget: undefined }, missingTarget)).toBe(
      false,
    );

    const legacyPostReview = evaluateQueueSupport(
      {
        users: [
          {
            id: "u2",
            name: "B",
            email: "b@test.com",
            phoneNumber: "010",
            universityName: "U",
            departmentName: "D",
            grade: "1",
            studentNumber: "1",
            certificateImageUrl: "https://cdn/2.jpg",
            createdAt: "2026-12-01T00:00:00.000Z",
            isPostReview: false,
            reviewTarget: { kind: "submission", id: "s2", version: "v1" },
          },
        ],
        total: 1,
      },
      "post_review",
    );
    expect(legacyPostReview.queueUnsupported).toBe(true);
    expect(
      canProcessVerificationRow(
        { reviewTarget: { kind: "submission", id: "s2", version: "v1" } },
        legacyPostReview,
      ),
    ).toBe(false);
  });

  it("does not mislabel non-post-review row on unsupported post_review response", () => {
    expect(isPostReviewItem({ isPostReview: false }, "post_review", "post_review")).toBe(
      false,
    );
    expect(isPostReviewItem({ isPostReview: undefined }, "post_review", undefined)).toBe(
      false,
    );
    expect(
      isPostReviewItem({ isPostReview: undefined }, "post_review", "post_review"),
    ).toBe(true);
    expect(isPostReviewItem({ isPostReview: true }, "pending", "pending")).toBe(
      true,
    );
  });

  it("generates distinct row keys across reviewTarget kind/id/version", () => {
    const base = {
      id: "u1",
      type: "university",
      createdAt: "2026-12-01T00:00:00.000Z",
    };
    const k1 = getVerificationRowKey({
      ...base,
      reviewTarget: { kind: "submission", id: "sub-1", version: "v1" },
    });
    const k2 = getVerificationRowKey({
      ...base,
      reviewTarget: { kind: "submission", id: "sub-1", version: "v2" },
    });
    const k3 = getVerificationRowKey({
      ...base,
      reviewTarget: { kind: "legacy", id: "sub-1", version: "v1" },
    });

    expect(new Set([k1, k2, k3]).size).toBe(3);
  });

  it("classifies 409/404/412 and stale error codes as stale race errors", () => {
    const conflict = classifyVerificationActionError(
      new AdminApiError("Request failed: 409", 409),
    );
    expect(conflict.isStale).toBe(true);
    expect(conflict.message).not.toContain("Request failed: 409");

    const notFound = classifyVerificationActionError(
      new AdminApiError("이미 처리됨", 404),
    );
    expect(notFound.isStale).toBe(true);
    expect(notFound.message).toContain("이미 처리됨");

    const byCode = classifyVerificationActionError(
      new AdminApiError("버전 불일치", 422, {
        error: { code: "REVIEW_TARGET_VERSION_MISMATCH", message: "버전 불일치" },
      }),
    );
    expect(byCode.isStale).toBe(true);

    const serverErr = classifyVerificationActionError(
      new AdminApiError("일시 장애", 500),
    );
    expect(serverErr.isStale).toBe(false);
    expect(serverErr.message).toBe("일시 장애");
  });
});
