import "server-only";
import { appUrl, renderEmail, sendEmail } from "./email";
import type { Repo } from "./repo";
import type {
  ApprovalKind,
  Idea,
  IdeaStatus,
  Recommendation,
  User,
} from "./types";
import {
  allB2BApproved,
  approvalKindsFor,
  APPROVAL_LABELS,
  canTransition,
  isManagerLike,
  PARTNER_TOKEN_DAYS,
  STATUS_META,
  summarizeReviews,
  type TransitionContext,
} from "./workflow";

export class ActionError extends Error {}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

async function notifyUsers(
  repo: Repo,
  userIds: (string | null | undefined)[],
  n: { type: string; title: string; body: string; idea?: Pick<Idea, "code">; email?: boolean },
  exceptId?: string,
) {
  const ids = [...new Set(userIds.filter((x): x is string => Boolean(x)))].filter(
    (id) => id !== exceptId,
  );
  if (!ids.length) return;
  await repo.notify(
    ids.map((userId) => ({
      userId,
      type: n.type,
      title: n.title,
      body: n.body,
      ideaCode: n.idea?.code ?? null,
    })),
  );
  if (n.email) {
    const users = (await repo.listUsers()).filter((u) => ids.includes(u.id));
    await sendEmail({
      to: users.map((u) => u.email),
      subject: `[EduFlow] ${n.title}`,
      html: renderEmail({
        heading: n.title,
        body: n.body,
        cta: n.idea
          ? { label: "Mở ý tưởng", href: appUrl(`/ideas/${n.idea.code}`) }
          : undefined,
      }),
    });
  }
}

async function usersWithRoles(repo: Repo, roles: User["role"][]) {
  return (await repo.listUsers()).filter((u) => roles.includes(u.role));
}

/* ------------------------------------------------------------------ */
/* Transitions                                                         */
/* ------------------------------------------------------------------ */

async function contextFor(repo: Repo, idea: Idea): Promise<TransitionContext> {
  const detail = await repo.getIdeaDetail(idea.code);
  if (!detail) throw new ActionError("Không tìm thấy ý tưởng.");
  return {
    modules: detail.modules,
    attachmentCount: detail.attachments.length,
    reviews: detail.reviews,
    assignments: detail.assignments,
    criteria: detail.criteria,
    approvals: detail.approvals,
  };
}

/** Move an idea to a new status after checking the rules in lib/workflow.ts. */
export async function transitionIdea(
  repo: Repo,
  user: User,
  ideaId: string,
  to: IdeaStatus,
  note = "",
): Promise<Idea> {
  const idea = await repo.getIdea(ideaId);
  if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
  const check = canTransition(user, idea, to, await contextFor(repo, idea));
  if (!check.ok) throw new ActionError(check.reason);
  return applyTransition(repo, user, idea, to, note);
}

async function applyTransition(
  repo: Repo,
  actor: Pick<User, "id" | "fullName"> | null,
  idea: Idea,
  to: IdeaStatus,
  note: string,
  actorName = actor?.fullName ?? "Hệ thống",
): Promise<Idea> {
  const now = new Date().toISOString();
  const from = idea.status;
  const backward = to === "building" && (from === "review" || from === "b2b_pending");
  const updated = await repo.updateIdea(idea.id, {
    status: to,
    revisionRequested: backward ? true : to === "review" ? false : idea.revisionRequested,
    submittedAt: to === "submitted" && !idea.submittedAt ? now : idea.submittedAt,
    decidedAt: to === "approved" || to === "rejected" ? now : idea.decidedAt,
    kanbanPosition: -Date.now() / 1000,
  });
  await repo.addHistory({
    ideaId: idea.id,
    fromStatus: from,
    toStatus: to,
    actorId: actor?.id ?? null,
    actorName,
    note,
  });

  // Who hears about it
  const label = STATUS_META[to].label;
  const withNote = note ? `\nGhi chú: ${note}` : "";
  const base = { idea: updated };
  switch (to) {
    case "submitted": {
      const managers = await usersWithRoles(repo, ["manager", "admin"]);
      await notifyUsers(repo, managers.map((u) => u.id), {
        ...base, type: "submitted", title: "Ý tưởng mới cần sơ duyệt",
        body: `${updated.code} · ${updated.title}`, email: true,
      }, actor?.id);
      break;
    }
    case "review": {
      const managers = await usersWithRoles(repo, ["manager", "admin"]);
      await notifyUsers(repo, managers.map((u) => u.id), {
        ...base, type: "review", title: "Ý tưởng sẵn sàng thẩm định",
        body: `${updated.code} · ${updated.title}. Hãy phân công hội đồng chuyên gia.`, email: true,
      }, actor?.id);
      break;
    }
    case "b2b_pending": {
      const sales = await usersWithRoles(repo, ["sales"]);
      await notifyUsers(repo, [...sales.map((u) => u.id), updated.ownerId], {
        ...base, type: "b2b_pending", title: "Chờ duyệt B2B",
        body: `${updated.code} · ${updated.title} đã qua thẩm định, cần xác nhận Kinh doanh và Đối tác.`, email: true,
      }, actor?.id);
      break;
    }
    default:
      await notifyUsers(repo, [updated.ownerId], {
        ...base,
        type: backward ? "changes_requested" : `status_${to}`,
        title: backward ? "Ý tưởng cần chỉnh sửa" : `Ý tưởng chuyển sang "${label}"`,
        body: `${updated.code} · ${updated.title}${withNote}`,
        email: backward || to === "approved" || to === "rejected",
      }, actor?.id);
  }
  return updated;
}

/** Kanban drop: same rules as the buttons, plus reorder within a column. */
export async function moveCard(
  repo: Repo,
  user: User,
  ideaId: string,
  to: IdeaStatus,
  position: number,
): Promise<void> {
  const idea = await repo.getIdea(ideaId);
  if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
  const sameColumn =
    idea.status === to || (to === "approved" && idea.status === "launched");
  if (!sameColumn) {
    // The transition already puts the card at the top of its new column.
    await transitionIdea(repo, user, ideaId, to);
    return;
  }
  if (!isManagerLike(user))
    throw new ActionError("Chỉ Quản lý đào tạo mới sắp xếp lại thứ tự thẻ.");
  await repo.updateIdea(ideaId, { kanbanPosition: position });
}

/* ------------------------------------------------------------------ */
/* Reviews                                                             */
/* ------------------------------------------------------------------ */

export async function assignReviewers(
  repo: Repo,
  user: User,
  ideaId: string,
  reviewerIds: string[],
  dueAt: string | null,
) {
  if (!isManagerLike(user))
    throw new ActionError("Chỉ Quản lý đào tạo mới phân công hội đồng.");
  const idea = await repo.getIdea(ideaId);
  if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
  if (idea.status !== "review")
    throw new ActionError("Chỉ phân công khi ý tưởng đang ở bước Thẩm định.");
  const detail = await repo.getIdeaDetail(idea.code);
  const before = new Set(detail?.assignments.map((a) => a.reviewerId));
  await repo.setAssignments(ideaId, reviewerIds, dueAt);
  const added = reviewerIds.filter((r) => !before.has(r));
  await notifyUsers(repo, added, {
    idea, type: "assigned", title: "Bạn được phân công thẩm định",
    body: `${idea.code} · ${idea.title}`, email: true,
  });
}

export async function submitReview(
  repo: Repo,
  user: User,
  ideaId: string,
  input: { recommendation: Recommendation; scores: Record<string, number>; comment: string },
) {
  const idea = await repo.getIdea(ideaId);
  if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
  if (idea.status !== "review")
    throw new ActionError("Ý tưởng không còn ở bước Thẩm định.");
  const detail = await repo.getIdeaDetail(idea.code);
  if (!detail?.assignments.some((a) => a.reviewerId === user.id))
    throw new ActionError("Bạn chưa được phân công thẩm định ý tưởng này.");
  for (const c of detail.criteria.filter((c) => c.active)) {
    const s = input.scores[c.id];
    if (typeof s !== "number" || s < 1 || s > 10)
      throw new ActionError(`Thiếu điểm cho tiêu chí "${c.name}" (thang 1–10).`);
  }
  await repo.saveReview({ ideaId, reviewerId: user.id, ...input });

  const after = await repo.getIdeaDetail(idea.code);
  if (after) {
    const s = summarizeReviews(idea.segment, after.reviews, after.assignments, after.criteria);
    if (s.complete) {
      const managers = await usersWithRoles(repo, ["manager", "admin"]);
      await notifyUsers(repo, managers.map((u) => u.id), {
        idea, type: "review_complete", title: "Đủ phiếu thẩm định",
        body: `${idea.code} · Điểm TB ${s.average?.toFixed(1)}/10, ${s.approveCount}/${s.submitted} đồng ý. ${s.passed ? "Đạt ngưỡng duyệt." : "Chưa đạt ngưỡng."}`,
        email: true,
      });
    }
  }
}

/* ------------------------------------------------------------------ */
/* B2B approvals                                                       */
/* ------------------------------------------------------------------ */

async function afterApproval(repo: Repo, actor: User | null, idea: Idea, actorName?: string) {
  const fresh = await repo.getIdeaDetail(idea.code);
  if (fresh && fresh.idea.status === "b2b_pending" && allB2BApproved(fresh.approvals)) {
    await applyTransition(repo, actor, fresh.idea, "approved",
      "Đủ 3 xác nhận B2B, hệ thống tự hoàn tất phê duyệt.", actorName);
  }
}

export async function recordApproval(
  repo: Repo,
  user: User,
  ideaId: string,
  kind: ApprovalKind,
  decision: "approved" | "changes",
  note: string,
) {
  if (!approvalKindsFor(user).includes(kind))
    throw new ActionError(`Bạn không có quyền ghi nhận "${APPROVAL_LABELS[kind]}".`);
  const idea = await repo.getIdea(ideaId);
  if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
  if (idea.status !== "b2b_pending")
    throw new ActionError("Ý tưởng không ở bước Chờ duyệt B2B.");
  if (decision === "changes" && !note.trim())
    throw new ActionError("Vui lòng ghi rõ nội dung cần sửa.");

  await repo.addApproval({
    ideaId, kind, decision, note,
    decidedBy: user.id, decidedByName: user.fullName,
  });
  if (decision === "changes") {
    await applyTransition(repo, user, idea, "building",
      `${APPROVAL_LABELS[kind]} yêu cầu sửa: ${note}`);
    return;
  }
  await afterApproval(repo, user, idea);
}

export async function createPartnerLink(repo: Repo, user: User, ideaId: string) {
  if (!approvalKindsFor(user).includes("partner"))
    throw new ActionError("Bạn không có quyền tạo link xác nhận cho đối tác.");
  const idea = await repo.getIdea(ideaId);
  if (!idea || idea.status !== "b2b_pending")
    throw new ActionError("Chỉ tạo link khi ý tưởng đang Chờ duyệt B2B.");
  const expires = new Date(Date.now() + PARTNER_TOKEN_DAYS * 864e5).toISOString();
  const token = await repo.createPartnerToken(ideaId, expires);
  return { url: appUrl(`/confirm/${token.token}`), expiresAt: token.expiresAt };
}

/** Public confirmation by the partner. `repo` must be the admin repo. */
export async function confirmByPartner(
  repo: Repo,
  token: string,
  input: { name: string; decision: "approved" | "changes"; note: string },
) {
  const t = await repo.getPartnerToken(token);
  if (!t) throw new ActionError("Link xác nhận không hợp lệ.");
  if (t.usedAt) throw new ActionError("Link này đã được sử dụng.");
  if (new Date(t.expiresAt) < new Date()) throw new ActionError("Link đã hết hạn.");
  const idea = await repo.getIdea(t.ideaId);
  if (!idea || idea.status !== "b2b_pending")
    throw new ActionError("Đề cương không còn ở bước chờ đối tác xác nhận.");
  if (!input.name.trim()) throw new ActionError("Vui lòng nhập họ tên người xác nhận.");
  if (input.decision === "changes" && !input.note.trim())
    throw new ActionError("Vui lòng ghi rõ nội dung cần điều chỉnh.");

  const partner = idea.partnerId
    ? (await repo.listPartners()).find((p) => p.id === idea.partnerId)
    : null;
  const who = `${input.name.trim()}${partner ? ` (${partner.name})` : ""}`;
  await repo.addApproval({
    ideaId: idea.id, kind: "partner", decision: input.decision,
    note: input.note, decidedBy: null, decidedByName: who,
  });
  await repo.markTokenUsed(token);

  const sales = await usersWithRoles(repo, ["sales", "manager", "admin"]);
  await notifyUsers(repo, [...sales.map((u) => u.id), idea.ownerId], {
    idea,
    type: "partner_confirmed",
    title: input.decision === "approved" ? "Đối tác đã xác nhận đề cương" : "Đối tác đề nghị điều chỉnh",
    body: `${idea.code} · ${who}${input.note ? `: ${input.note}` : ""}`,
    email: true,
  });

  if (input.decision === "changes") {
    await applyTransition(repo, null, idea, "building", `Đối tác đề nghị điều chỉnh: ${input.note}`, who);
  } else {
    await afterApproval(repo, null, idea, who);
  }
}

/* ------------------------------------------------------------------ */
/* Comments                                                            */
/* ------------------------------------------------------------------ */

export async function addComment(repo: Repo, user: User, ideaId: string, body: string) {
  const text = body.trim();
  if (!text) throw new ActionError("Bình luận trống.");
  const idea = await repo.getIdea(ideaId);
  if (!idea) throw new ActionError("Không tìm thấy ý tưởng.");
  await repo.addComment(ideaId, user.id, text);

  const users = await repo.listUsers();
  const mentioned = users.filter((u) => text.includes(`@${u.fullName}`)).map((u) => u.id);
  await notifyUsers(repo, mentioned, {
    idea, type: "mention", title: `${user.fullName} nhắc đến bạn`,
    body: `${idea.code}: ${text.slice(0, 160)}`, email: true,
  }, user.id);
  if (!mentioned.includes(idea.ownerId)) {
    await notifyUsers(repo, [idea.ownerId], {
      idea, type: "comment", title: "Bình luận mới",
      body: `${user.fullName}: ${text.slice(0, 160)}`,
    }, user.id);
  }
}
