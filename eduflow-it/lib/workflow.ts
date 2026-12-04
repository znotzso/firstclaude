/**
 * Business rules for an idea's lifecycle. Pure functions only, so the same
 * rules run in Server Actions (enforcement), in the UI (what to offer) and in
 * unit tests.
 */
import type {
  ApprovalKind,
  B2BApproval,
  DeliveryMode,
  Idea,
  IdeaModule,
  IdeaStatus,
  Recommendation,
  Review,
  ReviewAssignment,
  ReviewCriterion,
  Role,
  Segment,
  TagColor,
  User,
} from "./types";

/* ------------------------------------------------------------------ */
/* Constants                                                           */
/* ------------------------------------------------------------------ */

export const MIN_LAB_RATIO = 0.6;
export const PASS_SCORE = 7;
export const CONSENSUS_RATIO = 2 / 3;
export const MIN_REVIEWERS: Record<Segment, number> = {
  individual: 2,
  enterprise: 3,
};
export const PARTNER_TOKEN_DAYS = 14;

export const STATUS_META: Record<
  IdeaStatus,
  { label: string; tag: TagColor | "neutral" }
> = {
  draft: { label: "Nháp", tag: "neutral" },
  submitted: { label: "Mới đề xuất", tag: "blue" },
  building: { label: "Đang xây dựng", tag: "violet" },
  review: { label: "Đang thẩm định", tag: "blue" },
  b2b_pending: { label: "Chờ duyệt B2B", tag: "amber" },
  approved: { label: "Đã hoàn thiện", tag: "emerald" },
  launched: { label: "Đang triển khai", tag: "emerald" },
  rejected: { label: "Từ chối", tag: "rose" },
  archived: { label: "Lưu trữ", tag: "neutral" },
};

/** Kanban columns, left to right. `approved` also holds `launched` cards. */
export const BOARD_COLUMNS: { status: IdeaStatus; label: string }[] = [
  { status: "submitted", label: "Mới đề xuất" },
  { status: "building", label: "Đang xây dựng" },
  { status: "review", label: "Thẩm định" },
  { status: "b2b_pending", label: "Chờ duyệt B2B" },
  { status: "approved", label: "Đã hoàn thiện" },
];

export function boardColumnOf(status: IdeaStatus): IdeaStatus | null {
  if (status === "launched") return "approved";
  return BOARD_COLUMNS.some((c) => c.status === status) ? status : null;
}

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Quản trị viên",
  manager: "Quản lý đào tạo",
  reviewer: "Chuyên gia thẩm định",
  sales: "Kinh doanh B2B",
  proposer: "Người đề xuất",
};

export const SEGMENT_LABELS: Record<Segment, string> = {
  individual: "Cá nhân",
  enterprise: "Doanh nghiệp",
};

export const DELIVERY_LABELS: Record<DeliveryMode, string> = {
  online: "Trực tuyến",
  offline: "Tại trung tâm",
  inhouse: "In-house tại Doanh nghiệp",
  hybrid: "Kết hợp (Blended)",
};

export const RECOMMENDATION_LABELS: Record<Recommendation, string> = {
  approve: "Đồng ý",
  revise: "Cần sửa",
  reject: "Từ chối",
};

export const APPROVAL_LABELS: Record<ApprovalKind, string> = {
  expert: "Hội đồng chuyên môn",
  business: "Kinh doanh B2B",
  partner: "Đối tác xác nhận",
};

/* ------------------------------------------------------------------ */
/* Roles                                                               */
/* ------------------------------------------------------------------ */

export const isManagerLike = (u: Pick<User, "role">) =>
  u.role === "admin" || u.role === "manager";

export const canManagePartners = (u: Pick<User, "role">) =>
  isManagerLike(u) || u.role === "sales";

export function canEditIdea(user: User, idea: Idea): boolean {
  if (isManagerLike(user)) return idea.status !== "archived";
  const editable: IdeaStatus[] = ["draft", "submitted", "building"];
  return idea.ownerId === user.id && editable.includes(idea.status);
}

/* ------------------------------------------------------------------ */
/* Curriculum maths                                                    */
/* ------------------------------------------------------------------ */

export function totalHours(modules: Pick<IdeaModule, "hours">[]): number {
  return modules.reduce((s, m) => s + (Number(m.hours) || 0), 0);
}

export function labHours(modules: Pick<IdeaModule, "labHours">[]): number {
  return modules.reduce((s, m) => s + (Number(m.labHours) || 0), 0);
}

export function labRatio(
  modules: Pick<IdeaModule, "hours" | "labHours">[],
): number {
  const total = totalHours(modules);
  return total > 0 ? labHours(modules) / total : 0;
}

/* ------------------------------------------------------------------ */
/* Readiness checklist → % hoàn thiện                                  */
/* ------------------------------------------------------------------ */

export interface ReadinessInput {
  idea: Pick<
    Idea,
    "title" | "summary" | "objectives" | "categoryId" | "segment" | "partnerId"
  >;
  modules: Pick<IdeaModule, "hours" | "labHours">[];
  attachmentCount: number;
}

export interface ReadinessCheck {
  key: string;
  label: string;
  ok: boolean;
  weight: number;
  /** Must pass before the idea can be sent to review. */
  requiredForReview: boolean;
}

export function readinessChecks(input: ReadinessInput): ReadinessCheck[] {
  const { idea, modules, attachmentCount } = input;
  const enterprise = idea.segment === "enterprise";
  const ratio = labRatio(modules);
  return [
    {
      key: "basics",
      label: "Tên chương trình và mô tả ngắn",
      ok: idea.title.trim().length >= 5 && idea.summary.trim().length >= 10,
      weight: 15,
      requiredForReview: true,
    },
    {
      key: "category",
      label: "Lĩnh vực công nghệ",
      ok: Boolean(idea.categoryId),
      weight: 10,
      requiredForReview: true,
    },
    {
      key: "objectives",
      label: "Mục tiêu đầu ra rõ ràng",
      ok: idea.objectives.trim().length >= 20,
      weight: 15,
      requiredForReview: true,
    },
    {
      key: "modules",
      label: "Có ít nhất 1 học phần",
      ok: modules.length > 0,
      weight: 20,
      requiredForReview: true,
    },
    {
      key: "lab",
      label: `Thực hành lab ≥ ${Math.round(MIN_LAB_RATIO * 100)}% thời lượng (hiện ${Math.round(ratio * 100)}%)`,
      ok: modules.length > 0 && ratio >= MIN_LAB_RATIO,
      weight: 20,
      requiredForReview: true,
    },
    {
      key: "attachments",
      label: enterprise
        ? "Đính kèm yêu cầu bảo mật / hạ tầng của đối tác"
        : "Có tài liệu đính kèm",
      ok: attachmentCount > 0,
      weight: 10,
      requiredForReview: enterprise,
    },
    {
      key: "partner",
      label: enterprise ? "Đã gắn đối tác doanh nghiệp" : "Phân khúc Cá nhân",
      ok: enterprise ? Boolean(idea.partnerId) : true,
      weight: 10,
      requiredForReview: enterprise,
    },
  ];
}

export function progressOf(input: ReadinessInput): number {
  const checks = readinessChecks(input);
  const total = checks.reduce((s, c) => s + c.weight, 0);
  const done = checks.filter((c) => c.ok).reduce((s, c) => s + c.weight, 0);
  return Math.round((done / total) * 100);
}

/* ------------------------------------------------------------------ */
/* Review scoring                                                      */
/* ------------------------------------------------------------------ */

export function weightedScore(
  review: Pick<Review, "scores">,
  criteria: ReviewCriterion[],
): number {
  const active = criteria.filter((c) => c.active);
  let sum = 0;
  let weights = 0;
  for (const c of active) {
    const s = review.scores[c.id];
    if (typeof s === "number") {
      sum += s * c.weight;
      weights += c.weight;
    }
  }
  return weights > 0 ? sum / weights : 0;
}

export interface ReviewSummary {
  average: number | null;
  approveCount: number;
  submitted: number;
  assigned: number;
  required: number;
  consensus: number;
  complete: boolean;
  passed: boolean;
  verdict: string;
}

export function summarizeReviews(
  segment: Segment,
  reviews: Pick<Review, "scores" | "recommendation" | "reviewerId">[],
  assignments: Pick<ReviewAssignment, "reviewerId">[],
  criteria: ReviewCriterion[],
): ReviewSummary {
  const required = MIN_REVIEWERS[segment];
  const submitted = reviews.length;
  const average =
    submitted > 0
      ? reviews.reduce((s, r) => s + weightedScore(r, criteria), 0) / submitted
      : null;
  const approveCount = reviews.filter(
    (r) => r.recommendation === "approve",
  ).length;
  const consensus = submitted > 0 ? approveCount / submitted : 0;
  const reviewed = new Set(reviews.map((r) => r.reviewerId));
  const complete =
    assignments.length >= required &&
    assignments.every((a) => reviewed.has(a.reviewerId));
  const passed =
    complete &&
    average !== null &&
    average >= PASS_SCORE &&
    consensus >= CONSENSUS_RATIO - 1e-9;

  let verdict = "Chưa có đánh giá";
  if (average !== null) {
    verdict =
      average >= 8.5
        ? "Rất khả thi"
        : average >= PASS_SCORE
          ? "Khả thi"
          : "Cần cải thiện";
  }
  return {
    average,
    approveCount,
    submitted,
    assigned: assignments.length,
    required,
    consensus,
    complete,
    passed,
    verdict,
  };
}

/* ------------------------------------------------------------------ */
/* B2B approvals                                                       */
/* ------------------------------------------------------------------ */

export function latestApprovals(
  approvals: B2BApproval[],
): Record<ApprovalKind, B2BApproval | null> {
  const out: Record<ApprovalKind, B2BApproval | null> = {
    expert: null,
    business: null,
    partner: null,
  };
  for (const a of [...approvals].sort((x, y) =>
    x.decidedAt.localeCompare(y.decidedAt),
  )) {
    out[a.kind] = a;
  }
  return out;
}

export function allB2BApproved(approvals: B2BApproval[]): boolean {
  const latest = latestApprovals(approvals);
  return (Object.keys(latest) as ApprovalKind[]).every(
    (k) => latest[k]?.decision === "approved",
  );
}

/** Which approval kinds this user may record. */
export function approvalKindsFor(user: User): ApprovalKind[] {
  if (isManagerLike(user)) return ["expert", "business", "partner"];
  if (user.role === "sales") return ["business", "partner"];
  return [];
}

/* ------------------------------------------------------------------ */
/* Transitions                                                         */
/* ------------------------------------------------------------------ */

export interface TransitionContext {
  modules: Pick<IdeaModule, "hours" | "labHours">[];
  attachmentCount: number;
  reviews: Pick<Review, "scores" | "recommendation" | "reviewerId">[];
  assignments: Pick<ReviewAssignment, "reviewerId">[];
  criteria: ReviewCriterion[];
  approvals: B2BApproval[];
}

export type TransitionResult =
  | { ok: true }
  | {
      ok: false;
      reason: string;
      /** `permission`: this user can never do it; `condition`: not yet. */
      kind: "permission" | "condition";
    };

const deny = (reason: string): TransitionResult => ({ ok: false, reason, kind: "condition" });
const forbid = (reason: string): TransitionResult => ({ ok: false, reason, kind: "permission" });
const allow: TransitionResult = { ok: true };

export function canTransition(
  user: User,
  idea: Idea,
  to: IdeaStatus,
  ctx: TransitionContext,
): TransitionResult {
  const from = idea.status;
  if (from === to) return deny("Ý tưởng đã ở trạng thái này.");
  const manager = isManagerLike(user);
  const owner = idea.ownerId === user.id;
  const needManager = () =>
    manager ? allow : forbid("Chỉ Quản lý đào tạo mới thực hiện được bước này.");

  const reviewGate = (): TransitionResult => {
    const s = summarizeReviews(
      idea.segment,
      ctx.reviews,
      ctx.assignments,
      ctx.criteria,
    );
    if (s.assigned < s.required)
      return deny(
        `Cần phân công tối thiểu ${s.required} chuyên gia (hiện ${s.assigned}).`,
      );
    if (!s.complete)
      return deny(
        `Chưa đủ phiếu thẩm định (${s.submitted}/${s.assigned} chuyên gia đã chấm).`,
      );
    if (!s.passed)
      return deny(
        `Chưa đạt ngưỡng: điểm TB ${s.average?.toFixed(1) ?? "–"}/10 (cần ≥ ${PASS_SCORE}) và đồng thuận ${s.approveCount}/${s.submitted} (cần ≥ 2/3).`,
      );
    return allow;
  };

  switch (`${from}->${to}`) {
    case "draft->submitted": {
      if (!owner && !manager)
        return forbid("Chỉ người đề xuất mới gửi được ý tưởng này.");
      if (idea.title.trim().length < 5 || idea.summary.trim().length < 10)
        return deny("Cần nhập tên chương trình và mô tả ngắn trước khi gửi.");
      return allow;
    }
    case "submitted->building":
    case "submitted->rejected":
      return needManager();

    case "building->review": {
      if (!owner && !manager)
        return forbid("Chỉ người đề xuất hoặc Quản lý mới gửi thẩm định được.");
      const missing = readinessChecks({
        idea,
        modules: ctx.modules,
        attachmentCount: ctx.attachmentCount,
      }).filter((c) => c.requiredForReview && !c.ok);
      if (missing.length)
        return deny(
          `Chưa đủ điều kiện gửi thẩm định: ${missing.map((m) => m.label).join("; ")}.`,
        );
      return allow;
    }

    case "review->building":
    case "review->rejected":
      return needManager();

    case "review->approved": {
      if (!manager) return needManager();
      if (idea.segment === "enterprise")
        return forbid("Ý tưởng Doanh nghiệp phải qua bước Chờ duyệt B2B.");
      return reviewGate();
    }
    case "review->b2b_pending": {
      if (!manager) return needManager();
      if (idea.segment !== "enterprise")
        return forbid("Chỉ ý tưởng Doanh nghiệp mới có bước duyệt B2B.");
      return reviewGate();
    }

    case "b2b_pending->building":
      return manager || user.role === "sales"
        ? allow
        : forbid("Chỉ Quản lý hoặc Kinh doanh B2B mới yêu cầu sửa được.");
    case "b2b_pending->approved": {
      if (!manager && user.role !== "sales")
        return forbid("Chỉ Quản lý hoặc Kinh doanh B2B mới phê duyệt được.");
      if (!allB2BApproved(ctx.approvals))
        return deny(
          "Cần đủ 3 xác nhận: Hội đồng chuyên môn, Kinh doanh B2B và Đối tác.",
        );
      return allow;
    }

    case "approved->launched":
    case "approved->archived":
    case "launched->archived":
    case "rejected->archived":
    case "rejected->building":
      return needManager();

    default:
      return forbid(
        `Không thể chuyển từ "${STATUS_META[from].label}" sang "${STATUS_META[to].label}".`,
      );
  }
}

/** Buttons offered on the idea page, in display order. */
export interface TransitionAction {
  to: IdeaStatus;
  label: string;
  intent: "primary" | "secondary" | "danger";
  requiresNote?: boolean;
}

export function candidateActions(idea: Idea): TransitionAction[] {
  switch (idea.status) {
    case "draft":
      return [{ to: "submitted", label: "Gửi đề xuất duyệt", intent: "primary" }];
    case "submitted":
      return [
        { to: "rejected", label: "Từ chối", intent: "danger", requiresNote: true },
        { to: "building", label: "Chấp nhận & xây dựng", intent: "primary" },
      ];
    case "building":
      return [{ to: "review", label: "Gửi thẩm định", intent: "primary" }];
    case "review":
      return [
        { to: "rejected", label: "Từ chối", intent: "danger", requiresNote: true },
        { to: "building", label: "Yêu cầu sửa", intent: "secondary", requiresNote: true },
        idea.segment === "enterprise"
          ? { to: "b2b_pending", label: "Chuyển duyệt B2B", intent: "primary" }
          : { to: "approved", label: "Phê duyệt", intent: "primary" },
      ];
    case "b2b_pending":
      return [
        { to: "building", label: "Yêu cầu sửa", intent: "secondary", requiresNote: true },
        { to: "approved", label: "Hoàn tất duyệt B2B", intent: "primary" },
      ];
    case "approved":
      return [
        { to: "archived", label: "Lưu trữ", intent: "secondary" },
        { to: "launched", label: "Bắt đầu triển khai", intent: "primary" },
      ];
    case "launched":
      return [{ to: "archived", label: "Lưu trữ", intent: "secondary" }];
    case "rejected":
      return [
        { to: "archived", label: "Lưu trữ", intent: "secondary" },
        { to: "building", label: "Mở lại", intent: "primary" },
      ];
    default:
      return [];
  }
}

/* ------------------------------------------------------------------ */
/* Stepper                                                             */
/* ------------------------------------------------------------------ */

export type StepState = "done" | "current" | "upcoming" | "blocked";

export interface Step {
  key: string;
  label: string;
  state: StepState;
}

const STEP_ORDER: Record<IdeaStatus, number> = {
  draft: 0,
  submitted: 0,
  building: 1,
  review: 2,
  b2b_pending: 3,
  approved: 4,
  launched: 5,
  rejected: -1,
  archived: -1,
};

export function stepsFor(idea: Pick<Idea, "segment" | "status">): Step[] {
  const base = [
    { key: "proposal", label: "Đề xuất", at: 0 },
    { key: "building", label: "Xây dựng", at: 1 },
    { key: "review", label: "Thẩm định", at: 2 },
    ...(idea.segment === "enterprise"
      ? [{ key: "b2b", label: "Duyệt B2B", at: 3 }]
      : []),
    { key: "launch", label: "Triển khai", at: 4 },
  ];
  const pos = STEP_ORDER[idea.status];
  return base.map((s) => {
    let state: StepState;
    if (pos < 0) state = "blocked";
    else if (idea.status === "launched") state = "done";
    else if (s.at < pos || (s.at === 4 && pos >= 5)) state = "done";
    else if (s.at === pos || (s.at === 4 && pos === 4)) state = "current";
    else state = "upcoming";
    return { key: s.key, label: s.label, state };
  });
}
