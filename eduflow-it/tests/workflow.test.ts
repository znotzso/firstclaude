import { describe, expect, it } from "vitest";
import type { B2BApproval, Review } from "@/lib/types";
import {
  allB2BApproved,
  approvalKindsFor,
  canTransition,
  labRatio,
  progressOf,
  summarizeReviews,
  weightedScore,
  type TransitionContext,
} from "@/lib/workflow";
import { criteria, idea, user } from "./fixtures";

const review = (reviewerId: string, c1: number, c2: number, rec: Review["recommendation"] = "approve") => ({
  reviewerId,
  recommendation: rec,
  scores: { c1, c2, c3: 1 },
});

const ctx = (over: Partial<TransitionContext> = {}): TransitionContext => ({
  modules: [{ hours: 10, labHours: 7 }],
  attachmentCount: 1,
  reviews: [],
  assignments: [],
  criteria,
  approvals: [],
  ...over,
});

const approval = (kind: B2BApproval["kind"], decision: B2BApproval["decision"], at: string): B2BApproval => ({
  id: `${kind}-${at}`,
  ideaId: "i-1",
  kind,
  decision,
  note: "",
  decidedBy: null,
  decidedByName: "x",
  decidedAt: at,
});

describe("chấm điểm", () => {
  it("tính điểm có trọng số và bỏ qua tiêu chí đã tắt", () => {
    // (9*60 + 6*40) / 100 = 7.8; c3 is inactive.
    expect(weightedScore(review("a", 9, 6), criteria)).toBeCloseTo(7.8);
  });

  it("đạt khi đủ phiếu, điểm TB ≥ 7 và đồng thuận ≥ 2/3", () => {
    const s = summarizeReviews(
      "individual",
      [review("a", 8, 8), review("b", 7, 7), review("c", 9, 9, "revise")],
      [{ reviewerId: "a" }, { reviewerId: "b" }, { reviewerId: "c" }],
      criteria,
    );
    expect(s.complete).toBe(true);
    expect(s.approveCount).toBe(2);
    expect(s.passed).toBe(true);
  });

  it("chưa hoàn tất khi còn chuyên gia chưa chấm", () => {
    const s = summarizeReviews("individual", [review("a", 9, 9)], [{ reviewerId: "a" }, { reviewerId: "b" }], criteria);
    expect(s.complete).toBe(false);
    expect(s.passed).toBe(false);
  });

  it("B2B cần tối thiểu 3 chuyên gia", () => {
    const two = [review("a", 9, 9), review("b", 9, 9)];
    const s = summarizeReviews("enterprise", two, [{ reviewerId: "a" }, { reviewerId: "b" }], criteria);
    expect(s.required).toBe(3);
    expect(s.complete).toBe(false);
  });

  it("không đạt khi điểm TB dưới ngưỡng", () => {
    const s = summarizeReviews(
      "individual",
      [review("a", 6, 6), review("b", 7, 6)],
      [{ reviewerId: "a" }, { reviewerId: "b" }],
      criteria,
    );
    expect(s.complete).toBe(true);
    expect(s.passed).toBe(false);
  });
});

describe("mức hoàn thiện", () => {
  it("tính tỷ lệ lab", () => {
    expect(labRatio([{ hours: 10, labHours: 6 }, { hours: 10, labHours: 8 }])).toBeCloseTo(0.7);
    expect(labRatio([])).toBe(0);
  });

  it("đạt 100% khi đủ mọi mục", () => {
    expect(progressOf({ idea: idea(), modules: [{ hours: 10, labHours: 7 }], attachmentCount: 1 })).toBe(100);
  });
});

describe("chuyển trạng thái", () => {
  const proposer = user("proposer");
  const manager = user("manager");

  it("người đề xuất gửi được nháp của mình", () => {
    expect(canTransition(proposer, idea(), "submitted", ctx()).ok).toBe(true);
  });

  it("chỉ quản lý được sơ duyệt", () => {
    const i = idea({ status: "submitted" });
    expect(canTransition(proposer, i, "building", ctx())).toMatchObject({ ok: false, kind: "permission" });
    expect(canTransition(manager, i, "building", ctx()).ok).toBe(true);
  });

  it("chặn gửi thẩm định khi lab < 60%", () => {
    const r = canTransition(proposer, idea({ status: "building" }), "review", ctx({ modules: [{ hours: 10, labHours: 3 }] }));
    expect(r).toMatchObject({ ok: false, kind: "condition" });
  });

  it("B2B phải có đối tác và tệp đính kèm trước khi thẩm định", () => {
    const b2b = idea({ status: "building", segment: "enterprise" });
    expect(canTransition(proposer, b2b, "review", ctx()).ok).toBe(false);
    expect(canTransition(proposer, { ...b2b, partnerId: "p-1" }, "review", ctx()).ok).toBe(true);
  });

  it("ý tưởng B2B không được duyệt thẳng mà phải qua Chờ duyệt B2B", () => {
    const i = idea({ status: "review", segment: "enterprise" });
    expect(canTransition(manager, i, "approved", ctx())).toMatchObject({ ok: false, kind: "permission" });
  });

  it("duyệt B2C khi hội đồng đạt ngưỡng", () => {
    const i = idea({ status: "review" });
    const passing = ctx({
      reviews: [review("a", 8, 8), review("b", 8, 7)],
      assignments: [{ reviewerId: "a" }, { reviewerId: "b" }],
    });
    expect(canTransition(manager, i, "approved", passing).ok).toBe(true);
    expect(canTransition(manager, i, "approved", ctx()).ok).toBe(false);
  });

  it("B2B cần đủ 3 xác nhận, lấy quyết định mới nhất của mỗi loại", () => {
    const old = [
      approval("expert", "approved", "2026-11-01"),
      approval("business", "approved", "2026-11-01"),
      approval("partner", "changes", "2026-11-01"),
    ];
    expect(allB2BApproved(old)).toBe(false);
    const all = [...old, approval("partner", "approved", "2026-11-05")];
    expect(allB2BApproved(all)).toBe(true);
    const i = idea({ status: "b2b_pending", segment: "enterprise", partnerId: "p-1" });
    expect(canTransition(user("sales"), i, "approved", ctx({ approvals: all })).ok).toBe(true);
    expect(canTransition(proposer, i, "approved", ctx({ approvals: all })).ok).toBe(false);
  });

  it("không cho các bước nhảy không có trong luồng", () => {
    expect(canTransition(manager, idea(), "approved", ctx())).toMatchObject({ ok: false, kind: "permission" });
  });

  it("quyền ghi nhận xác nhận B2B theo vai trò", () => {
    expect(approvalKindsFor(manager)).toEqual(["expert", "business", "partner"]);
    expect(approvalKindsFor(user("sales"))).toEqual(["business", "partner"]);
    expect(approvalKindsFor(user("reviewer"))).toEqual([]);
  });
});
