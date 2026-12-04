/** "Việc cần làm" queue: what each person should act on next. Pure, testable. */
import type { ApprovalKind, Idea, IdeaDetail, User } from "./types";
import {
  APPROVAL_LABELS,
  approvalKindsFor,
  isManagerLike,
  latestApprovals,
  summarizeReviews,
} from "./workflow";

export type QueueKind = "review" | "triage" | "assign" | "decide" | "b2b" | "mine";

export interface QueueItem {
  kind: QueueKind;
  idea: Idea;
  reason: string;
  dueAt: string | null;
  overdue: boolean;
}

export const QUEUE_SECTIONS: { kind: QueueKind; title: string; icon: string; hint: string }[] = [
  { kind: "review", title: "Chờ tôi chấm điểm", icon: "rate_review", hint: "Ý tưởng bạn được phân công thẩm định." },
  { kind: "triage", title: "Chờ sơ duyệt", icon: "inbox", hint: "Đề xuất mới cần chấp nhận cho xây dựng hoặc từ chối." },
  { kind: "assign", title: "Cần phân công hội đồng", icon: "group_add", hint: "Đang thẩm định nhưng chưa đủ chuyên gia." },
  { kind: "decide", title: "Đủ phiếu, chờ quyết định", icon: "gavel", hint: "Hội đồng đã chấm xong, cần ra quyết định." },
  { kind: "b2b", title: "Chờ xác nhận B2B", icon: "handshake", hint: "Gói Doanh nghiệp còn thiếu xác nhận." },
  { kind: "mine", title: "Ý tưởng của tôi cần xử lý", icon: "edit_note", hint: "Bị yêu cầu chỉnh sửa hoặc còn ở dạng nháp." },
];

export function buildQueue(user: User, details: IdeaDetail[], now = new Date()): QueueItem[] {
  const items: QueueItem[] = [];
  const manager = isManagerLike(user);
  const myKinds = approvalKindsFor(user);
  const t = now.getTime();
  const push = (kind: QueueKind, idea: Idea, reason: string, dueAt: string | null = null) =>
    items.push({ kind, idea, reason, dueAt, overdue: !!dueAt && new Date(dueAt).getTime() < t });

  for (const d of details) {
    const { idea } = d;

    if (idea.status === "review") {
      const mine = d.assignments.find((a) => a.reviewerId === user.id);
      if (mine && !d.reviews.some((r) => r.reviewerId === user.id)) {
        push("review", idea, `${d.reviews.length}/${d.assignments.length} chuyên gia đã chấm`, mine.dueAt);
      }
      if (manager) {
        const s = summarizeReviews(idea.segment, d.reviews, d.assignments, d.criteria);
        if (d.assignments.length < s.required) {
          push("assign", idea, `Đã phân công ${d.assignments.length}/${s.required} chuyên gia tối thiểu`);
        } else if (s.complete) {
          push(
            "decide",
            idea,
            `Điểm TB ${s.average?.toFixed(1) ?? "–"} · ${s.approveCount}/${s.submitted} đồng ý · ${s.passed ? "Đạt ngưỡng" : "Chưa đạt ngưỡng"}`,
          );
        }
      }
    }

    if (idea.status === "submitted" && manager) {
      push("triage", idea, "Đề xuất mới, chờ sơ duyệt");
    }

    if (idea.status === "b2b_pending" && myKinds.length) {
      const latest = latestApprovals(d.approvals);
      const missing = (["expert", "business", "partner"] as ApprovalKind[]).filter(
        (k) => latest[k]?.decision !== "approved",
      );
      if (missing.some((k) => myKinds.includes(k))) {
        push("b2b", idea, `Còn thiếu: ${missing.map((k) => APPROVAL_LABELS[k]).join(", ")}`, d.partnerToken?.expiresAt ?? null);
      }
    }

    if (idea.ownerId === user.id) {
      if (idea.status === "building" && idea.revisionRequested) push("mine", idea, "Hội đồng yêu cầu chỉnh sửa");
      else if (idea.status === "draft") push("mine", idea, "Nháp chưa gửi đề xuất");
    }
  }

  return items.sort(
    (a, b) =>
      Number(b.overdue) - Number(a.overdue) ||
      (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999") ||
      b.idea.updatedAt.localeCompare(a.idea.updatedAt),
  );
}
