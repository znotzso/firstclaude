/** Report figures, computed from raw rows so they can be unit-tested. */
import { quarterOf } from "./format";
import type { Category, Idea, IdeaStatus, Partner, StatusChange } from "./types";

const DAY = 864e5;

export interface ReportData {
  quarter: string;
  managed: number;
  managedDelta: number | null;
  b2bApprovalRate: number | null;
  b2bDecided: number;
  avgApprovalDays: number | null;
  avgApprovalDaysPrev: number | null;
  learners: number;
  byCategory: { category: Category; count: number; share: number }[];
  funnel: { key: IdeaStatus; label: string; count: number; rate: number }[];
  trend: { month: string; submitted: number; approved: number }[];
  b2bQueue: { idea: Idea; partner: string }[];
}

function qKey(iso: string) {
  const { year, quarter } = quarterOf(iso);
  return year * 4 + quarter;
}

function avgDays(ideas: Idea[]): number | null {
  const spans = ideas
    .filter((i) => i.submittedAt && i.decidedAt)
    .map((i) => (new Date(i.decidedAt!).getTime() - new Date(i.submittedAt!).getTime()) / DAY);
  return spans.length ? spans.reduce((a, b) => a + b, 0) / spans.length : null;
}

export function buildReport(
  ideas: Idea[],
  history: StatusChange[],
  categories: Category[],
  partners: Partner[],
  now = new Date(),
): ReportData {
  const nowIso = now.toISOString();
  const thisQ = qKey(nowIso);
  const live = ideas.filter((i) => i.status !== "draft" && i.status !== "archived");
  const approvedLike = (i: Idea) => i.status === "approved" || i.status === "launched";

  // Managed ideas and growth vs last quarter (by creation date).
  const createdThisQ = live.filter((i) => qKey(i.createdAt) === thisQ).length;
  const createdPrevQ = live.filter((i) => qKey(i.createdAt) === thisQ - 1).length;
  const managedDelta = createdPrevQ ? (createdThisQ - createdPrevQ) / createdPrevQ : null;

  // B2B approval rate among decided enterprise ideas.
  const ent = ideas.filter((i) => i.segment === "enterprise");
  const entApproved = ent.filter(approvedLike).length;
  const entRejected = ent.filter((i) => i.status === "rejected").length;
  const b2bDecided = entApproved + entRejected;

  // Time from submission to approval, this quarter vs the previous one.
  const decided = ideas.filter((i) => approvedLike(i) && i.decidedAt);
  const avgAll = avgDays(decided);
  const avgThis = avgDays(decided.filter((i) => qKey(i.decidedAt!) === thisQ));
  const avgPrev = avgDays(decided.filter((i) => qKey(i.decidedAt!) < thisQ));

  const learners = ideas
    .filter((i) => approvedLike(i) || i.status === "b2b_pending")
    .reduce((s, i) => s + i.targetLearners, 0);

  const byCategory = categories
    .map((category) => {
      const count = live.filter((i) => i.categoryId === category.id).length;
      return { category, count, share: live.length ? count / live.length : 0 };
    })
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);

  // Funnel: how many ideas ever reached each stage.
  const reached = (s: IdeaStatus) =>
    new Set(history.filter((h) => h.toStatus === s).map((h) => h.ideaId));
  const submitted = new Set([...reached("submitted")]);
  const stages: { key: IdeaStatus; label: string; ids: Set<string> }[] = [
    { key: "submitted", label: "Đề xuất", ids: submitted },
    { key: "building", label: "Xây dựng", ids: reached("building") },
    { key: "review", label: "Thẩm định", ids: reached("review") },
    { key: "approved", label: "Phê duyệt", ids: reached("approved") },
    { key: "launched", label: "Triển khai", ids: reached("launched") },
  ];
  const base = stages[0].ids.size || 1;
  const funnel = stages.map((s) => ({
    key: s.key,
    label: s.label,
    count: s.ids.size,
    rate: s.ids.size / base,
  }));

  // Last six months, in Vietnam time.
  const months: string[] = [];
  const d = new Date(now);
  for (let k = 5; k >= 0; k--) {
    const m = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 1));
    months.push(`${m.getUTCFullYear()}-${String(m.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  const monthOf = (iso: string) => {
    const t = new Date(new Date(iso).getTime() + 7 * 36e5); // UTC+7
    return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}`;
  };
  const trend = months.map((m) => ({
    month: `T${Number(m.slice(5))}/${m.slice(2, 4)}`,
    submitted: ideas.filter((i) => i.submittedAt && monthOf(i.submittedAt) === m).length,
    approved: history.filter((h) => h.toStatus === "approved" && monthOf(h.createdAt) === m).length,
  }));

  const partnerName = (id: string | null) => partners.find((p) => p.id === id)?.name ?? "–";
  const queueOrder: IdeaStatus[] = ["b2b_pending", "review", "approved", "launched"];
  const b2bQueue = ent
    .filter((i) => queueOrder.includes(i.status))
    .sort(
      (a, b) =>
        queueOrder.indexOf(a.status) - queueOrder.indexOf(b.status) ||
        b.updatedAt.localeCompare(a.updatedAt),
    )
    .slice(0, 8)
    .map((idea) => ({ idea, partner: partnerName(idea.partnerId) }));

  const { year, quarter } = quarterOf(nowIso);
  return {
    quarter: `Q${quarter}/${year}`,
    managed: live.length,
    managedDelta,
    b2bApprovalRate: b2bDecided ? entApproved / b2bDecided : null,
    b2bDecided,
    avgApprovalDays: avgThis ?? avgAll,
    avgApprovalDaysPrev: avgThis !== null ? avgPrev : null,
    learners,
    byCategory,
    funnel,
    trend,
    b2bQueue,
  };
}
